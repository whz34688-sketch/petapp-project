import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { authRequired } from "../middleware/auth";
import { asyncHandler, HttpError, requireAuthUser } from "../utils/http";
import { getPeerId, orderedParticipants } from "../utils/conversation";

const router = Router();

const createConversationSchema = z.object({
  peer_id: z.string().min(1),
});

const userSelect = {
  id: true,
  nickname: true,
  avatarUrl: true,
  bio: true,
} as const;

router.get(
  "/",
  authRequired,
  asyncHandler(async (req, res) => {
    const currentUser = requireAuthUser(req);
    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [{ userAId: currentUser.id }, { userBId: currentUser.id }],
      },
      orderBy: [{ lastMessageAt: "desc" }, { updatedAt: "desc" }],
      include: {
        userA: { select: userSelect },
        userB: { select: userSelect },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    res.json({
      list: conversations.map((conversation) => {
        const peerId = getPeerId(conversation, currentUser.id);
        return {
          id: conversation.id,
          peer: peerId === conversation.userAId ? conversation.userA : conversation.userB,
          lastMessageAt: conversation.lastMessageAt,
          lastMessage: conversation.messages[0] ?? null,
        };
      }),
    });
  }),
);

router.post(
  "/",
  authRequired,
  asyncHandler(async (req, res) => {
    const currentUser = requireAuthUser(req);
    const parsed = createConversationSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, "peer_id is required", "VALIDATION_ERROR");
    }

    if (parsed.data.peer_id === currentUser.id) {
      throw new HttpError(400, "Cannot message yourself", "VALIDATION_ERROR");
    }

    const peer = await prisma.user.findUnique({
      where: { id: parsed.data.peer_id },
      select: userSelect,
    });
    if (!peer) {
      throw new HttpError(404, "User not found", "USER_NOT_FOUND");
    }

    const participants = orderedParticipants(currentUser.id, parsed.data.peer_id);
    const conversation = await prisma.conversation.upsert({
      where: {
        userAId_userBId: participants,
      },
      update: {},
      create: participants,
    });

    res.status(201).json({ conversation: { ...conversation, peer } });
  }),
);

export default router;
