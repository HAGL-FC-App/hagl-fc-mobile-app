import { useAuthStore } from '../store/authStore';
import { authService } from '../services/authService';
import { setMonitoringUser, trackEvent } from '../services/monitoring';
import { User } from '../types/models';

export function useAuth() {
  const store = useAuthStore();

  const login = async (email: string, password: string) => {
    const res = await authService.login(email, password);
    store.setSession(res.user, res.token, res.refreshToken ?? null);
    setMonitoringUser({ id: res.user.id });
    trackEvent('auth_login_success');
    return res.user;
  };

  const register = async (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
  }) => {
    const res = await authService.register(payload);
    store.setSession(res.user, res.token, res.refreshToken ?? null);
    setMonitoringUser({ id: res.user.id });
    trackEvent('auth_register_success');
    return res.user;
  };

  const logout = async () => {
    await authService.logout(store.refreshToken);
    store.logout();
    setMonitoringUser(null);
    trackEvent('auth_logout');
  };

  const saveProfile = async (payload: Pick<User, 'fullName' | 'email' | 'phone'>) => {
    const updated = await authService.updateProfile(payload, store.user);
    store.updateUser(updated);
    return updated;
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    await authService.changePassword(currentPassword, newPassword);
  };

  return {
    ...store,
    isAuthenticated: Boolean(store.user && store.token),
    login,
    register,
    logout,
    saveProfile,
    changePassword,
  };
}
