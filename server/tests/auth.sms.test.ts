import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { mockPrisma } from "./mockPrisma";

type TestApp = ReturnType<typeof import("../src/app").createApp>;

let app: TestApp;

beforeAll(async () => {
  vi.doMock("../src/db", () => ({ prisma: mockPrisma }));
  const appModule = await import("../src/app");
  app = appModule.createApp();
});

beforeEach(() => {
  mockPrisma.reset();
});

describe("sms auth", () => {
  it("sends an SMS code and rate limits repeated sends", async () => {
    await request(app)
      .post("/api/v1/auth/sms/send")
      .send({ phone: "13800138000" })
      .expect(200);

    expect(mockPrisma.smsVerifications).toHaveLength(1);
    expect(mockPrisma.smsVerifications[0].code).toMatch(/^\d{6}$/);

    const limited = await request(app)
      .post("/api/v1/auth/sms/send")
      .send({ phone: "13800138000" })
      .expect(429);

    expect(limited.body.error.code).toBe("SMS_RATE_LIMITED");
  });

  it("rejects invalid phone numbers", async () => {
    const response = await request(app)
      .post("/api/v1/auth/sms/send")
      .send({ phone: "12345" })
      .expect(400);

    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("verifies a valid code and creates a phone user", async () => {
    await request(app)
      .post("/api/v1/auth/sms/send")
      .send({ phone: "13900139000" })
      .expect(200);

    const code = mockPrisma.smsVerifications[0].code;
    const response = await request(app)
      .post("/api/v1/auth/sms/verify")
      .send({ phone: "13900139000", code })
      .expect(200);

    expect(response.body.token).toBeTruthy();
    expect(response.body.user.phone).toBe("13900139000");
    expect(response.body.user.authProvider).toBe("phone");
    expect(response.body.user.nickname).toBe("宠物用户9000");
    expect(mockPrisma.smsVerifications[0].used).toBe(true);
  });

  it("rejects expired or incorrect codes", async () => {
    await request(app)
      .post("/api/v1/auth/sms/send")
      .send({ phone: "13700137000" })
      .expect(200);

    const response = await request(app)
      .post("/api/v1/auth/sms/verify")
      .send({ phone: "13700137000", code: "000000" })
      .expect(400);

    expect(response.body.error.code).toBe("INVALID_SMS_CODE");
  });
});
