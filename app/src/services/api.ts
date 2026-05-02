import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { config } from '../config';
import { navigateToLogin } from '../navigation/navigationRef';

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const api = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 10000,
});

api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

let refreshPromise: Promise<string> | null = null;

async function refreshToken() {
  const token = await AsyncStorage.getItem('token');
  if (!token) {
    throw new Error('No token to refresh');
  }

  const response = await axios.post(
    `${config.apiBaseUrl}/auth/refresh`,
    {},
    {
      timeout: 10000,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const newToken = response.data.token as string;
  await AsyncStorage.setItem('token', newToken);
  return newToken;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableRequestConfig | undefined;
    const status = error.response?.status;

    if (
      status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest.url?.includes('/auth/refresh')
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      refreshPromise = refreshPromise ?? refreshToken().finally(() => {
        refreshPromise = null;
      });
      const newToken = await refreshPromise;
      originalRequest.headers = originalRequest.headers ?? {};
      (originalRequest.headers as any).Authorization = `Bearer ${newToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
      navigateToLogin();
      return Promise.reject(refreshError);
    }
  },
);

export default api;
