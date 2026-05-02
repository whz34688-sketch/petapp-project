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

beforeAll(async () => {
  vi.doMock("../src/db", () => ({ prisma: mockPrisma }));
  const appModule = await import("../src/app");
  app = appModule.createApp();
});

beforeEach(() => {
  mockPrisma.reset();
});

describe("guest auth and profile", () => {
  it("creates a device-scoped guest and allows profile update", async () => {
    const { token, user } = await guest("device-auth-1");

    expect(token).toBeTruthy();
    expect(user.id).toBeTruthy();

    const profile = await request(app)
      .put("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`)
      .send({
        nickname: "小黑主人",
        avatar_url: "https://example.com/avatar.jpg",
        bio: "喜欢大型猫",
      })
      .expect(200);

    expect(profile.body.user.nickname).toBe("小黑主人");
    expect(profile.body.user.avatarUrl).toBe("https://example.com/avatar.jpg");
  });
});

describe("breed filter", () => {
  it("filters breeds by type, traits and budget", async () => {
    const response = await request(app)
      .post("/api/v1/breeds/filter")
      .send({
        type: "cat",
        traits: ["可爱粘人"],
        budgetMin: 1000,
        budgetMax: 12000,
      })
      .expect(200);

    expect(response.body.list.length).toBeGreaterThan(0);
    expect(response.body.list.every((breed: any) => breed.type === "cat")).toBe(true);
    expect(response.body.filters.traits).toEqual(["可爱粘人"]);
  });
});

describe("posts, likes and comments", () => {
  it("publishes a post, likes it and comments on it", async () => {
    const { token } = await guest("device-post-1");

    const created = await request(app)
      .post("/api/v1/posts")
      .set("Authorization", `Bearer ${token}`)
      .send({
        media_type: "image",
        media_urls: ["https://example.com/pet.jpg"],
        breed_id: "ragdoll",
        description: "今天很黏人",
      })
      .expect(201);

    const postId = created.body.post.id;
    expect(created.body.post.breedId).toBe("ragdoll");

    await request(app)
      .post(`/api/v1/posts/${postId}/like`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    await request(app)
      .post(`/api/v1/posts/${postId}/comments`)
      .set("Authorization", `Bearer ${token}`)
      .send({ content: "真可爱" })
      .expect(201);

    const detail = await request(app)
      .get(`/api/v1/posts/${postId}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(detail.body.post.isLiked).toBe(true);
    expect(detail.body.post.likeCount).toBe(1);
    expect(detail.body.post.commentCount).toBe(1);

    const comments = await request(app).get(`/api/v1/posts/${postId}/comments`).expect(200);
    expect(comments.body.list[0].content).toBe("真可爱");
  });
});

describe("follow and private messages", () => {
  it("enforces first-message and mutual-follow limits", async () => {
    const alice = await guest("device-alice");
    const bob = await guest("device-bob");

    const conversation = await request(app)
      .post("/api/v1/conversations")
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ peer_id: bob.user.id })
      .expect(201);

    const conversationId = conversation.body.conversation.id;

    await request(app)
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ type: "text", content: "你好" })
      .expect(403);

    await request(app)
      .post(`/api/v1/users/${bob.user.id}/follow`)
      .set("Authorization", `Bearer ${alice.token}`)
      .expect(200);

    await request(app)
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ type: "text", content: "你好" })
      .expect(201);

    const blocked = await request(app)
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ type: "text", content: "再发一条" })
      .expect(403);

    expect(blocked.body.error.code).toBe("MESSAGE_LIMIT_REACHED");

    await request(app)
      .post(`/api/v1/users/${alice.user.id}/follow`)
      .set("Authorization", `Bearer ${bob.token}`)
      .expect(200);

    await request(app)
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${alice.token}`)
      .send({ type: "text", content: "互关后继续聊" })
      .expect(201);
  });
});
