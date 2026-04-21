import client from './client';
import type {
  ApiResponse,
  PaginatedResponse,
  PaginationParams,
  ApiConfig,
  CreateApiConfigRequest,
  ApiConfigTemplate,
} from '@/lib/types';

const BASE = '/api-config';

/**
 * 获取API配置列表
 */
export async function getApiConfigs(
  params?: PaginationParams & { function_type?: string }
): Promise<PaginatedResponse<ApiConfig>> {
  const response = await client.get<ApiResponse<PaginatedResponse<ApiConfig>>>(
    BASE,
    { params }
  );
  return response.data.data;
}

/**
 * 获取API配置详情
 */
export async function getApiConfig(id: string): Promise<ApiConfig> {
  const response = await client.get<ApiResponse<ApiConfig>>(`${BASE}/${id}`);
  return response.data.data;
}

/**
 * 创建API配置
 */
export async function createApiConfig(data: CreateApiConfigRequest): Promise<ApiConfig> {
  const response = await client.post<ApiResponse<ApiConfig>>(BASE, data);
  return response.data.data;
}

/**
 * 更新API配置
 */
export async function updateApiConfig(
  id: string,
  data: Partial<CreateApiConfigRequest>
): Promise<ApiConfig> {
  const response = await client.put<ApiResponse<ApiConfig>>(`${BASE}/${id}`, data);
  return response.data.data;
}

/**
 * 删除API配置
 */
export async function deleteApiConfig(id: string): Promise<void> {
  await client.delete(`${BASE}/${id}`);
}

/**
 * 获取预设模板
 */
export async function getApiConfigTemplates(): Promise<ApiConfigTemplate[]> {
  const response = await client.get<ApiResponse<ApiConfigTemplate[]>>(
    `${BASE}/templates`
  );
  return response.data.data;
}

/**
 * 获取调用统计
 */
export async function getApiConfigStats(id: string): Promise<{
  id: string;
  name: string;
  success_count: number;
  fail_count: number;
  total_calls: number;
  success_rate: number;
  avg_response_ms: number;
  health_status: string;
  last_health_check?: string;
}> {
  const response = await client.get<ApiResponse<{
    id: string;
    name: string;
    success_count: number;
    fail_count: number;
    total_calls: number;
    success_rate: number;
    avg_response_ms: number;
    health_status: string;
    last_health_check?: string;
  }>>(`${BASE}/${id}/stats`);
  return response.data.data;
}
