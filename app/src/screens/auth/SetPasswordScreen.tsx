import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../context/AuthContext';
import { sendSmsCode, setPassword } from '../../services/auth';

const phonePattern = /^1[3-9]\d{9}$/;

const SetPasswordScreen = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [phone, setPhone] = useState(user?.phone || '');
  const [smsSent, setSmsSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [code, setCode] = useState<string[]>(Array(6).fill(''));
  const [password, setPasswordValue] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [sending, setSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const codeInputs = useRef<Array<TextInput | null>>([]);

  useEffect(() => {
    if (!user || user.authProvider !== 'phone' || !user.phone) {
      showToast('请先绑定手机号');
      navigation.goBack();
      return;
    }
    setPhone(user.phone);
  }, [navigation, showToast, user]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleSendCode = async () => {
    if (!phonePattern.test(phone)) {
      showToast('手机号格式不正确');
      return;
    }

    setSending(true);
    try {
      await sendSmsCode(phone);
      setSmsSent(true);
      setCountdown(60);
      setCode(Array(6).fill(''));
      setTimeout(() => codeInputs.current[0]?.focus(), 100);
    } catch (error: any) {
      const message = error.response?.data?.error?.message || '验证码发送失败';
      showToast(message);
    } finally {
      setSending(false);
    }
  };

  const handleCodeChange = (text: string, index: number) => {
    const digit = text.replace(/\D/g, '').slice(-1);
    const next = [...code];
    next[index] = digit;
    setCode(next);
    if (digit && index < 5) {
      codeInputs.current[index + 1]?.focus();
    }
  };

  const handleSubmit = async () => {
    const codeValue = code.join('');
    if (codeValue.length !== 6 || code.includes('')) {
      showToast('请输入 6 位验证码');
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
      await setPassword(phone, codeValue, password);
      showToast('密码设置成功');
      navigation.goBack();
    } catch (error: any) {
      const message = error.response?.data?.error?.message || '密码设置失败';
      showToast(message);
    } finally {
      setSubmitting(false);
    }
  };

  const passwordVisible = smsSent && code.join('').length === 6 && !code.includes('');

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>设置密码</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        <View style={styles.phoneRow}>
          <Text style={styles.prefix}>+86</Text>
          <TextInput
            style={styles.phoneInput}
            value={phone}
            editable={false}
            keyboardType="phone-pad"
            placeholder="请输入手机号"
            maxLength={11}
          />
        </View>

        <TouchableOpacity
          style={[styles.primaryButton, (sending || countdown > 0) && styles.primaryButtonDisabled]}
          onPress={handleSendCode}
          disabled={sending || countdown > 0}
        >
          <Text style={styles.primaryButtonText}>
            {countdown > 0 ? `${countdown}s 后重发` : sending ? '发送中...' : '获取验证码'}
          </Text>
        </TouchableOpacity>

        {smsSent && (
          <View style={styles.codeSection}>
            <Text style={styles.codeHint}>验证码已发送至 {phone}</Text>
            <View style={styles.codeRow}>
              {code.map((digit, index) => (
                <TextInput
                  key={index}
                  ref={(ref) => {
                    codeInputs.current[index] = ref;
                  }}
                  style={[styles.codeInput, Boolean(digit) && styles.codeInputActive]}
                  value={digit}
                  onChangeText={(text) => handleCodeChange(text, index)}
                  onKeyPress={({ nativeEvent }) => {
                    if (nativeEvent.key === 'Backspace' && !code[index] && index > 0) {
                      codeInputs.current[index - 1]?.focus();
                    }
                  }}
                  keyboardType="number-pad"
                  maxLength={1}
                  editable={!submitting}
                />
              ))}
            </View>
          </View>
        )}

        {passwordVisible && (
          <View style={styles.passwordSection}>
            <TextInput
              style={styles.passwordInput}
              value={password}
              onChangeText={setPasswordValue}
              placeholder="请输入密码"
              secureTextEntry
              maxLength={64}
              editable={!submitting}
            />
            <TextInput
              style={styles.passwordInput}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="请再次输入密码"
              secureTextEntry
              maxLength={64}
              editable={!submitting}
            />
            <TouchableOpacity
              style={[styles.primaryButton, submitting && styles.primaryButtonDisabled]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              <Text style={styles.primaryButtonText}>{submitting ? '提交中...' : '完成'}</Text>
            </TouchableOpacity>
          </View>
        )}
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
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
  },
  title: {
    color: '#222',
    fontSize: 18,
    fontWeight: '700',
  },
  content: {
    paddingHorizontal: 22,
    paddingTop: 22,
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
  primaryButton: {
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FF8C00',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 26,
  },
  primaryButtonDisabled: {
    backgroundColor: '#FFC780',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  codeSection: {
    marginTop: 34,
  },
  codeHint: {
    color: '#777',
    fontSize: 14,
    marginBottom: 16,
  },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  codeInput: {
    width: 44,
    height: 52,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E6E6E6',
    backgroundColor: '#FAFAFA',
    textAlign: 'center',
    color: '#222',
    fontSize: 22,
    fontWeight: '700',
  },
  codeInputActive: {
    borderColor: '#FF8C00',
    backgroundColor: '#FFF8EF',
  },
  passwordSection: {
    marginTop: 28,
  },
  passwordInput: {
    height: 52,
    borderBottomWidth: 1,
    borderBottomColor: '#ECECEC',
    color: '#222',
    fontSize: 17,
    marginBottom: 12,
  },
});

export default SetPasswordScreen;
