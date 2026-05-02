import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { useNavigation, useRoute } from '@react-navigation/native';
import { sendSmsCode } from '../../services/auth';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';

const phonePattern = /^1[3-9]\d{9}$/;
type LoginMode = 'sms' | 'password';

const LoginScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { loginWithSms, bindPhone, loginWithPassword } = useAuth();
  const { showToast } = useToast();
  const mode = route.params?.mode === 'bind' ? 'bind' : 'login';
  const [loginMode, setLoginMode] = useState<LoginMode>('sms');
  const activeLoginMode = mode === 'bind' ? 'sms' : loginMode;

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [smsSent, setSmsSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [code, setCode] = useState<string[]>(Array(6).fill(''));
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const codeInputs = useRef<Array<TextInput | null>>([]);
  const submittedCodeRef = useRef('');

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const close = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('MainTabs');
    }
  }, [navigation]);

  const handleSendCode = async () => {
    if (!phonePattern.test(phone)) {
      showToast('请输入正确的手机号');
      return;
    }

    setSending(true);
    try {
      await sendSmsCode(phone);
      setSmsSent(true);
      setCountdown(60);
      submittedCodeRef.current = '';
      setCode(Array(6).fill(''));
      setTimeout(() => codeInputs.current[0]?.focus(), 100);
    } catch (error: any) {
      const message = error.response?.data?.error?.message || '验证码发送失败';
      showToast(message);
    } finally {
      setSending(false);
    }
  };

  const switchLoginMode = () => {
    const nextMode = activeLoginMode === 'sms' ? 'password' : 'sms';
    setLoginMode(nextMode);
    submittedCodeRef.current = '';
    setCode(Array(6).fill(''));
    setSmsSent(false);
    setPassword('');
  };

  const handlePasswordLogin = async () => {
    if (!phonePattern.test(phone)) {
      showToast('请输入正确的手机号');
      return;
    }
    if (password.length < 6 || password.length > 64) {
      showToast('密码需为 6-64 位');
      return;
    }

    setVerifying(true);
    try {
      await loginWithPassword(phone, password);
      showToast('登录成功');
      close();
    } catch (error: any) {
      const message = error.response?.data?.error?.message || '登录失败，请重试';
      showToast(message);
    } finally {
      setVerifying(false);
    }
  };

  const handleVerify = useCallback(
    async (value: string) => {
      if (verifying) return;
      setVerifying(true);
      try {
        if (mode === 'bind') {
          await bindPhone(phone, value);
          showToast('手机号绑定成功');
        } else {
          await loginWithSms(phone, value);
          showToast('登录成功');
        }
        close();
      } catch (error: any) {
        const message = error.response?.data?.error?.message || '验证码错误，请重试';
        showToast(message);
        submittedCodeRef.current = '';
        setCode(Array(6).fill(''));
        setTimeout(() => codeInputs.current[0]?.focus(), 100);
      } finally {
        setVerifying(false);
      }
    },
    [bindPhone, close, loginWithSms, mode, phone, showToast, verifying],
  );

  useEffect(() => {
    const value = code.join('');
    if (
      activeLoginMode === 'sms' &&
      value.length === 6 &&
      !code.includes('') &&
      value !== submittedCodeRef.current
    ) {
      submittedCodeRef.current = value;
      handleVerify(value);
    }
  }, [activeLoginMode, code, handleVerify]);

  const handleCodeChange = (text: string, index: number) => {
    const digit = text.replace(/\D/g, '').slice(-1);
    const next = [...code];
    next[index] = digit;
    setCode(next);
    if (digit && index < 5) {
      codeInputs.current[index + 1]?.focus();
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <Text style={styles.title}>{mode === 'bind' ? '绑定手机号' : '手机号登录'}</Text>
        <TouchableOpacity onPress={close} hitSlop={10}>
          <Text style={styles.skip}>跳过</Text>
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
            editable={!verifying}
            maxLength={11}
          />
        </View>

        {mode !== 'bind' && (
          <TouchableOpacity style={styles.modeSwitch} onPress={switchLoginMode} disabled={verifying}>
            <Text style={styles.modeSwitchText}>
              {activeLoginMode === 'sms' ? '密码登录' : '验证码登录'}
            </Text>
          </TouchableOpacity>
        )}

        {activeLoginMode === 'sms' ? (
          <TouchableOpacity
            style={[styles.primaryButton, (sending || countdown > 0) && styles.primaryButtonDisabled]}
            onPress={handleSendCode}
            disabled={sending || countdown > 0}
          >
            <Text style={styles.primaryButtonText}>
              {countdown > 0 ? `${countdown}s 后重发` : sending ? '发送中...' : '获取验证码'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.passwordSection}>
            <TextInput
              style={styles.passwordInput}
              value={password}
              onChangeText={setPassword}
              placeholder="请输入密码"
              secureTextEntry
              maxLength={64}
              editable={!verifying}
            />
            <TouchableOpacity
              style={[styles.primaryButton, verifying && styles.primaryButtonDisabled]}
              onPress={handlePasswordLogin}
              disabled={verifying}
            >
              <Text style={styles.primaryButtonText}>{verifying ? '登录中...' : '登录'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.forgotButton}
              onPress={() => navigation.navigate('ForgotPassword')}
              disabled={verifying}
            >
              <Text style={styles.forgotText}>忘记密码?</Text>
            </TouchableOpacity>
          </View>
        )}

        {activeLoginMode === 'sms' && smsSent && (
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
                  editable={!verifying}
                />
              ))}
            </View>
            <View style={styles.verifyRow}>
              {verifying && <Ionicons name="sync" size={16} color="#FF8C00" />}
              <Text style={styles.verifyText}>{verifying ? '验证中...' : '输入 6 位验证码后自动验证'}</Text>
            </View>
          </View>
        )}

        {mode !== 'bind' && (
          <TouchableOpacity
            style={styles.registerLink}
            onPress={() => navigation.navigate('Register')}
            disabled={verifying}
          >
            <Text style={styles.registerText}>
              没有账号？<Text style={styles.registerTextAccent}>邀请码注册</Text>
            </Text>
          </TouchableOpacity>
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
  modeSwitch: {
    alignSelf: 'flex-end',
    paddingVertical: 12,
  },
  modeSwitchText: {
    color: '#FF8C00',
    fontSize: 14,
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
  passwordSection: {
    marginTop: 6,
  },
  passwordInput: {
    height: 52,
    borderBottomWidth: 1,
    borderBottomColor: '#ECECEC',
    color: '#222',
    fontSize: 17,
  },
  forgotButton: {
    alignSelf: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  forgotText: {
    color: '#999',
    fontSize: 14,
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
  verifyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  verifyText: {
    color: '#999',
    fontSize: 13,
    marginLeft: 6,
  },
  registerLink: {
    alignSelf: 'center',
    paddingVertical: 18,
    paddingHorizontal: 12,
    marginTop: 18,
  },
  registerText: {
    color: '#999',
    fontSize: 14,
  },
  registerTextAccent: {
    color: '#FF8C00',
    fontWeight: '600',
  },
});

export default LoginScreen;
