import { Router } from "express";
import { prisma } from "../db";
import { authOptional } from "../middleware/auth";
import { asyncHandler, getCursorLimit } from "../utils/http";
import { formatPosts, postListInclude } from "../utils/postView";

const router = Router();

function decodeCursor(cursor: string | null) {
  if (!cursor) return [] as string[];
  try {
    const json = Buffer.from(cursor, "base64url").toString("utf8");
    const value = JSON.parse(json);
    return Array.isArray(value.seen)
      ? value.seen.filter((id: unknown): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

function encodeCursor(seen: string[]) {
  if (seen.length === 0) return null;
  return Buffer.from(JSON.stringify({ seen }), "utf8").toString("base64url");
}

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

router.get(
  "/",
  authOptional,
  asyncHandler(async (req, res) => {
    const { cursor, limit } = getCursorLimit(req.query);
    const seen = decodeCursor(cursor);

    const candidates = await prisma.post.findMany({
      where: seen.length > 0 ? { id: { notIn: seen } } : {},
      take: Math.max(limit * 3, limit),
      include: postListInclude,
    });

    const list = shuffle(candidates).slice(0, limit);
    const nextSeen = [...seen, ...list.map((post) => post.id)];

    res.json({
      list: await formatPosts(list, req.user?.id),
      nextCursor: list.length === 0 ? null : encodeCursor(nextSeen),
    });
  }),
);

export default router;
