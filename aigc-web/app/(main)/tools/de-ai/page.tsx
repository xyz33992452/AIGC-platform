'use client';

import { useState, useRef } from 'react';
import { createVideoTask, getVideoTask, getVideoDownloadUrl } from '@/lib/api/video';
import type { DeAiParams, VideoProcessTask } from '@/lib/types';

export default function DeAiPage() {
  const [video, setVideo] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [clearMetadata, setClearMetadata] = useState(true);
  const [noiseStrength, setNoiseStrength] = useState(5);
  const [colorShift, setColorShift] = useState(3);
  const [frameDisturbance, setFrameDisturbance] = useState(2);
  const [task, setTask] = useState<VideoProcessTask | null>(null);
  const [processing, setProcessing] = useState(false);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setVideo(file);
      setVideoPreview(URL.createObjectURL(file));
      setTask(null);
    }
  };

  const handleRemoveVideo = () => {
    setVideo(null);
    setVideoPreview(null);
    setTask(null);
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  const handlePreset = () => {
    setClearMetadata(true);
    setNoiseStrength(8);
    setColorShift(5);
    setFrameDisturbance(3);
  };

  const handleProcess = async () => {
    if (!video) return;
    setProcessing(true);
    try {
      const params: DeAiParams = {
        noise_strength: noiseStrength,
        brightness: 0,
        contrast: 0,
        saturation: 0,
        frame_rate: 24,
        clear_metadata: clearMetadata,
      };
      const newTask = await createVideoTask('de_ai', video, params);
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
      console.error('创建去AI味任务失败:', error);
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ background: '#000000' }}>
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-10">
          <p
            style={{
              fontSize: '11px',
              fontWeight: 500,
              letterSpacing: '0.12em',
              color: '#767d88',
              marginBottom: '8px',
            }}
          >
            DE-AI TOOL
          </p>
          <h1
            style={{
              fontSize: '36px',
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
              color: '#ffffff',
            }}
          >
            去 AI 味
          </h1>
        </div>

        {/* Main Layout: Left + Right */}
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left Panel: Video Upload */}
          <div className="w-full lg:w-[60%] space-y-6">
            {/* Video Upload Area */}
            <div>
              <p
                style={{
                  fontSize: '13px',
                  fontWeight: 500,
                  color: '#a7a7a7',
                  marginBottom: '12px',
                }}
              >
                上传视频
              </p>
              {videoPreview ? (
                <div
                  style={{
                    position: 'relative',
                    aspectRatio: '16 / 9',
                    background: '#1a1a1a',
                    border: '1px solid #27272a',
                    borderRadius: '8px',
                    overflow: 'hidden',
                  }}
                >
                  <video
                    src={videoPreview}
                    controls
                  />
                  <button
                    onClick={handleRemoveVideo}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => videoInputRef.current?.click()}
                  style={{
                    aspectRatio: '16 / 9',
                    border: '1px dashed #27272a',
                    borderRadius: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'border-color 0.15s ease',
                    background: '#030303',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#404040';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#27272a';
                  }}
                >
                  <svg
                    width="40"
                    height="40"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#7d848e"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ marginBottom: '12px' }}
                  >
                    <polygon points="23 7 16 12 23 17 23 7" />
                    <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                  </svg>
                  <p style={{ fontSize: '13px', color: '#7d848e' }}>
                    上传需要处理的视频
                  </p>
                  <p style={{ fontSize: '11px', color: '#7d848e', marginTop: '4px' }}>
                    支持 MP4, WebM (最大 500MB)
                  </p>
                </div>
              )}
              <input
                ref={videoInputRef}
                type="file"
                accept="video/*"
                onChange={handleVideoUpload}
                style={{ display: 'none' }}
              />
            </div>

            {/* Before/After Comparison */}
            {task && task.status === 'completed' && task.output_url && (
              <div>
                <p
                  style={{
                    fontSize: '13px',
                    fontWeight: 500,
                    color: '#a7a7a7',
                    marginBottom: '12px',
                  }}
                >
                  处理前后对比
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p
                      style={{
                        fontSize: '12px',
                        fontWeight: 500,
                        color: '#7d848e',
                        marginBottom: '8px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      Before
                    </p>
                    <div
                      style={{
                        background: '#1a1a1a',
                        border: '1px solid #27272a',
                        borderRadius: '8px',
                        overflow: 'hidden',
                      }}
                    >
                      <video
                        src={task.input_url}
                        controls
                      />
                    </div>
                  </div>
                  <div>
                    <p
                      style={{
                        fontSize: '12px',
                        fontWeight: 500,
                        color: '#7d848e',
                        marginBottom: '8px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      After
                    </p>
                    <div
                      style={{
                        background: '#1a1a1a',
                        border: '1px solid #27272a',
                        borderRadius: '8px',
                        overflow: 'hidden',
                      }}
                    >
                      <video
                        src={task.output_url}
                        controls
                      />
                    </div>
                  </div>
                </div>
                <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'flex-end' }}>
                  <a
                    href={getVideoDownloadUrl(task.id)}
                    download
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 16px',
                      background: '#ffffff',
                      color: '#000000',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textDecoration: 'none',
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                    下载结果
                  </a>
                </div>
              </div>
            )}

            {/* Processing Progress */}
            {task && (task.status === 'processing' || task.status === 'pending') && (
              <div
                style={{
                  background: '#1a1a1a',
                  border: '1px solid #27272a',
                  borderRadius: '8px',
                  padding: '20px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                  <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="#7d848e" strokeWidth="2" opacity="0.25" />
                    <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="#7d848e" opacity="0.75" />
                  </svg>
                  <span style={{ fontSize: '13px', fontWeight: 500, color: '#ffffff' }}>
                    {task.status === 'pending' ? '排队中...' : '正在处理...'}
                  </span>
                </div>
                <div
                >
                  <div
                    style={{
                      width: `${task.progress}%`,
                      height: '100%',
                      background: '#ffffff',
                      borderRadius: '2px',
                      transition: 'width 0.5s ease',
                    }}
                  />
                </div>
                <p style={{ fontSize: '11px', color: '#7d848e', marginTop: '6px' }}>
                  {task.progress}%
                </p>
              </div>
            )}

            {/* Error State */}
            {task && task.status === 'failed' && (
              <div
                style={{
                  background: 'rgba(239,68,68,0.1)',
                  border: '1px solid rgba(239,68,68,0.3)',
                  borderRadius: '8px',
                  padding: '16px 20px',
                }}
              >
                <p style={{ fontSize: '13px', fontWeight: 500, color: '#ef4444' }}>
                  处理失败
                </p>
                <p style={{ fontSize: '12px', color: '#7d848e', marginTop: '4px' }}>
                  {task.error_message || '请重试'}
                </p>
              </div>
            )}
          </div>

          {/* Right Panel: Parameter Controls */}
          <div className="w-full lg:w-[40%]">
            <div
              style={{
                background: '#1a1a1a',
                border: '1px solid #27272a',
                borderRadius: '8px',
                padding: '24px',
                position: 'sticky',
                top: '20px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '24px',
                }}
              >
                <p
                  style={{
                    fontSize: '15px',
                    fontWeight: 600,
                    color: '#ffffff',
                  }}
                >
                  参数调节
                </p>
                <button
                  onClick={handlePreset}
                  style={{
                    padding: '6px 12px',
                    background: 'transparent',
                    border: '1px solid #27272a',
                    borderRadius: '4px',
                    color: '#a7a7a7',
                    fontSize: '12px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'border-color 0.15s ease, color 0.15s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#404040';
                    e.currentTarget.style.color = '#ffffff';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#27272a';
                    e.currentTarget.style.color = '#a7a7a7';
                  }}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  一键推荐
                </button>
              </div>

              {/* Toggle: 移除元数据 */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '24px',
                  paddingBottom: '20px',
                  borderBottom: '1px solid #27272a',
                }}
              >
                <div>
                  <p style={{ fontSize: '13px', fontWeight: 500, color: '#ffffff', marginBottom: '2px' }}>
                    移除元数据
                  </p>
                  <p style={{ fontSize: '11px', color: '#7d848e' }}>
                    清除视频中的 AI 生成信息
                  </p>
                </div>
                <button
                  onClick={() => setClearMetadata(!clearMetadata)}
                >
                  <span
                  />
                </button>
              </div>

              {/* Slider: 添加噪点 */}
              <div style={{ marginBottom: '24px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                  }}
                >
                  <div>
                    <p style={{ fontSize: '13px', fontWeight: 500, color: '#ffffff', marginBottom: '2px' }}>
                      添加噪点
                    </p>
                    <p style={{ fontSize: '11px', color: '#7d848e' }}>
                      模拟真实拍摄的胶片噪点
                    </p>
                  </div>
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 500,
                      color: '#ffffff',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {noiseStrength}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={20}
                  step={1}
                  value={noiseStrength}
                  onChange={(e) => setNoiseStrength(Number(e.target.value))}
                />
              </div>

              {/* Slider: 色彩偏移 */}
              <div style={{ marginBottom: '24px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                  }}
                >
                  <div>
                    <p style={{ fontSize: '13px', fontWeight: 500, color: '#ffffff', marginBottom: '2px' }}>
                      色彩偏移
                    </p>
                    <p style={{ fontSize: '11px', color: '#7d848e' }}>
                      微调色彩通道偏移
                    </p>
                  </div>
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 500,
                      color: '#ffffff',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {colorShift}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={15}
                  step={1}
                  value={colorShift}
                  onChange={(e) => setColorShift(Number(e.target.value))}
                />
              </div>

              {/* Slider: 帧扰动 */}
              <div style={{ marginBottom: '28px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                  }}
                >
                  <div>
                    <p style={{ fontSize: '13px', fontWeight: 500, color: '#ffffff', marginBottom: '2px' }}>
                      帧扰动
                    </p>
                    <p style={{ fontSize: '11px', color: '#7d848e' }}>
                      轻微的帧间抖动增加真实感
                    </p>
                  </div>
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 500,
                      color: '#ffffff',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {frameDisturbance}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={frameDisturbance}
                  onChange={(e) => setFrameDisturbance(Number(e.target.value))}
                />
              </div>

              {/* Process Button */}
              <button
                onClick={handleProcess}
                disabled={!video || processing}
              >
                {processing ? (
                  <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.25" />
                    <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="currentColor" opacity="0.75" />
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                )}
                {processing ? '处理中...' : '开始处理'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
