import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { verifyPassword } from "../src/utils/password";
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

describe("invite registration", () => {
  it("registers with a valid invite code and can log in with password", async () => {
    await mockPrisma.inviteCode.upsert({
      where: { code: "welcome1" },
      update: {},
      create: { code: "welcome1", maxUses: 10 },
    });

    const phone = "13800138000";
    const response = await request(app)
      .post("/api/v1/auth/register")
      .send({ phone, inviteCode: "welcome1", password: "secret123" })
      .expect(201);

    expect(response.body.token).toBeTruthy();
    expect(response.body.user.phone).toBe(phone);
    expect(response.body.user.authProvider).toBe("invite");
    expect(mockPrisma.inviteCodes[0].usedCount).toBe(1);
    expect(await verifyPassword("secret123", mockPrisma.users[0].passwordHash)).toBe(true);

    const login = await request(app)
      .post("/api/v1/auth/login")
      .send({ phone, password: "secret123" })
      .expect(200);

    expect(login.body.user.phone).toBe(phone);
  });

  it("rejects an exhausted invite code", async () => {
    await mockPrisma.inviteCode.upsert({
      where: { code: "used-up" },
      update: {},
      create: { code: "used-up", maxUses: 1, usedCount: 1 },
    });

    const response = await request(app)
      .post("/api/v1/auth/register")
      .send({ phone: "13900139000", inviteCode: "used-up", password: "secret123" })
      .expect(400);

    expect(response.body.error.code).toBe("INVALID_INVITE_CODE");
  });
});
