import client from './client';
import type { ApiResponse } from '@/lib/types';

export interface PlatformConfig {
  id: string;
  provider: string;
  api_key: string;
  base_url: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * 获取所有平台配置
 */
export async function getPlatformConfigs(): Promise<PlatformConfig[]> {
  const response = await client.get<ApiResponse<PlatformConfig[]>>('/platform-config');
  return response.data.data;
}

/**
 * 更新平台配置
 */
export async function updatePlatformConfig(
  provider: string,
  data: { api_key?: string; base_url?: string; is_active?: boolean }
): Promise<PlatformConfig> {
  const response = await client.put<ApiResponse<PlatformConfig>>(
    `/platform-config/${provider}`,
    data
  );
  return response.data.data;
}