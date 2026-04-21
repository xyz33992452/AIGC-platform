import client from './client';
import type {
  ApiResponse,
  PaginatedResponse,
  PaginationParams,
  Work,
  CreateWorkRequest,
} from '@/lib/types';

/**
 * 获取作品列表（展示大厅）
 */
export async function getWorks(
  params?: PaginationParams & { tag?: string; sort?: string }
): Promise<PaginatedResponse<Work>> {
  const response = await client.get<ApiResponse<PaginatedResponse<Work>>>('/showcase/works', {
    params,
  });
  return response.data.data;
}

/**
 * 获取作品详情
 */
export async function getWorkDetail(id: string): Promise<Work> {
  const response = await client.get<ApiResponse<Work>>(`/showcase/works/${id}`);
  return response.data.data;
}

/**
 * 点赞作品
 */
export async function likeWork(id: string): Promise<void> {
  await client.post(`/showcase/works/${id}/like`);
}

/**
 * 取消点赞
 */
export async function unlikeWork(id: string): Promise<void> {
  await client.delete(`/showcase/works/${id}/like`);
}

/**
 * 收藏作品
 */
export async function favoriteWork(id: string): Promise<void> {
  await client.post(`/showcase/works/${id}/favorite`);
}

/**
 * 取消收藏
 */
export async function unfavoriteWork(id: string): Promise<void> {
  await client.delete(`/showcase/works/${id}/favorite`);
}

/**
 * 创建作品
 */
export async function createWork(data: CreateWorkRequest): Promise<Work> {
  const response = await client.post<ApiResponse<Work>>('/showcase/works', data);
  return response.data.data;
}

/**
 * 删除作品
 */
export async function deleteWork(id: string): Promise<void> {
  await client.delete(`/showcase/works/${id}`);
}

/**
 * 获取我的作品
 */
export async function getMyWorks(
  params?: PaginationParams
): Promise<PaginatedResponse<Work>> {
  const response = await client.get<ApiResponse<PaginatedResponse<Work>>>(
    '/showcase/my-works',
    { params }
  );
  return response.data.data;
}

/**
 * 获取热门标签
 */
export async function getHotTags(): Promise<string[]> {
  const response = await client.get<ApiResponse<string[]>>('/showcase/tags');
  return response.data.data;
}
