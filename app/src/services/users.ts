import api from './api';

export const getUserProfile = async (id: string) => {
  const response = await api.get(`/users/${id}`);
  return response.data.user;
};

export const updateMyProfile = async (profileData: {
  nickname?: string;
  avatarUrl?: string;
  bio?: string;
}) => {
  const response = await api.put('/users/me', {
    nickname: profileData.nickname,
    avatar_url: profileData.avatarUrl,
    bio: profileData.bio,
  });
  return response.data.user;
};

export const getUserPosts = async (id: string, page = 1, limit = 20) => {
  const response = await api.get(`/users/${id}/posts`, { params: { page, limit } });
  return response.data.list;
};

export const getUserLikes = async (id: string, page = 1, limit = 20) => {
  const response = await api.get(`/users/${id}/likes`, { params: { page, limit } });
  return response.data.list;
};

export const getUserFavorites = async (id: string, page = 1, limit = 20) => {
  const response = await api.get(`/users/${id}/favorites`, { params: { page, limit } });
  return response.data.list;
};
