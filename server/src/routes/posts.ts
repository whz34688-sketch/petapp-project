import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { authOptional, authRequired } from "../middleware/auth";
import { asyncHandler, HttpError, requireAuthUser } from "../utils/http";
import { formatPost, postListInclude } from "../utils/postView";

const router = Router();

const createPostSchema = z.object({
  media_type: z.enum(["image", "video"]),
  media_urls: z.array(z.string().url()).min(1),
  breed_id: z.string().min(1),
  description: z.string().max(1000).optional(),
  cover_url: z.string().url().optional(),
});

router.post(
  "/",
  authRequired,
  asyncHandler(async (req, res) => {
    const currentUser = requireAuthUser(req);
    const parsed = createPostSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, "Invalid post payload", "VALIDATION_ERROR");
    }

    if (parsed.data.media_type === "image" && parsed.data.media_urls.length > 5) {
      throw new HttpError(400, "Image posts can include at most 5 images", "VALIDATION_ERROR");
    }

    if (parsed.data.media_type === "video" && parsed.data.media_urls.length !== 1) {
      throw new HttpError(400, "Video posts must include exactly 1 video URL", "VALIDATION_ERROR");
    }

    const breed = await prisma.breed.findUnique({ where: { id: parsed.data.breed_id } });
    if (!breed) {
      throw new HttpError(404, "Breed not found", "BREED_NOT_FOUND");
    }

    const created = await prisma.post.create({
      data: {
        userId: currentUser.id,
        breedId: parsed.data.breed_id,
        mediaType: parsed.data.media_type,
        mediaUrls: parsed.data.media_urls,
        coverUrl: parsed.data.cover_url ?? parsed.data.media_urls[0],
        description: parsed.data.description,
      },
      include: postListInclude,
    });

    res.status(201).json({ post: await formatPost(created, currentUser.id) });
  }),
);

router.get(
  "/:id",
  authOptional,
  asyncHandler(async (req, res) => {
    const post = await prisma.post.findUnique({
      where: { id: req.params.id },
      include: postListInclude,
    });

    if (!post) {
      throw new HttpError(404, "Post not found", "POST_NOT_FOUND");
    }

    res.json({ post: await formatPost(post, req.user?.id) });
  }),
);

export default router;
