import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { authOptional, authRequired } from "../middleware/auth";
import { asyncHandler, getPagination, HttpError, requireAuthUser } from "../utils/http";
import { formatPosts, postListInclude } from "../utils/postView";

const router = Router();

const updateProfileSchema = z.object({
  nickname: z.string().trim().min(1).max(40).optional(),
  avatar_url: z.string().url().nullable().optional(),
  bio: z.string().max(200).optional(),
});

async function getPublicProfile(userId: string, currentUserId?: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      nickname: true,
      avatarUrl: true,
      bio: true,
      authProvider: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new HttpError(404, "User not found", "USER_NOT_FOUND");
  }

  const [followingCount, followerCount, likedCount, followRecord] = await Promise.all([
    prisma.follow.count({ where: { followerId: userId } }),
    prisma.follow.count({ where: { followingId: userId } }),
    prisma.like.count({ where: { post: { userId } } }),
    currentUserId
      ? prisma.follow.findUnique({
          where: {
            followerId_followingId: {
              followerId: currentUserId,
              followingId: userId,
            },
          },
        })
      : null,
  ]);

  return {
    ...user,
    followingCount,
    followerCount,
    likedCount,
    isFollowing: currentUserId ? Boolean(followRecord) : false,
  };
}

router.put(
  "/me",
  authRequired,
  asyncHandler(async (req, res) => {
    const currentUser = requireAuthUser(req);
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, "Invalid profile payload", "VALIDATION_ERROR");
    }

    const user = await prisma.user.update({
      where: { id: currentUser.id },
      data: {
        ...(parsed.data.nickname !== undefined ? { nickname: parsed.data.nickname } : {}),
        ...(parsed.data.avatar_url !== undefined
          ? { avatarUrl: parsed.data.avatar_url }
          : {}),
        ...(parsed.data.bio !== undefined ? { bio: parsed.data.bio } : {}),
      },
      select: {
        id: true,
        nickname: true,
        avatarUrl: true,
        bio: true,
        phone: true,
        authProvider: true,
      },
    });

    res.json({ user });
  }),
);

router.get(
  "/:id/posts",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const posts = await prisma.post.findMany({
      where: { userId: req.params.id },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: postListInclude,
    });

    res.json({
      page,
      limit,
      list: await formatPosts(posts, req.user?.id),
    });
  }),
);

router.get(
  "/:id/likes",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const likes = await prisma.like.findMany({
      where: { userId: req.params.id },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: {
        post: {
          include: postListInclude,
        },
      },
    });

    res.json({
      page,
      limit,
      list: await formatPosts(
        likes.map((like) => like.post),
        req.user?.id,
      ),
    });
  }),
);

router.get(
  "/:id/favorites",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const favorites = await prisma.favorite.findMany({
      where: { userId: req.params.id },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: {
        post: {
          include: postListInclude,
        },
      },
    });

    res.json({
      page,
      limit,
      list: await formatPosts(
        favorites.map((favorite) => favorite.post),
        req.user?.id,
      ),
    });
  }),
);

router.get(
  "/:id",
  authOptional,
  asyncHandler(async (req, res) => {
    res.json({ user: await getPublicProfile(req.params.id, req.user?.id) });
  }),
);

export default router;
