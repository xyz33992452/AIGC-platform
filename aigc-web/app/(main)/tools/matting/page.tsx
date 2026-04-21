'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import Slider from '@/components/ui/Slider';
import Switch from '@/components/ui/Switch';
import VideoUpload from '@/components/video/VideoUpload';
import VideoProcessPanel, { ParamGroup } from '@/components/video/VideoProcessPanel';
import VideoPlayer from '@/components/ui/VideoPlayer';
import Spinner from '@/components/ui/Spinner';
import { createVideoTask, getVideoTask, getVideoDownloadUrl } from '@/lib/api/video';
import type { MattingParams, VideoProcessTask } from '@/lib/types';

export default function MattingPage() {
  const [video, setVideo] = useState<File | null>(null);
  const [edgeFeathering, setEdgeFeathering] = useState(3);
  const [bgColor, setBgColor] = useState('#00FF00');
  const [useCustomBg, setUseCustomBg] = useState(false);
  const [task, setTask] = useState<VideoProcessTask | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleProcess = async () => {
    if (!video) return;

    setProcessing(true);
    try {
      const params: MattingParams = {
        edge_feathering: edgeFeathering,
        background_color: useCustomBg ? bgColor : undefined,
      };
      const newTask = await createVideoTask('matting', video, params);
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
      console.error('创建抠像任务失败:', error);
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">视频抠像</h1>
        <p className="text-text-secondary mt-1">智能去除视频背景，支持自定义背景替换</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-surface rounded-xl border border-border p-4 sm:p-6">
            <h2 className="text-base font-semibold text-text-primary mb-4">上传视频</h2>
            <VideoUpload value={video} onChange={setVideo} maxSize={500} />
          </div>

          <VideoProcessPanel title="抠像参数">
            <ParamGroup label="边缘羽化" description="调整抠像边缘的平滑程度">
              <Slider min={0} max={20} value={edgeFeathering} onChange={setEdgeFeathering} unit="px" />
            </ParamGroup>

            <ParamGroup label="自定义背景" description="替换抠像后的背景颜色">
              <Switch checked={useCustomBg} onChange={setUseCustomBg} label="启用自定义背景" />
              {useCustomBg && (
                <div className="flex items-center gap-3 mt-2">
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="w-10 h-10 rounded-lg border border-border cursor-pointer"
                  />
                  <span className="text-sm text-text-secondary">{bgColor}</span>
                </div>
              )}
            </ParamGroup>
          </VideoProcessPanel>

          <Button className="w-full sm:w-auto" size="lg" onClick={handleProcess} loading={processing} disabled={!video}>
            开始抠像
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
                  <p className="text-sm font-medium text-text-secondary mb-2">抠像结果</p>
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
              <p>1. 上传需要抠像的视频文件</p>
              <p>2. 调整边缘羽化参数以获得更好的效果</p>
              <p>3. 可选择自定义背景颜色</p>
              <p>4. 点击开始处理，等待AI完成抠像</p>
              <p className="text-text-muted">提示：纯色背景的视频抠像效果最佳</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
