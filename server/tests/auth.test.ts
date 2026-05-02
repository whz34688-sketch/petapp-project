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

  return response.body.token as string;
}

beforeAll(async () => {
  vi.doMock("../src/db", () => ({ prisma: mockPrisma }));
  const appModule = await import("../src/app");
  app = appModule.createApp();
});

beforeEach(() => {
  mockPrisma.reset();
});

describe("logout and refresh", () => {
  it("returns success for logout", async () => {
    const token = await guest("logout-device");

    const response = await request(app)
      .post("/api/v1/auth/logout")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.success).toBe(true);
  });

  it("issues a fresh token from a valid token", async () => {
    const token = await guest("refresh-device");

    const response = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.token).toBeTruthy();
  });
});
