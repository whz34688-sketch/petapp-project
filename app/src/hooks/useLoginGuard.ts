import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';

type GuardedCallback = () => void | Promise<void>;

export function useLoginGuard() {
  const navigation = useNavigation<any>();
  const { user } = useAuth();

  const requireLogin = useCallback(
    (callback: GuardedCallback) => {
      if (!user || user.authProvider === 'guest') {
        Alert.alert('提示', '该功能需要登录，是否现在登录？', [
          { text: '取消', style: 'cancel' },
          { text: '去登录', onPress: () => navigation.navigate('Login') },
        ]);
        return false;
      }

      callback();
      return true;
    },
    [navigation, user?.authProvider],
  );

  return { requireLogin };
}
