import client from './client';
import type {
  ApiResponse,
  PaginatedResponse,
  PaginationParams,
  Asset,
  AssetType,
  CreateAssetRequest,
  UpdateAssetRequest,
} from '@/lib/types';

/**
 * Map frontend AssetType (singular) to backend API path (plural)
 */
const typeToPath: Record<AssetType, string> = {
  character: 'characters',
  costume: 'costumes',
  scene: 'scenes',
  prop: 'props',
};

/**
 * 获取资产列表
 */
export async function getAssets(
  type: AssetType,
  params?: PaginationParams & { search?: string; tag?: string }
): Promise<PaginatedResponse<Asset>> {
  const response = await client.get<ApiResponse<PaginatedResponse<Asset>>>(`/assets/${typeToPath[type]}`, {
    params,
  });
  return response.data.data;
}

/**
 * 获取资产详情
 */
export async function getAsset(type: AssetType, id: string): Promise<Asset> {
  const response = await client.get<ApiResponse<Asset>>(`/assets/${typeToPath[type]}/${id}`);
  return response.data.data;
}

/**
 * 上传文件
 */
export async function uploadFile(file: File): Promise<{ url: string; thumbnail_url?: string }> {
  const formData = new FormData();
  formData.append('file', file);

  // 获取 token
  const token = localStorage.getItem('access_token');

  // 直接使用 fetch，避免 axios Content-Type 问题
  const response = await fetch('/api/v1/assets/upload', {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`上传失败: ${response.status}`);
  }

  const result = await response.json();
  return result.data;
}

/**
 * 创建人物 (matches backend CharacterCreate schema)
 */
export async function createCharacter(data: {
  name: string;
  description?: string;
  gender?: string;
  age_range?: string;
  style_tags?: string[];
  reference_images?: string[];
  thumbnail_url?: string;
  is_public?: boolean;
}): Promise<Asset> {
  const response = await client.post<ApiResponse<Asset>>('/assets/characters', data);
  return response.data.data;
}

/**
 * 更新人物 (matches backend CharacterUpdate schema)
 */
export async function updateCharacter(
  id: string,
  data: {
    name?: string;
    description?: string;
    gender?: string;
    age_range?: string;
    style_tags?: string[];
    reference_images?: string[];
    thumbnail_url?: string;
    is_public?: boolean;
  }
): Promise<Asset> {
  const response = await client.put<ApiResponse<Asset>>(`/assets/characters/${id}`, data);
  return response.data.data;
}

/**
 * 创建资产 (generic, JSON body)
 */
export async function createAsset(
  type: AssetType,
  data: CreateAssetRequest
): Promise<Asset> {
  const response = await client.post<ApiResponse<Asset>>(`/assets/${typeToPath[type]}`, data);
  return response.data.data;
}

/**
 * 更新资产
 */
export async function updateAsset(
  type: AssetType,
  id: string,
  data: UpdateAssetRequest
): Promise<Asset> {
  const response = await client.put<ApiResponse<Asset>>(`/assets/${typeToPath[type]}/${id}`, data);
  return response.data.data;
}

/**
 * 删除资产
 */
export async function deleteAsset(type: AssetType, id: string): Promise<void> {
  await client.delete(`/assets/${typeToPath[type]}/${id}`);
}

/**
 * 获取所有标签
 */
export async function getAssetTags(type: AssetType): Promise<string[]> {
  const response = await client.get<ApiResponse<string[]>>(`/assets/${typeToPath[type]}/tags`);
  return response.data.data;
}
