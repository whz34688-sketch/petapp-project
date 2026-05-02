import api from './api';

export interface Post {
  id: string;
  mediaType: 'image' | 'video';
  mediaUrls: string[];
  coverUrl?: string;
  breedId: string;
  description?: string;
  userId: string;
  author?: {
    id: string;
    nickname: string;
    avatarUrl: string | null;
  };
  likeCount: number;
  commentCount: number;
  favoriteCount: number;
  isLiked?: boolean;
  isFavorited?: boolean;
  isFollowing?: boolean;
}

export const createPost = async (postData: {
  mediaType: 'image' | 'video';
  mediaUrls: string[];
  breedId: string;
  description?: string;
}) => {
  const response = await api.post('/posts', {
    media_type: postData.mediaType,
    media_urls: postData.mediaUrls,
    breed_id: postData.breedId,
    description: postData.description,
  });
  return response.data.post;
};

export const getPostDetail = async (id: string) => {
  const response = await api.get(`/posts/${id}`);
  return response.data.post;
};

export const getFeed = async (cursor?: string, limit = 20) => {
  const response = await api.get('/feed', { params: { cursor, limit } });
  return response.data.list;
};

export const likePost = async (id: string) => {
  const response = await api.post(`/posts/${id}/like`);
  return response.data;
};

export const unlikePost = async (id: string) => {
  const response = await api.delete(`/posts/${id}/like`);
  return response.data;
};

export const favoritePost = async (id: string) => {
  const response = await api.post(`/posts/${id}/favorite`);
  return response.data;
};

export const unfavoritePost = async (id: string) => {
  const response = await api.delete(`/posts/${id}/favorite`);
  return response.data;
};

export const getComments = async (id: string, page = 1, limit = 20) => {
  const response = await api.get(`/posts/${id}/comments`, { params: { page, limit } });
  return response.data.list;
};

export const addComment = async (id: string, content: string) => {
  const response = await api.post(`/posts/${id}/comments`, { content });
  return response.data.comment;
};

export const followUser = async (userId: string) => {
  const response = await api.post(`/users/${userId}/follow`);
  return response.data;
};

export const unfollowUser = async (userId: string) => {
  const response = await api.delete(`/users/${userId}/follow`);
  return response.data;
};
