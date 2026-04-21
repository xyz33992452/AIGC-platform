// ==================== 通用类型 ====================

export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface PaginationParams {
  page?: number;
  page_size?: number;
}

// ==================== 用户与认证 ====================

export interface User {
  id: string;
  email: string;
  nickname: string;
  avatar_url?: string;
  credits: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  nickname?: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

// ==================== 资产相关 ====================

export type AssetType = 'character' | 'costume' | 'scene' | 'prop';

export interface Asset {
  id: string;
  name: string;
  type: AssetType;
  description?: string;
  thumbnail_url: string;
  file_url?: string;
  tags: string[];
  metadata?: Record<string, unknown>;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface CreateAssetRequest {
  name: string;
  type: AssetType;
  description?: string;
  file?: File;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

export interface UpdateAssetRequest {
  name?: string;
  description?: string;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

// ==================== 生成任务 ====================

export type TaskStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type GenerationType = 'character' | 'motion_transfer';
export type CharacterStyle = 'realistic' | 'anime' | 'oil_painting' | 'cyberpunk';
export type AspectRatio = '1:1' | '3:4' | '4:3' | '16:9' | '9:16';

export interface GenerationTask {
  id: string;
  type: GenerationType;
  status: TaskStatus;
  prompt?: string;
  style?: CharacterStyle;
  aspect_ratio?: AspectRatio;
  reference_image_url?: string;
  source_video_url?: string;
  character_id?: string;
  result_url?: string;
  result_urls?: string[];
  error_message?: string;
  progress: number;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface CreateCharacterGenRequest {
  prompt: string;
  style: CharacterStyle;
  aspect_ratio: AspectRatio;
  reference_image?: File;
}

export interface CreateMotionTransferRequest {
  character_id: string;
  action_video: File;
  prompt?: string;
}

// ==================== 视频处理 ====================

export type VideoToolType = 'de_ai' | 'matting' | 'merge' | 'blur' | 'noise';

export interface VideoProcessTask {
  id: string;
  type: VideoToolType;
  status: TaskStatus;
  input_url: string;
  output_url?: string;
  params: Record<string, unknown>;
  progress: number;
  error_message?: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface DeAiParams {
  noise_strength: number;
  brightness: number;
  contrast: number;
  saturation: number;
  frame_rate: number;
  clear_metadata: boolean;
}

export interface MattingParams {
  background_color?: string;
  background_image?: File;
  edge_feathering: number;
}

export interface MergeParams {
  videos: File[];
  transition: 'none' | 'fade' | 'dissolve' | 'wipe';
  output_format: 'mp4' | 'webm';
}

export interface BlurParams {
  blur_type: 'gaussian' | 'mosaic' | 'motion';
  blur_strength: number;
  blur_area: 'full' | 'face' | 'custom';
}

export interface NoiseParams {
  noise_type: 'white' | 'pink' | 'brown' | 'blue';
  volume: number;
  duration: number;
  fade_in: number;
  fade_out: number;
}

// ==================== 作品展示 ====================

export interface Work {
  id: string;
  title: string;
  description?: string;
  cover_url: string;
  video_url?: string;
  images?: string[];
  author: {
    id: string;
    nickname: string;
    avatar_url?: string;
  };
  tags: string[];
  likes_count: number;
  favorites_count: number;
  views_count: number;
  is_liked: boolean;
  is_favorited: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateWorkRequest {
  title: string;
  description?: string;
  cover_url: string;
  video_url?: string;
  images?: string[];
  tags?: string[];
}

// ==================== API配置 ====================

export type FunctionType = 'character_gen' | 'motion_transfer' | 'image_to_video';
export type AuthType = 'bearer' | 'api_key';

export interface ApiConfig {
  id: string;
  name: string;
  provider: string;
  function_type: FunctionType;
  api_url: string;
  auth_type: AuthType;
  auth_config?: Record<string, unknown>;
  request_template?: Record<string, unknown>;
  priority: number;
  is_active: boolean;
  is_default: boolean;
  success_count: number;
  fail_count: number;
  avg_response_ms: number;
  health_status: 'healthy' | 'unhealthy' | 'unknown';
  last_health_check?: string;
  user_id?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateApiConfigRequest {
  name: string;
  provider: string;
  function_type: FunctionType;
  api_url: string;
  auth_type?: AuthType;
  auth_config?: Record<string, unknown>;
  request_template?: Record<string, unknown>;
  priority?: number;
  is_active?: boolean;
}

export interface ApiConfigTemplate {
  name: string;
  provider: string;
  function_type: FunctionType;
  api_url: string;
  auth_type: AuthType;
  request_template: Record<string, unknown>;
  is_default: boolean;
}

// ==================== 平台配置 ====================

export interface PlatformConfig {
  id: string;
  provider: string;
  api_key: string;
  base_url: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ==================== 通知 ====================

export interface Notification {
  id: string;
  type: 'task_completed' | 'task_failed' | 'credits_low' | 'system';
  title: string;
  content: string;
  is_read: boolean;
  created_at: string;
}
