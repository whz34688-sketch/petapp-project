import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { mockPrisma } from "./mockPrisma";

type TestApp = ReturnType<typeof import("../src/app").createApp>;

let app: TestApp;

async function guest(deviceId: string) {
  const response = await request(app)
    .post("/api/v1/auth/guest")
    .send({ device_id: deviceId })
    .expect(200);

  return {
    token: response.body.token as string,
    user: response.body.user as { id: string },
  };
}

async function sendCode(phone: string) {
  await request(app).post("/api/v1/auth/sms/send").send({ phone }).expect(200);
  return mockPrisma.smsVerifications[mockPrisma.smsVerifications.length - 1].code as string;
}

beforeAll(async () => {
  vi.doMock("../src/db", () => ({ prisma: mockPrisma }));
  const appModule = await import("../src/app");
  app = appModule.createApp();
});

beforeEach(() => {
  mockPrisma.reset();
});

describe("bind phone", () => {
  it("upgrades a guest account to a phone account", async () => {
    const current = await guest("bind-device-1");
    const phone = "13600136000";
    const code = await sendCode(phone);

    const response = await request(app)
      .post("/api/v1/auth/bind-phone")
      .set("Authorization", `Bearer ${current.token}`)
      .send({ phone, code })
      .expect(200);

    expect(response.body.user.id).toBe(current.user.id);
    expect(response.body.user.phone).toBe(phone);
    expect(response.body.user.authProvider).toBe("phone");
  });

  it("rejects binding a phone used by another user", async () => {
    const first = await guest("bind-device-2");
    const second = await guest("bind-device-3");
    const phone = "13500135000";
    const firstCode = await sendCode(phone);

    await request(app)
      .post("/api/v1/auth/bind-phone")
      .set("Authorization", `Bearer ${first.token}`)
      .send({ phone, code: firstCode })
      .expect(200);

    await mockPrisma.smsVerification.create({
      data: {
        phone,
        code: "123456",
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
    });

    const response = await request(app)
      .post("/api/v1/auth/bind-phone")
      .set("Authorization", `Bearer ${second.token}`)
      .send({ phone, code: "123456" })
      .expect(409);

    expect(response.body.error.code).toBe("PHONE_ALREADY_BOUND");
  });
});
