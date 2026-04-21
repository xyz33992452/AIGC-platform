'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import Slider from '@/components/ui/Slider';
import VideoUpload from '@/components/video/VideoUpload';
import VideoProcessPanel, { ParamGroup } from '@/components/video/VideoProcessPanel';
import VideoPlayer from '@/components/ui/VideoPlayer';
import Spinner from '@/components/ui/Spinner';
import { createVideoTask, getVideoTask, getVideoDownloadUrl } from '@/lib/api/video';
import type { BlurParams, VideoProcessTask } from '@/lib/types';

export default function BlurPage() {
  const [video, setVideo] = useState<File | null>(null);
  const [blurType, setBlurType] = useState<BlurParams['blur_type']>('gaussian');
  const [blurStrength, setBlurStrength] = useState(10);
  const [blurArea, setBlurArea] = useState<BlurParams['blur_area']>('full');
  const [task, setTask] = useState<VideoProcessTask | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleProcess = async () => {
    if (!video) return;

    setProcessing(true);
    try {
      const params: BlurParams = {
        blur_type: blurType,
        blur_strength: blurStrength,
        blur_area: blurArea,
      };
      const newTask = await createVideoTask('blur', video, params);
      setTask(newTask);

      const poll = async () => {
        try {
          const updated = await getVideoTask(newTask.id);
          setTask(updated);
          if (updated.status === 'processing' || updated.status === 'pending') {
            setTimeout(poll, 3000);
          } else {
            setProcessing(false);
          }
        } catch {
          setProcessing(false);
        }
      };
      poll();
    } catch (error) {
      console.error('创建模糊任务失败:', error);
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">视频模糊</h1>
        <p className="text-text-secondary mt-1">为视频添加模糊效果，支持多种模糊类型和区域选择</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-surface rounded-xl border border-border p-4 sm:p-6">
            <h2 className="text-base font-semibold text-text-primary mb-4">上传视频</h2>
            <VideoUpload value={video} onChange={setVideo} maxSize={500} />
          </div>

          <VideoProcessPanel title="模糊参数">
            <ParamGroup label="模糊类型">
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'gaussian', label: '高斯模糊' },
                  { value: 'mosaic', label: '马赛克' },
                  { value: 'motion', label: '运动模糊' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setBlurType(option.value as BlurParams['blur_type'])}
                    className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                      blurType === option.value
                        ? 'border-primary bg-primary-50 text-primary font-medium'
                        : 'border-border text-text-secondary hover:border-primary-300'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </ParamGroup>

            <ParamGroup label="模糊强度" description="调整模糊效果的强度">
              <Slider min={1} max={50} value={blurStrength} onChange={setBlurStrength} />
            </ParamGroup>

            <ParamGroup label="模糊区域">
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'full', label: '全画面' },
                  { value: 'face', label: '人脸区域' },
                  { value: 'custom', label: '自定义区域' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setBlurArea(option.value as BlurParams['blur_area'])}
                    className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                      blurArea === option.value
                        ? 'border-primary bg-primary-50 text-primary font-medium'
                        : 'border-border text-text-secondary hover:border-primary-300'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </ParamGroup>
          </VideoProcessPanel>

          <Button className="w-full sm:w-auto" size="lg" onClick={handleProcess} loading={processing} disabled={!video}>
            开始处理
          </Button>

          {task && (task.status === 'processing' || task.status === 'pending') && (
            <div className="bg-surface rounded-xl border border-border p-4 sm:p-6">
              <div className="flex items-center gap-3 mb-3">
                <Spinner size="sm" />
                <span className="text-sm font-medium text-text-primary">
                  {task.status === 'pending' ? '排队中...' : '正在处理...'}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-primary h-2 rounded-full transition-all duration-500" style={{ width: `${task.progress}%` }} />
              </div>
            </div>
          )}

          {task && task.status === 'completed' && task.output_url && (
            <div className="bg-surface rounded-xl border border-border p-4 sm:p-6">
              <h2 className="text-base font-semibold text-text-primary mb-4">处理结果</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-text-secondary mb-2">原始视频</p>
                  <VideoPlayer src={task.input_url} />
                </div>
                <div>
                  <p className="text-sm font-medium text-text-secondary mb-2">模糊效果</p>
                  <VideoPlayer src={task.output_url} />
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <Button variant="primary" size="sm">
                  <a href={getVideoDownloadUrl(task.id)} download className="flex items-center gap-1.5">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    下载结果
                  </a>
                </Button>
              </div>
            </div>
          )}

          {task && task.status === 'failed' && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
              <p className="text-sm font-medium text-error">处理失败</p>
              <p className="text-xs text-text-muted mt-1">{task.error_message || '请重试'}</p>
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <div className="bg-surface rounded-xl border border-border p-4 sm:p-6 sticky top-20">
            <h2 className="text-base font-semibold text-text-primary mb-4">使用说明</h2>
            <div className="space-y-3 text-sm text-text-secondary">
              <p>1. 上传需要处理的视频文件</p>
              <p>2. 选择模糊类型和强度</p>
              <p>3. 选择需要模糊的区域</p>
              <p>4. 点击开始处理</p>
              <p className="text-text-muted">提示：人脸区域模糊使用AI自动检测，效果最佳</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
