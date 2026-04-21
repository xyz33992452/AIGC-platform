import client from './client';
import type {
  ApiResponse,
  PaginatedResponse,
  PaginationParams,
  GenerationTask,
  CreateCharacterGenRequest,
  CreateMotionTransferRequest,
} from '@/lib/types';

/**
 * 上传参考图
 */
export async function uploadReferenceImage(file: File): Promise<{ url: string }> {
  const formData = new FormData();
  formData.append('file', file);

  const token = localStorage.getItem('access_token');
  const response = await fetch('/api/v1/generation/upload-ref', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`上传失败: ${response.status}`);
  }

  const result = await response.json();
  return result.data;
}

/**
 * 创建人物生成任务
 */
export async function createCharacterGen(data: {
  prompt: string;
  style: string;
  aspect_ratio: string;
  reference_images?: string[];
}): Promise<GenerationTask> {
  const response = await client.post<ApiResponse<GenerationTask>>(
    '/generation/character',
    data
  );
  return response.data.data;
}

/**
 * 上传动作视频
 */
export async function uploadMotionVideo(file: File): Promise<{ url: string }> {
  const formData = new FormData();
  formData.append('file', file);

  const token = localStorage.getItem('access_token');
  const response = await fetch('/api/v1/generation/upload-ref', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`上传失败: ${response.status}`);
  }

  const result = await response.json();
  return result.data;
}

/**
 * 创建动作迁移任务
 */
export async function createMotionTransfer(data: {
  character_id: string;
  character_image_url: string;
  motion_video_url: string;
  prompt?: string;
}): Promise<GenerationTask> {
  const response = await client.post<ApiResponse<GenerationTask>>(
    '/generation/motion',
    data
  );
  return response.data.data;
}

/**
 * 获取人物生成任务详情
 */
export async function getCharacterTask(id: string): Promise<GenerationTask> {
  const response = await client.get<ApiResponse<GenerationTask>>(`/generation/character/${id}`);
  return response.data.data;
}

/**
 * 获取动作迁移任务详情
 */
export async function getMotionTask(id: string): Promise<GenerationTask> {
  const response = await client.get<ApiResponse<GenerationTask>>(`/generation/motion/${id}`);
  return response.data.data;
}

/**
 * 获取任务详情 (通用，按类型分发)
 */
export async function getTask(id: string, type?: string): Promise<GenerationTask> {
  const endpoint = type === 'motion' ? `/generation/motion/${id}` : `/generation/character/${id}`;
  const response = await client.get<ApiResponse<GenerationTask>>(endpoint);
  return response.data.data;
}

/**
 * 获取任务列表
 */
export async function getTasks(
  params?: PaginationParams & { type?: string; status?: string }
): Promise<PaginatedResponse<GenerationTask>> {
  const response = await client.get<ApiResponse<PaginatedResponse<GenerationTask>>>(
    '/generation/tasks',
    { params }
  );
  return response.data.data;
}

/**
 * 获取活跃的动作迁移任务（包含 RunningHub 实时状态）
 */
export async function getActiveMotionTasks(): Promise<{
  active_count: number;
  active_tasks: GenerationTask[];
  queue_count: number;
  processing_count: number;
}> {
  const response = await client.get<ApiResponse<{
    active_count: number;
    active_tasks: GenerationTask[];
    queue_count: number;
    processing_count: number;
  }>>('/generation/motion/active');
  return response.data.data;
}

/**
 * 恢复任务轮询（系统重启后）
 */
export async function resumePolling(): Promise<{
  resumed_count: number;
  total_processing_tasks: number;
}> {
  const response = await client.post<ApiResponse<{
    resumed_count: number;
    total_processing_tasks: number;
  }>>('/generation/motion/resume-polling');
  return response.data.data;
}

/**
 * 手动同步任务状态
 */
export async function syncTaskStatus(taskId: string): Promise<{
  id: string;
  old_status: string;
  new_status: string;
  runninghub_status: string;
  runninghub_task_id: string;
  result_url: string | null;
  error_message: string | null;
}> {
  const response = await client.post<ApiResponse<{
    id: string;
    old_status: string;
    new_status: string;
    runninghub_status: string;
    runninghub_task_id: string;
    result_url: string | null;
    error_message: string | null;
  }>>(`/generation/motion/sync-status/${taskId}`);
  return response.data.data;
}

/**
 * 取消任务
 */
export async function cancelTask(id: string): Promise<void> {
  await client.post(`/generation/tasks/${id}/cancel`);
}

/**
 * 重试任务
 */
export async function retryTask(id: string): Promise<GenerationTask> {
  const response = await client.post<ApiResponse<GenerationTask>>(
    `/generation/tasks/${id}/retry`
  );
  return response.data.data;
}

/**
 * 下载生成结果
 */
export async function downloadResult(taskId: string): Promise<void> {
  const token = localStorage.getItem('access_token');
  const response = await fetch(`/api/v1/generation/download/${taskId}`, {
    method: 'GET',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    throw new Error(`下载失败: ${response.status}`);
  }

  // 获取文件名
  const contentDisposition = response.headers.get('content-disposition');
  let filename = 'generation_result.png';
  if (contentDisposition) {
    const filenameMatch = contentDisposition.match(/filename="(.+)"/);
    if (filenameMatch) {
      filename = filenameMatch[1];
    }
  }

  // 创建 Blob 并下载
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}
