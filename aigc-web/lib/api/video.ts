import client from './client';
import type {
  ApiResponse,
  PaginatedResponse,
  PaginationParams,
  VideoProcessTask,
  VideoToolType,
  DeAiParams,
  MattingParams,
  MergeParams,
  BlurParams,
  NoiseParams,
} from '@/lib/types';

const BASE = '/video-process';

/**
 * 创建视频处理任务
 */
export async function createVideoTask<T extends VideoToolType>(
  type: T,
  file: File,
  params: T extends 'de_ai' ? DeAiParams
    : T extends 'matting' ? MattingParams
    : T extends 'merge' ? MergeParams
    : T extends 'blur' ? BlurParams
    : T extends 'noise' ? NoiseParams
    : Record<string, unknown>
): Promise<VideoProcessTask> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('params', JSON.stringify(params));

  const response = await client.post<ApiResponse<VideoProcessTask>>(
    `${BASE}/${type}`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return response.data.data;
}

/**
 * 获取视频处理任务详情
 */
export async function getVideoTask(id: string): Promise<VideoProcessTask> {
  const response = await client.get<ApiResponse<VideoProcessTask>>(`${BASE}/tasks/${id}`);
  return response.data.data;
}

/**
 * 获取视频处理任务列表
 */
export async function getVideoTasks(
  params?: PaginationParams & { type?: VideoToolType; status?: string }
): Promise<PaginatedResponse<VideoProcessTask>> {
  const response = await client.get<ApiResponse<PaginatedResponse<VideoProcessTask>>>(
    `${BASE}/tasks`,
    { params }
  );
  return response.data.data;
}

/**
 * 取消视频处理任务
 */
export async function cancelVideoTask(id: string): Promise<void> {
  await client.post(`${BASE}/tasks/${id}/cancel`);
}

/**
 * 下载处理结果
 */
export function getVideoDownloadUrl(taskId: string): string {
  return `/api/v1${BASE}/tasks/${taskId}/download`;
}
