import { create } from 'zustand';
import type { User } from '@/lib/types';
import * as authApi from '@/lib/api/auth';
import { setInitializing } from '@/lib/api/client';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, nickname?: string) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
  initialize: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (email: string, password: string) => {
    const authResponse = await authApi.login({ email, password });
    const { access_token, user } = authResponse;

    if (typeof window !== 'undefined') {
      localStorage.setItem('access_token', access_token);
      localStorage.setItem('refresh_token', authResponse.refresh_token);
      localStorage.setItem('user', JSON.stringify(user));
    }

    set({
      user,
      token: access_token,
      isAuthenticated: true,
    });
  },

  register: async (email: string, password: string, nickname?: string) => {
    const authResponse = await authApi.register({ email, password, nickname });
    const { access_token, user } = authResponse;

    if (typeof window !== 'undefined') {
      localStorage.setItem('access_token', access_token);
      localStorage.setItem('refresh_token', authResponse.refresh_token);
      localStorage.setItem('user', JSON.stringify(user));
    }

    set({
      user,
      token: access_token,
      isAuthenticated: true,
    });
  },

  logout: async () => {
    await authApi.logout();
    set({
      user: null,
      token: null,
      isAuthenticated: false,
    });
  },

  setUser: (user: User) => {
    set({ user });
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(user));
    }
  },

  initialize: async () => {
    setInitializing(true);
    try {
      if (typeof window !== 'undefined') {
        const token = localStorage.getItem('access_token');
        const userStr = localStorage.getItem('user');

        if (token && userStr) {
          const user = JSON.parse(userStr) as User;
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
          });

          // 验证token是否有效
          try {
            const freshUser = await authApi.getMe();
            set({ user: freshUser });
            localStorage.setItem('user', JSON.stringify(freshUser));
          } catch {
            // token过期，清除
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            localStorage.removeItem('user');
            set({
              user: null,
              token: null,
              isAuthenticated: false,
              isLoading: false,
            });
          }
        } else {
          set({ isLoading: false });
        }
      } else {
        set({ isLoading: false });
      }
    } catch {
      set({ isLoading: false });
    } finally {
      setInitializing(false);
    }
  },
}));
