import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  bindPhone as bindPhoneRequest,
  guestLogin,
  loginWithPassword as loginWithPasswordRequest,
  logout as authLogout,
  registerWithInvite,
  resetPassword as resetPasswordRequest,
  User,
  verifySmsCode,
} from '../services/auth';
import { resetToMainTabs } from '../navigation/navigationRef';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  networkError: string | null;
  clearNetworkError: () => void;
  login: () => Promise<void>;
  loginWithSms: (phone: string, code: string) => Promise<{ token: string; user: User }>;
  loginWithPassword: (phone: string, password: string) => Promise<{ token: string; user: User }>;
  register: (phone: string, inviteCode: string, password: string) => Promise<{ token: string; user: User }>;
  resetPassword: (phone: string, code: string, password: string) => Promise<{ token: string; user: User }>;
  bindPhone: (phone: string, code: string) => Promise<User>;
  logout: () => Promise<void>;
  updateUser: (user: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const GUEST_LOGIN_TIMEOUT_MS = 5000;
const NETWORK_ERROR_MESSAGE = '网络连接失败，部分功能暂时不可用';

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => {
        reject(new Error(`Request timed out after ${timeoutMs}ms`));
      }, timeoutMs);
    }),
  ]);
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [networkError, setNetworkError] = useState<string | null>(null);

  useEffect(() => {
    const bootstrapAsync = async () => {
      try {
        const storedToken = await AsyncStorage.getItem('token');
        const storedUser = await AsyncStorage.getItem('user');
        
        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        } else {
          // G1: App启动时自动调用guest login获取token
          const { token: guestToken, user: guestUser } = await withTimeout(
            guestLogin(),
            GUEST_LOGIN_TIMEOUT_MS,
          );
          setToken(guestToken);
          setUser(guestUser);
          setNetworkError(null);
        }
      } catch (e) {
        console.error('Failed to load auth data', e);
        setNetworkError(NETWORK_ERROR_MESSAGE);
      } finally {
        setIsLoading(false);
      }
    };

    bootstrapAsync();
  }, []);

  const login = async () => {
    setIsLoading(true);
    try {
      const { token: guestToken, user: guestUser } = await withTimeout(
        guestLogin(),
        GUEST_LOGIN_TIMEOUT_MS,
      );
      setToken(guestToken);
      setUser(guestUser);
      setNetworkError(null);
    } catch (e) {
      console.error('Login failed', e);
      setNetworkError(NETWORK_ERROR_MESSAGE);
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithSms = async (phone: string, code: string) => {
    setIsLoading(true);
    try {
      const result = await verifySmsCode(phone, code);
      setToken(result.token);
      setUser(result.user);
      setNetworkError(null);
      return result;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithPassword = async (phone: string, password: string) => {
    setIsLoading(true);
    try {
      const result = await loginWithPasswordRequest(phone, password);
      setToken(result.token);
      setUser(result.user);
      setNetworkError(null);
      return result;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (phone: string, inviteCode: string, password: string) => {
    setIsLoading(true);
    try {
      const result = await registerWithInvite(phone, inviteCode, password);
      setToken(result.token);
      setUser(result.user);
      setNetworkError(null);
      return result;
    } finally {
      setIsLoading(false);
    }
  };

  const resetPassword = async (phone: string, code: string, password: string) => {
    setIsLoading(true);
    try {
      const result = await resetPasswordRequest(phone, code, password);
      setToken(result.token);
      setUser(result.user);
      setNetworkError(null);
      return result;
    } finally {
      setIsLoading(false);
    }
  };

  const bindPhone = async (phone: string, code: string) => {
    const updatedUser = await bindPhoneRequest(phone, code);
    setUser(updatedUser);
    setNetworkError(null);
    return updatedUser;
  };

  const logout = async () => {
    await authLogout();
    setToken(null);
    setUser(null);
    resetToMainTabs();
  };

  const updateUser = (updatedFields: Partial<User>) => {
    if (user) {
      const newUser = { ...user, ...updatedFields };
      setUser(newUser);
      AsyncStorage.setItem('user', JSON.stringify(newUser));
    }
  };

  const clearNetworkError = () => {
    setNetworkError(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        networkError,
        clearNetworkError,
        login,
        loginWithSms,
        loginWithPassword,
        register,
        resetPassword,
        bindPhone,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
