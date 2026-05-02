import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { asyncHandler, getPagination, HttpError } from "../utils/http";
import { formatPosts, postListInclude } from "../utils/postView";
import { getPopularSorted, runFilter } from "../services/breedFilter";

const router = Router();

const typeSchema = z.enum(["cat", "dog"]);

const filterSchema = z.object({
  type: typeSchema,
  budgetMin: z.union([z.number(), z.string()]).nullable().optional(),
  budgetMax: z.union([z.number(), z.string()]).nullable().optional(),
  sizes: z.array(z.string()).optional(),
  colors: z.array(z.string()).optional(),
  traits: z.array(z.string()).optional(),
  exerciseLevels: z.array(z.string()).optional(),
  affectionLevels: z.array(z.string()).optional(),
  beginnerFlags: z.array(z.boolean()).optional(),
});

router.get(
  "/search",
  asyncHandler(async (req, res) => {
    const q = String(req.query.q ?? "").trim();
    const type = req.query.type ? typeSchema.parse(req.query.type) : undefined;

    if (!q) {
      res.json({ list: [] });
      return;
    }

    const lowered = q.toLowerCase();
    const breeds = await prisma.breed.findMany({
      where: {
        ...(type ? { type } : {}),
      },
    });

    const list = breeds.filter((breed) => {
      return (
        breed.nameZh.includes(q) ||
        breed.nameEn.toLowerCase().includes(lowered) ||
        breed.aliases.some((alias) => alias.toLowerCase().includes(lowered))
      );
    });

    res.json({ list: getPopularSorted(list) });
  }),
);

router.post(
  "/filter",
  asyncHandler(async (req, res) => {
    const parsed = filterSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, "Invalid filter payload", "VALIDATION_ERROR");
    }

    const breeds = await prisma.breed.findMany({
      where: { type: parsed.data.type },
    });
    res.json(runFilter(breeds, parsed.data.type, parsed.data));
  }),
);

router.get(
  "/:id/posts",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = getPagination(req.query);
    const breed = await prisma.breed.findUnique({ where: { id: req.params.id } });
    if (!breed) {
      throw new HttpError(404, "Breed not found", "BREED_NOT_FOUND");
    }

    const posts = await prisma.post.findMany({
      where: { breedId: req.params.id },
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
  "/:id",
  asyncHandler(async (req, res) => {
    const breed = await prisma.breed.findUnique({ where: { id: req.params.id } });
    if (!breed) {
      throw new HttpError(404, "Breed not found", "BREED_NOT_FOUND");
    }

    res.json({ breed });
  }),
);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const type = req.query.type ? typeSchema.parse(req.query.type) : undefined;
    const q = String(req.query.search ?? req.query.q ?? "").trim();
    const breeds = await prisma.breed.findMany({
      where: {
        ...(type ? { type } : {}),
      },
    });

    if (!q) {
      res.json({ list: getPopularSorted(breeds) });
      return;
    }

    const lowered = q.toLowerCase();
    const list = breeds.filter((breed) => {
      return (
        breed.nameZh.includes(q) ||
        breed.nameEn.toLowerCase().includes(lowered) ||
        breed.aliases.some((alias) => alias.toLowerCase().includes(lowered))
      );
    });

    res.json({ list: getPopularSorted(list) });
  }),
);

export default router;
