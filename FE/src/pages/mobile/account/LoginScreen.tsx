import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { Input } from '../../../components/common/Input';
import { Button } from '../../../components/common/Button';
import { useAuth } from '../../../hooks/useAuth';
import { authService } from '../../../services/authService';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../../../utils/validation';
import { useNotificationStore } from '../../../store/notificationStore';
import { COLORS, RADIUS, SPACING } from '../../../styles/variables';
import { TYPOGRAPHY } from '../../../styles/typography';

type AuthMode = 'LOGIN' | 'REGISTER' | 'FORGOT' | 'RESET';

export const LoginScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const { login, register } = useAuth();
  const { showToast } = useNotificationStore();

  const [mode, setMode] = useState<AuthMode>('LOGIN');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrors({});
  };

  const navigateAfterAuth = () => {
    if (route.params?.redirectTo) {
      navigation.replace(route.params.redirectTo);
    } else {
      navigation.goBack();
    }
  };

  const handleLogin = async () => {
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        nextErr[String(i.path[0])] = i.message;
      });
      setErrors(nextErr);
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      await login(parsed.data.email, parsed.data.password);
      showToast('Đăng nhập thành công');
      navigateAfterAuth();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Đăng nhập thất bại. Vui lòng kiểm tra lại.',
        'ERROR'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    const parsed = registerSchema.safeParse({
      fullName,
      email,
      phone: phone.trim() || undefined,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        nextErr[String(i.path[0])] = i.message;
      });
      setErrors(nextErr);
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      await register({
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        phone: parsed.data.phone,
        password: parsed.data.password,
      });
      showToast('Đăng ký tài khoản thành công');
      navigateAfterAuth();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Đăng ký thất bại. Vui lòng thử lại.',
        'ERROR'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async () => {
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setErrors({ email: parsed.error.issues[0]?.message ?? 'Email không hợp lệ' });
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await authService.forgotPassword(parsed.data.email);
      showToast('Nếu email tồn tại, hướng dẫn đặt lại mật khẩu đã được gửi.');
      switchMode('RESET');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Không thể gửi yêu cầu đặt lại mật khẩu.',
        'ERROR'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    const parsed = resetPasswordSchema.safeParse({
      token: resetToken,
      newPassword: password,
      confirmPassword,
    });
    if (!parsed.success) {
      const nextErr: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        nextErr[String(i.path[0])] = i.message;
      });
      setErrors(nextErr);
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await authService.resetPassword(parsed.data.token, parsed.data.newPassword);
      showToast('Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.');
      setPassword('');
      setConfirmPassword('');
      setResetToken('');
      switchMode('LOGIN');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Không thể đặt lại mật khẩu.',
        'ERROR'
      );
    } finally {
      setLoading(false);
    }
  };

  const headerTitle =
    mode === 'REGISTER'
      ? 'Đăng Ký'
      : mode === 'FORGOT'
        ? 'Quên Mật Khẩu'
        : mode === 'RESET'
          ? 'Đặt Lại Mật Khẩu'
          : 'Đăng Nhập';

  return (
    <MobileStackLayout title={headerTitle} onBack={() => navigation.goBack()}>
      <ScrollView contentContainerStyle={styles.container}>
        {mode === 'LOGIN' || mode === 'REGISTER' ? (
          <View style={styles.tabRow}>
            <TouchableOpacity
              style={[styles.tab, mode === 'LOGIN' && styles.tabActive]}
              onPress={() => switchMode('LOGIN')}
            >
              <Text
                style={[
                  TYPOGRAPHY.body,
                  {
                    fontWeight: '700',
                    color: mode === 'LOGIN' ? COLORS.secondary : COLORS.textSecondary,
                  },
                ]}
              >
                Đăng nhập
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, mode === 'REGISTER' && styles.tabActive]}
              onPress={() => switchMode('REGISTER')}
            >
              <Text
                style={[
                  TYPOGRAPHY.body,
                  {
                    fontWeight: '700',
                    color: mode === 'REGISTER' ? COLORS.secondary : COLORS.textSecondary,
                  },
                ]}
              >
                Đăng ký
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {mode === 'REGISTER' ? (
          <>
            <Text style={TYPOGRAPHY.caption}>Bản dùng thử. Hãy dùng thông tin giả lập và mật khẩu riêng cho lần thử này.</Text>
            <Input
              label="Họ và tên *"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Nguyễn Văn Hùng"
              error={errors.fullName}
            />
            <Input
              label="Số điện thoại"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="0912345678"
              error={errors.phone}
            />
          </>
        ) : null}

        {mode !== 'RESET' ? (
          <Input
            label="Email *"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="email@haglfc.vn"
            error={errors.email}
          />
        ) : (
          <Input
            label="Mã đặt lại mật khẩu (Token) *"
            value={resetToken}
            onChangeText={setResetToken}
            autoCapitalize="none"
            placeholder="Dán mã token từ email"
            error={errors.token}
          />
        )}

        {mode !== 'FORGOT' ? (
          <Input
            label={mode === 'RESET' ? 'Mật khẩu mới *' : 'Mật khẩu *'}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder={
              mode === 'LOGIN' ? 'Nhập mật khẩu' : '8+ ký tự, chữ hoa, thường, số, ký tự đặc biệt'
            }
            error={errors.password ?? errors.newPassword}
          />
        ) : null}

        {mode === 'REGISTER' || mode === 'RESET' ? (
          <Input
            label="Xác nhận mật khẩu *"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            error={errors.confirmPassword}
          />
        ) : null}

        {mode === 'LOGIN' ? (
          <>
            <Button title="Đăng nhập" loading={loading} onPress={handleLogin} />
            {process.env.EXPO_PUBLIC_PASSWORD_RESET === 'true' && (
              <TouchableOpacity style={styles.linkBtn} onPress={() => switchMode('FORGOT')}>
                <Text style={[TYPOGRAPHY.caption, styles.linkText]}>Quên mật khẩu?</Text>
              </TouchableOpacity>
            )}
          </>
        ) : mode === 'REGISTER' ? (
          <Button title="Tạo tài khoản" loading={loading} onPress={handleRegister} />
        ) : mode === 'FORGOT' ? (
          <>
            <Button title="Gửi yêu cầu đặt lại" loading={loading} onPress={handleForgot} />
            <TouchableOpacity style={styles.linkBtn} onPress={() => switchMode('LOGIN')}>
              <Text style={[TYPOGRAPHY.caption, styles.linkText]}>Quay lại đăng nhập</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Button title="Đặt lại mật khẩu" loading={loading} onPress={handleReset} />
            <TouchableOpacity style={styles.linkBtn} onPress={() => switchMode('LOGIN')}>
              <Text style={[TYPOGRAPHY.caption, styles.linkText]}>Quay lại đăng nhập</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: SPACING.xl },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 4,
    marginBottom: SPACING.md,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: RADIUS.button - 2,
  },
  tabActive: {
    backgroundColor: COLORS.primary,
  },
  linkBtn: {
    alignItems: 'center',
    marginTop: SPACING.md,
    paddingVertical: 6,
  },
  linkText: {
    color: COLORS.primaryDark,
    fontWeight: '600',
  },
});
