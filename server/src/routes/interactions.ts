import { Router } from "express";
import { prisma } from "../db";
import { authRequired } from "../middleware/auth";
import { asyncHandler, HttpError, requireAuthUser } from "../utils/http";

const router = Router();

async function ensurePost(postId: string) {
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) throw new HttpError(404, "Post not found", "POST_NOT_FOUND");
  return post;
}

router.post(
  "/posts/:id/like",
  authRequired,
  asyncHandler(async (req, res) => {
    const currentUser = requireAuthUser(req);
    await ensurePost(req.params.id);

    await prisma.like.upsert({
      where: { userId_postId: { userId: currentUser.id, postId: req.params.id } },
      update: {},
      create: { userId: currentUser.id, postId: req.params.id },
    });

    res.json({ liked: true });
  }),
);

router.delete(
  "/posts/:id/like",
  authRequired,
  asyncHandler(async (req, res) => {
    const currentUser = requireAuthUser(req);
    await prisma.like.deleteMany({
      where: { userId: currentUser.id, postId: req.params.id },
    });
    res.json({ liked: false });
  }),
);

router.post(
  "/posts/:id/favorite",
  authRequired,
  asyncHandler(async (req, res) => {
    const currentUser = requireAuthUser(req);
    await ensurePost(req.params.id);

    await prisma.favorite.upsert({
      where: { userId_postId: { userId: currentUser.id, postId: req.params.id } },
      update: {},
      create: { userId: currentUser.id, postId: req.params.id },
    });

    res.json({ favorited: true });
  }),
);

router.delete(
  "/posts/:id/favorite",
  authRequired,
  asyncHandler(async (req, res) => {
    const currentUser = requireAuthUser(req);
    await prisma.favorite.deleteMany({
      where: { userId: currentUser.id, postId: req.params.id },
    });
    res.json({ favorited: false });
  }),
);

router.post(
  "/users/:id/follow",
  authRequired,
  asyncHandler(async (req, res) => {
    const currentUser = requireAuthUser(req);
    const targetId = req.params.id;

    if (currentUser.id === targetId) {
      throw new HttpError(400, "Cannot follow yourself", "VALIDATION_ERROR");
    }

    const target = await prisma.user.findUnique({ where: { id: targetId } });
    if (!target) {
      throw new HttpError(404, "User not found", "USER_NOT_FOUND");
    }

    await prisma.follow.upsert({
      where: {
        followerId_followingId: {
          followerId: currentUser.id,
          followingId: targetId,
        },
      },
      update: {},
      create: {
        followerId: currentUser.id,
        followingId: targetId,
      },
    });

    const mutual = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: targetId,
          followingId: currentUser.id,
        },
      },
    });

    res.json({ following: true, mutual: Boolean(mutual) });
  }),
);

router.delete(
  "/users/:id/follow",
  authRequired,
  asyncHandler(async (req, res) => {
    const currentUser = requireAuthUser(req);
    await prisma.follow.deleteMany({
      where: {
        followerId: currentUser.id,
        followingId: req.params.id,
      },
    });
    res.json({ following: false, mutual: false });
  }),
);

export default router;
