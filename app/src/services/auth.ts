import api from './api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';

export interface User {
  id: string;
  deviceId?: string | null;
  phone?: string | null;
  nickname: string;
  avatarUrl?: string | null;
  bio?: string;
  authProvider?: 'guest' | 'phone' | 'invite' | string;
  followingCount?: number;
  followerCount?: number;
  likedCount?: number;
}

export const guestLogin = async () => {
  let deviceId = await AsyncStorage.getItem('deviceId');
  if (!deviceId) {
    deviceId = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    await AsyncStorage.setItem('deviceId', deviceId);
  }

  const response = await api.post('/auth/guest', { device_id: deviceId });
  const { token, user } = response.data;

  await AsyncStorage.setItem('token', token);
  await AsyncStorage.setItem('user', JSON.stringify(user));

  return { token, user };
};

export const sendSmsCode = async (phone: string) => {
  const response = await api.post('/auth/sms/send', { phone });
  return response.data;
};

export const verifySmsCode = async (phone: string, code: string) => {
  const response = await api.post('/auth/sms/verify', { phone, code });
  const { token, user } = response.data;

  await AsyncStorage.setItem('token', token);
  await AsyncStorage.setItem('user', JSON.stringify(user));

  return { token, user };
};

export const loginWithPassword = async (phone: string, password: string) => {
  const response = await api.post('/auth/login', { phone, password });
  const { token, user } = response.data;

  await AsyncStorage.setItem('token', token);
  await AsyncStorage.setItem('user', JSON.stringify(user));

  return { token, user };
};

export const registerWithInvite = async (phone: string, inviteCode: string, password: string) => {
  const response = await api.post('/auth/register', { phone, inviteCode, password });
  const { token, user } = response.data;

  await AsyncStorage.setItem('token', token);
  await AsyncStorage.setItem('user', JSON.stringify(user));

  return { token, user };
};

export const bindPhone = async (phone: string, code: string) => {
  const response = await api.post('/auth/bind-phone', { phone, code });
  const { user } = response.data;

  await AsyncStorage.setItem('user', JSON.stringify(user));

  return user as User;
};

export const setPassword = async (phone: string, code: string, password: string) => {
  const response = await api.post('/auth/set-password', { phone, code, password });
  return response.data as { success: boolean };
};

export const resetPassword = async (phone: string, code: string, password: string) => {
  const response = await api.post('/auth/reset-password', { phone, code, password });
  const { token, user } = response.data;

  await AsyncStorage.setItem('token', token);
  await AsyncStorage.setItem('user', JSON.stringify(user));

  return { token, user };
};

export const logout = async () => {
  try {
    await api.post('/auth/logout');
  } finally {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
  }
};
