import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MobileStackLayout } from '../../../layouts/MobileStackLayout';
import { Input } from '../../../components/common/Input';
import { Button } from '../../../components/common/Button';
import { useAuth } from '../../../hooks/useAuth';
import { loginSchema } from '../../../utils/validation';
import { useNotificationStore } from '../../../store/notificationStore';
import { SPACING } from '../../../styles/variables';

export const LoginScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const { login } = useAuth();
  const { showToast } = useNotificationStore();
  const [email, setEmail] = useState('hung.nguyen@haglfc.vn');
  const [password, setPassword] = useState('12345678');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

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
      if (route.params?.redirectTo) {
        navigation.replace(route.params.redirectTo);
      } else {
        navigation.goBack();
      }
    } catch {
      showToast('Đăng nhập thất bại. Vui lòng kiểm tra lại.', 'ERROR');
    } finally {
      setLoading(false);
    }
  };

  return (
    <MobileStackLayout title="Đăng Nhập" onBack={() => navigation.goBack()}>
      <View style={styles.container}>
        <Input
          label="Email *"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          error={errors.email}
        />
        <Input
          label="Mật khẩu *"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          error={errors.password}
        />
        <Button title="Đăng nhập" loading={loading} onPress={handleLogin} />
      </View>
    </MobileStackLayout>
  );
};

const styles = StyleSheet.create({
  container: { padding: SPACING.md },
});
