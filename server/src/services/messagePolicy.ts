import { prisma } from "../db";

export type MessagePolicyResult =
  | { allowed: true }
  | { allowed: false; code: "FOLLOW_REQUIRED" | "MESSAGE_LIMIT_REACHED"; message: string };

export async function canSendMessage(args: {
  senderId: string;
  recipientId: string;
  conversationId: string;
}): Promise<MessagePolicyResult> {
  const [senderFollowsRecipient, recipientFollowsSender] = await Promise.all([
    prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: args.senderId,
          followingId: args.recipientId,
        },
      },
    }),
    prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: args.recipientId,
          followingId: args.senderId,
        },
      },
    }),
  ]);

  if (!senderFollowsRecipient) {
    return {
      allowed: false,
      code: "FOLLOW_REQUIRED",
      message: "请先关注对方",
    };
  }

  if (recipientFollowsSender) {
    return { allowed: true };
  }

  const sentCount = await prisma.message.count({
    where: {
      conversationId: args.conversationId,
      senderId: args.senderId,
    },
  });

  if (sentCount >= 1) {
    return {
      allowed: false,
      code: "MESSAGE_LIMIT_REACHED",
      message: "对方未关注你，暂时只能发送1条消息",
    };
  }

  return { allowed: true };
}
