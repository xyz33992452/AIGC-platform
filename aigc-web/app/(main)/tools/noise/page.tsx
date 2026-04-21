'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import Slider from '@/components/ui/Slider';
import VideoProcessPanel, { ParamGroup } from '@/components/video/VideoProcessPanel';
import VideoPlayer from '@/components/ui/VideoPlayer';
import Spinner from '@/components/ui/Spinner';
import { createVideoTask, getVideoTask, getVideoDownloadUrl } from '@/lib/api/video';
import type { NoiseParams, VideoProcessTask } from '@/lib/types';

export default function NoisePage() {
  const [noiseType, setNoiseType] = useState<NoiseParams['noise_type']>('white');
  const [volume, setVolume] = useState(50);
  const [duration, setDuration] = useState(60);
  const [fadeIn, setFadeIn] = useState(2);
  const [fadeOut, setFadeOut] = useState(2);
  const [task, setTask] = useState<VideoProcessTask | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleProcess = async () => {
    setProcessing(true);
    try {
      const params: NoiseParams = {
        noise_type: noiseType,
        volume,
        duration,
        fade_in: fadeIn,
        fade_out: fadeOut,
      };
      // 白噪音不需要上传视频，创建一个空文件作为占位
      const emptyFile = new File([''], 'noise.wav', { type: 'audio/wav' });
      const newTask = await createVideoTask('noise', emptyFile, params);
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
      console.error('创建白噪音任务失败:', error);
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">白噪音生成</h1>
        <p className="text-text-secondary mt-1">生成各种类型的白噪音音频，用于视频背景音或放松</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <VideoProcessPanel title="噪音参数">
            <ParamGroup label="噪音类型" description="选择不同颜色的噪音">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { value: 'white', label: '白噪音', desc: '均匀分布' },
                  { value: 'pink', label: '粉噪音', desc: '自然柔和' },
                  { value: 'brown', label: '棕噪音', desc: '低频深沉' },
                  { value: 'blue', label: '蓝噪音', desc: '高频清脆' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setNoiseType(option.value as NoiseParams['noise_type'])}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      noiseType === option.value
                        ? 'border-primary bg-primary-50'
                        : 'border-border hover:border-primary-300'
                    }`}
                  >
                    <p className={`text-sm font-medium ${noiseType === option.value ? 'text-primary' : 'text-text-primary'}`}>
                      {option.label}
                    </p>
                    <p className="text-xs text-text-muted mt-0.5">{option.desc}</p>
                  </button>
                ))}
              </div>
            </ParamGroup>

            <ParamGroup label="音量" description="调整输出音量">
              <Slider min={0} max={100} value={volume} onChange={setVolume} unit="%" />
            </ParamGroup>

            <ParamGroup label="持续时间" description="音频时长">
              <Slider min={10} max={600} value={duration} onChange={setDuration} unit="秒" step={10} />
            </ParamGroup>

            <ParamGroup label="淡入时长" description="音频开始时的渐入时间">
              <Slider min={0} max={10} value={fadeIn} onChange={setFadeIn} unit="秒" step={0.5} />
            </ParamGroup>

            <ParamGroup label="淡出时长" description="音频结束时的渐出时间">
              <Slider min={0} max={10} value={fadeOut} onChange={setFadeOut} unit="秒" step={0.5} />
            </ParamGroup>
          </VideoProcessPanel>

          <Button className="w-full sm:w-auto" size="lg" onClick={handleProcess} loading={processing}>
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
            </svg>
            生成白噪音
          </Button>

          {task && (task.status === 'processing' || task.status === 'pending') && (
            <div className="bg-surface rounded-xl border border-border p-4 sm:p-6">
              <div className="flex items-center gap-3 mb-3">
                <Spinner size="sm" />
                <span className="text-sm font-medium text-text-primary">
                  {task.status === 'pending' ? '排队中...' : '正在生成...'}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-primary h-2 rounded-full transition-all duration-500" style={{ width: `${task.progress}%` }} />
              </div>
            </div>
          )}

          {task && task.status === 'completed' && task.output_url && (
            <div className="bg-surface rounded-xl border border-border p-4 sm:p-6">
              <h2 className="text-base font-semibold text-text-primary mb-4">生成结果</h2>
              <div className="rounded-xl overflow-hidden border border-border">
                <video src={task.output_url} controls className="w-full" />
              </div>
              <div className="mt-4 flex justify-end">
                <Button variant="primary" size="sm">
                  <a href={getVideoDownloadUrl(task.id)} download className="flex items-center gap-1.5">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    下载音频
                  </a>
                </Button>
              </div>
            </div>
          )}

          {task && task.status === 'failed' && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
              <p className="text-sm font-medium text-error">生成失败</p>
              <p className="text-xs text-text-muted mt-1">{task.error_message || '请重试'}</p>
            </div>
          )}
        </div>

        <div className="lg:col-span-1">
          <div className="bg-surface rounded-xl border border-border p-4 sm:p-6 sticky top-20">
            <h2 className="text-base font-semibold text-text-primary mb-4">噪音类型说明</h2>
            <div className="space-y-4 text-sm">
              <div>
                <p className="font-medium text-text-primary">白噪音</p>
                <p className="text-text-muted mt-0.5">所有频率等能量分布，类似电视雪花声</p>
              </div>
              <div>
                <p className="font-medium text-text-primary">粉噪音</p>
                <p className="text-text-muted mt-0.5">低频更强，类似雨声或海浪声，更自然</p>
              </div>
              <div>
                <p className="font-medium text-text-primary">棕噪音</p>
                <p className="text-text-muted mt-0.5">更深沉的低频，类似远处的雷声</p>
              </div>
              <div>
                <p className="font-medium text-text-primary">蓝噪音</p>
                <p className="text-text-muted mt-0.5">高频更强，类似喷泉或风声</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
