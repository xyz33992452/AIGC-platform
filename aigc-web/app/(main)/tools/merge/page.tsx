'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import FileUpload from '@/components/ui/FileUpload';
import Select from '@/components/ui/Select';
import VideoProcessPanel, { ParamGroup } from '@/components/video/VideoProcessPanel';
import VideoPlayer from '@/components/ui/VideoPlayer';
import Spinner from '@/components/ui/Spinner';
import Empty from '@/components/ui/Empty';
import { createVideoTask, getVideoTask, getVideoDownloadUrl } from '@/lib/api/video';
import type { MergeParams, VideoProcessTask } from '@/lib/types';

export default function MergePage() {
  const [videos, setVideos] = useState<File[]>([]);
  const [transition, setTransition] = useState<MergeParams['transition']>('fade');
  const [outputFormat, setOutputFormat] = useState<MergeParams['output_format']>('mp4');
  const [task, setTask] = useState<VideoProcessTask | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleProcess = async () => {
    if (videos.length < 2) return;

    setProcessing(true);
    try {
      const params: MergeParams = {
        videos,
        transition,
        output_format: outputFormat,
      };
      // 使用第一个视频作为主文件
      const newTask = await createVideoTask('merge', videos[0], params);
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
      console.error('创建合并任务失败:', error);
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">视频合并</h1>
        <p className="text-text-secondary mt-1">将多个视频片段合并为一个完整的视频</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-surface rounded-xl border border-border p-4 sm:p-6">
            <h2 className="text-base font-semibold text-text-primary mb-4">上传视频</h2>
            <FileUpload
              accept="video/*"
              maxSize={500}
              multiple
              value={videos}
              onChange={setVideos}
              hint="支持上传多个视频文件，按上传顺序合并"
            />
            {videos.length > 0 && (
              <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-700">
                  已选择 {videos.length} 个视频文件，将按上传顺序合并
                </p>
              </div>
            )}
          </div>

          <VideoProcessPanel title="合并设置">
            <ParamGroup label="转场效果">
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'none', label: '无' },
                  { value: 'fade', label: '淡入淡出' },
                  { value: 'dissolve', label: '溶解' },
                  { value: 'wipe', label: '擦除' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setTransition(option.value as MergeParams['transition'])}
                    className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                      transition === option.value
                        ? 'border-primary bg-primary-50 text-primary font-medium'
                        : 'border-border text-text-secondary hover:border-primary-300'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </ParamGroup>

            <ParamGroup label="输出格式">
              <div className="flex gap-2">
                {[
                  { value: 'mp4', label: 'MP4' },
                  { value: 'webm', label: 'WebM' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setOutputFormat(option.value as MergeParams['output_format'])}
                    className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                      outputFormat === option.value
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

          <Button
            className="w-full sm:w-auto"
            size="lg"
            onClick={handleProcess}
            loading={processing}
            disabled={videos.length < 2}
          >
            开始合并
          </Button>

          {task && (task.status === 'processing' || task.status === 'pending') && (
            <div className="bg-surface rounded-xl border border-border p-4 sm:p-6">
              <div className="flex items-center gap-3 mb-3">
                <Spinner size="sm" />
                <span className="text-sm font-medium text-text-primary">
                  {task.status === 'pending' ? '排队中...' : '正在合并...'}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-primary h-2 rounded-full transition-all duration-500" style={{ width: `${task.progress}%` }} />
              </div>
            </div>
          )}

          {task && task.status === 'completed' && task.output_url && (
            <div className="bg-surface rounded-xl border border-border p-4 sm:p-6">
              <h2 className="text-base font-semibold text-text-primary mb-4">合并结果</h2>
              <VideoPlayer src={task.output_url} />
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
              <p className="text-sm font-medium text-error">合并失败</p>
              <p className="text-xs text-text-muted mt-1">{task.error_message || '请重试'}</p>
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <div className="bg-surface rounded-xl border border-border p-4 sm:p-6 sticky top-20">
            <h2 className="text-base font-semibold text-text-primary mb-4">使用说明</h2>
            <div className="space-y-3 text-sm text-text-secondary">
              <p>1. 上传需要合并的多个视频文件</p>
              <p>2. 选择转场效果和输出格式</p>
              <p>3. 视频将按上传顺序合并</p>
              <p>4. 点击开始合并，等待处理完成</p>
              <p className="text-text-muted">提示：建议使用相同分辨率和帧率的视频以获得最佳效果</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
