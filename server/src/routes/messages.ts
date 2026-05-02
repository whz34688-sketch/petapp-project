import type { Server } from "socket.io";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { authRequired } from "../middleware/auth";
import { canSendMessage } from "../services/messagePolicy";
import { getPeerId } from "../utils/conversation";
import { asyncHandler, getCursorLimit, HttpError, requireAuthUser } from "../utils/http";

const router = Router();

const createMessageSchema = z.object({
  type: z.enum(["text", "image"]),
  content: z.string().trim().min(1).max(4000),
});

async function findConversationForUser(conversationId: string, userId: string) {
  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      OR: [{ userAId: userId }, { userBId: userId }],
    },
  });

  if (!conversation) {
    throw new HttpError(404, "Conversation not found", "CONVERSATION_NOT_FOUND");
  }

  return conversation;
}

router.get(
  "/:id/messages",
  authRequired,
  asyncHandler(async (req, res) => {
    const currentUser = requireAuthUser(req);
    const { cursor, limit } = getCursorLimit(req.query);
    const conversation = await findConversationForUser(req.params.id, currentUser.id);
    const cursorMessage = cursor
      ? await prisma.message.findFirst({
          where: { id: cursor, conversationId: conversation.id },
        })
      : null;

    const messages = await prisma.message.findMany({
      where: {
        conversationId: conversation.id,
        ...(cursorMessage ? { createdAt: { gt: cursorMessage.createdAt } } : {}),
      },
      orderBy: { createdAt: "asc" },
      take: limit,
      include: {
        sender: {
          select: {
            id: true,
            nickname: true,
            avatarUrl: true,
          },
        },
      },
    });

    res.json({
      list: messages,
      nextCursor: messages.length === limit ? messages[messages.length - 1].id : null,
    });
  }),
);

router.post(
  "/:id/messages",
  authRequired,
  asyncHandler(async (req, res) => {
    const currentUser = requireAuthUser(req);
    const parsed = createMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, "Invalid message payload", "VALIDATION_ERROR");
    }

    const conversation = await findConversationForUser(req.params.id, currentUser.id);
    const peerId = getPeerId(conversation, currentUser.id);
    if (!peerId) {
      throw new HttpError(403, "Not a conversation participant", "FORBIDDEN");
    }

    const policy = await canSendMessage({
      senderId: currentUser.id,
      recipientId: peerId,
      conversationId: conversation.id,
    });

    if (!policy.allowed) {
      throw new HttpError(403, policy.message, policy.code);
    }

    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: currentUser.id,
        type: parsed.data.type,
        content: parsed.data.content,
      },
      include: {
        sender: {
          select: {
            id: true,
            nickname: true,
            avatarUrl: true,
          },
        },
      },
    });

    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: message.createdAt },
    });

    const io = req.app.get("io") as Server | undefined;
    io?.to(`user:${peerId}`).emit("message:new", {
      conversationId: conversation.id,
      message,
    });

    res.status(201).json({ message });
  }),
);

export default router;
