import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { authRequired } from "../middleware/auth";
import { asyncHandler, getPagination, HttpError, requireAuthUser } from "../utils/http";

const router = Router();

const createCommentSchema = z.object({
  content: z.string().trim().min(1).max(1000),
});

router.get(
  "/:id/comments",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const post = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!post) {
      throw new HttpError(404, "Post not found", "POST_NOT_FOUND");
    }

    const comments = await prisma.comment.findMany({
      where: { postId: req.params.id },
      orderBy: { createdAt: "asc" },
      skip,
      take: limit,
      include: {
        author: {
          select: {
            id: true,
            nickname: true,
            avatarUrl: true,
          },
        },
      },
    });

    res.json({ page, limit, list: comments });
  }),
);

router.post(
  "/:id/comments",
  authRequired,
  asyncHandler(async (req, res) => {
    const currentUser = requireAuthUser(req);
    const parsed = createCommentSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, "Invalid comment payload", "VALIDATION_ERROR");
    }

    const post = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!post) {
      throw new HttpError(404, "Post not found", "POST_NOT_FOUND");
    }

    const comment = await prisma.comment.create({
      data: {
        postId: req.params.id,
        userId: currentUser.id,
        content: parsed.data.content,
      },
      include: {
        author: {
          select: {
            id: true,
            nickname: true,
            avatarUrl: true,
          },
        },
      },
    });

    res.status(201).json({ comment });
  }),
);

export default router;
