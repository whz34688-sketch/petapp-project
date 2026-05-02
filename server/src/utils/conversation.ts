export function orderedParticipants(userId: string, peerId: string) {
  if (userId === peerId) {
    throw new Error("Cannot create conversation with self");
  }

  return userId < peerId
    ? { userAId: userId, userBId: peerId }
    : { userAId: peerId, userBId: userId };
}

export function getPeerId(
  conversation: { userAId: string; userBId: string },
  currentUserId: string,
) {
  if (conversation.userAId === currentUserId) return conversation.userBId;
  if (conversation.userBId === currentUserId) return conversation.userAId;
  return null;
}
