import client from './client';
import type { ApiResponse, AuthResponse, LoginRequest, RegisterRequest, User } from '@/lib/types';

/**
 * 用户登录
 */
export async function login(data: LoginRequest): Promise<AuthResponse> {
  const response = await client.post<ApiResponse<AuthResponse>>('/auth/login', data);
  return response.data.data;
}

/**
 * 用户注册
 */
export async function register(data: RegisterRequest): Promise<AuthResponse> {
  const response = await client.post<ApiResponse<AuthResponse>>('/auth/register', data);
  return response.data.data;
}

/**
 * 刷新Token
 */
export async function refreshToken(refreshToken: string): Promise<AuthResponse> {
  const response = await client.post<ApiResponse<AuthResponse>>('/auth/refresh', {
    refresh_token: refreshToken,
  });
  return response.data.data;
}

/**
 * 获取当前用户信息
 */
export async function getMe(): Promise<User> {
  const response = await client.get<ApiResponse<User>>('/auth/me');
  return response.data.data;
}

/**
 * 退出登录
 */
export async function logout(): Promise<void> {
  try {
    await client.post('/auth/logout');
  } finally {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
    }
  }
}
