import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';

const phonePattern = /^1[3-9]\d{9}$/;

const RegisterScreen = () => {
  const navigation = useNavigation<any>();
  const { register } = useAuth();
  const { showToast } = useToast();
  const [phone, setPhone] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const goHome = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'MainTabs' }],
    });
  };

  const handleRegister = async () => {
    if (!phonePattern.test(phone)) {
      showToast('请输入正确的手机号');
      return;
    }
    if (!inviteCode.trim()) {
      showToast('请输入邀请码');
      return;
    }
    if (password.length < 6 || password.length > 64) {
      showToast('密码需为 6-64 位');
      return;
    }
    if (password !== confirmPassword) {
      showToast('两次输入的密码不一致');
      return;
    }

    setSubmitting(true);
    try {
      await register(phone, inviteCode.trim(), password);
      showToast('注册成功');
      goHome();
    } catch (error: any) {
      const message = error.response?.data?.error?.message || '注册失败，请重试';
      showToast(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <Text style={styles.title}>邀请码注册</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10}>
          <Text style={styles.skip}>取消</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.phoneRow}>
          <Text style={styles.prefix}>+86</Text>
          <TextInput
            style={styles.phoneInput}
            value={phone}
            onChangeText={(value) => setPhone(value.replace(/\D/g, '').slice(0, 11))}
            keyboardType="phone-pad"
            placeholder="请输入手机号"
            editable={!submitting}
            maxLength={11}
          />
        </View>

        <TextInput
          style={styles.textInput}
          value={inviteCode}
          onChangeText={setInviteCode}
          placeholder="请输入邀请码"
          autoCapitalize="none"
          autoCorrect={false}
          editable={!submitting}
          maxLength={64}
        />

        <TextInput
          style={styles.textInput}
          value={password}
          onChangeText={setPassword}
          placeholder="请设置密码"
          secureTextEntry
          editable={!submitting}
          maxLength={64}
        />

        <TextInput
          style={styles.textInput}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="请再次输入密码"
          secureTextEntry
          editable={!submitting}
          maxLength={64}
        />

        <TouchableOpacity
          style={[styles.primaryButton, submitting && styles.primaryButtonDisabled]}
          onPress={handleRegister}
          disabled={submitting}
        >
          <Text style={styles.primaryButtonText}>{submitting ? '注册中...' : '注册'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.loginLink}
          onPress={() => navigation.navigate('Login', { mode: 'login' })}
          disabled={submitting}
        >
          <Text style={styles.loginText}>
            已有账号？<Text style={styles.loginTextAccent}>去登录</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 54,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingBottom: 22,
  },
  title: {
    color: '#222',
    fontSize: 24,
    fontWeight: '700',
  },
  skip: {
    color: '#999',
    fontSize: 15,
  },
  content: {
    paddingHorizontal: 22,
  },
  phoneRow: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#ECECEC',
  },
  prefix: {
    color: '#222',
    fontSize: 20,
    fontWeight: '600',
    marginRight: 16,
  },
  phoneInput: {
    flex: 1,
    color: '#222',
    fontSize: 22,
    fontWeight: '600',
  },
  textInput: {
    height: 52,
    borderBottomWidth: 1,
    borderBottomColor: '#ECECEC',
    color: '#222',
    fontSize: 17,
    marginTop: 8,
  },
  primaryButton: {
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FF8C00',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
  },
  primaryButtonDisabled: {
    backgroundColor: '#FFC780',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  loginLink: {
    alignSelf: 'center',
    paddingVertical: 18,
    paddingHorizontal: 12,
  },
  loginText: {
    color: '#999',
    fontSize: 14,
  },
  loginTextAccent: {
    color: '#FF8C00',
    fontWeight: '600',
  },
});

export default RegisterScreen;
