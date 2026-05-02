import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { signJwt } from "../src/utils/jwt";
import { hashPassword, verifyPassword } from "../src/utils/password";
import { mockPrisma } from "./mockPrisma";

type TestApp = ReturnType<typeof import("../src/app").createApp>;

let app: TestApp;

async function createPhoneUser(phone: string, password?: string) {
  const user = await mockPrisma.user.create({
    data: {
      phone,
      passwordHash: password ? await hashPassword(password) : null,
      nickname: `宠物用户${phone.slice(-4)}`,
      authProvider: "phone",
    },
  });
  if (!user) {
    throw new Error("Failed to create test user");
  }
  return user;
}

async function createSmsCode(phone: string, code = "123456") {
  await mockPrisma.smsVerification.create({
    data: {
      phone,
      code,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    },
  });
  return code;
}

beforeAll(async () => {
  vi.doMock("../src/db", () => ({ prisma: mockPrisma }));
  const appModule = await import("../src/app");
  app = appModule.createApp();
});

beforeEach(() => {
  mockPrisma.reset();
});

describe("password auth", () => {
  it("logs in with valid phone and password", async () => {
    const phone = "13800138000";
    await createPhoneUser(phone, "secret123");

    const response = await request(app)
      .post("/api/v1/auth/login")
      .send({ phone, password: "secret123" })
      .expect(200);

    expect(response.body.token).toBeTruthy();
    expect(response.body.user.phone).toBe(phone);
    expect(response.body.user.authProvider).toBe("phone");
    expect(response.body.user.passwordHash).toBeUndefined();
  });

  it("rejects a wrong password with a generic 401", async () => {
    const phone = "13900139000";
    await createPhoneUser(phone, "secret123");

    const response = await request(app)
      .post("/api/v1/auth/login")
      .send({ phone, password: "wrong123" })
      .expect(401);

    expect(response.body.error.message).toBe("手机号或密码错误");
  });

  it("rejects a non-existent phone with 401 instead of 404", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .send({ phone: "13700137000", password: "secret123" })
      .expect(401);

    expect(response.body.error.message).toBe("手机号或密码错误");
  });

  it("sets a password with a valid SMS code", async () => {
    const phone = "13600136000";
    const user = await createPhoneUser(phone);
    const code = await createSmsCode(phone);

    const response = await request(app)
      .post("/api/v1/auth/set-password")
      .set("Authorization", `Bearer ${signJwt(user.id)}`)
      .send({ phone, code, password: "newpass123" })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(await verifyPassword("newpass123", mockPrisma.users[0].passwordHash)).toBe(true);
    expect(mockPrisma.smsVerifications[0].used).toBe(true);
  });

  it("requires auth for set-password", async () => {
    const phone = "13500135000";
    const code = await createSmsCode(phone);

    await request(app)
      .post("/api/v1/auth/set-password")
      .send({ phone, code, password: "newpass123" })
      .expect(401);
  });

  it("resets a password with a valid SMS code and returns a token", async () => {
    const phone = "13400134000";
    await createPhoneUser(phone, "oldpass123");
    const code = await createSmsCode(phone);

    const response = await request(app)
      .post("/api/v1/auth/reset-password")
      .send({ phone, code, password: "reset123" })
      .expect(200);

    expect(response.body.token).toBeTruthy();
    expect(response.body.user.phone).toBe(phone);
    expect(await verifyPassword("reset123", mockPrisma.users[0].passwordHash)).toBe(true);
  });

  it("stores passwords as bcrypt hashes instead of plaintext", async () => {
    const phone = "13300133000";
    const user = await createPhoneUser(phone);
    const code = await createSmsCode(phone);

    await request(app)
      .post("/api/v1/auth/set-password")
      .set("Authorization", `Bearer ${signJwt(user.id)}`)
      .send({ phone, code, password: "plain123" })
      .expect(200);

    const stored = mockPrisma.users[0].passwordHash as string;
    expect(stored).not.toBe("plain123");
    expect(stored).toMatch(/^\$2[aby]\$/);
    expect(await verifyPassword("plain123", stored)).toBe(true);
  });
});
