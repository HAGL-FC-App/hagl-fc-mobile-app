import { useAuthStore } from '../store/authStore';
import { authService } from '../services/authService';
import { User } from '../types/models';

export function useAuth() {
  const store = useAuthStore();

  const login = async (email: string, password: string) => {
    const res = await authService.login(email, password);
    store.setSession(res.user, res.token);
    return res.user;
  };

  const saveProfile = async (payload: Pick<User, 'fullName' | 'email' | 'phone'>) => {
    const updated = await authService.updateProfile(payload);
    store.updateUser(updated);
    return updated;
  };

  return {
    ...store,
    isAuthenticated: Boolean(store.user && store.token),
    login,
    saveProfile,
  };
}
