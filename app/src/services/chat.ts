import api from './api';

export interface Conversation {
  id: string;
  peer: {
    id: string;
    nickname: string;
    avatarUrl: string | null;
    bio: string | null;
  };
  lastMessageAt: string;
  lastMessage?: {
    id: string;
    content: string;
    type: 'text' | 'image';
    createdAt: string;
  };
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  type: 'text' | 'image';
  createdAt: string;
  sender?: {
    id: string;
    nickname: string;
    avatarUrl: string | null;
  };
}

export const getConversations = async () => {
  const response = await api.get('/conversations');
  return response.data.list;
};

export const createConversation = async (peerId: string) => {
  const response = await api.post('/conversations', {
    peer_id: peerId,
  });
  return response.data.conversation;
};

export const getMessages = async (conversationId: string, cursor?: string, limit = 20) => {
  const response = await api.get(`/conversations/${conversationId}/messages`, {
    params: { cursor, limit }
  });
  return response.data.list;
};

export const sendMessage = async (conversationId: string, content: string, type: 'text' | 'image' = 'text') => {
  const response = await api.post(`/conversations/${conversationId}/messages`, {
    content,
    type
  });
  return response.data.message;
};
