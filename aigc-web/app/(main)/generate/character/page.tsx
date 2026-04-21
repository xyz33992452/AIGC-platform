'use client';

import { useState, useEffect, useRef } from 'react';
import { useGenerationStore } from '@/lib/store/generationStore';
import * as generationApi from '@/lib/api/generation';
import type { CharacterStyle, AspectRatio, GenerationTask } from '@/lib/types';

const styleOptions: { value: CharacterStyle; label: string }[] = [
  { value: 'realistic', label: '写实' },
  { value: 'anime', label: '动漫' },
  { value: 'oil_painting', label: '3D' },
  { value: 'cyberpunk', label: '艺术' },
];

const aspectRatioOptions: { value: AspectRatio; label: string }[] = [
  { value: '1:1', label: '1:1' },
  { value: '16:9', label: '16:9' },
  { value: '9:16', label: '9:16' },
  { value: '4:3', label: '4:3' },
];

export default function CharacterGeneratePage() {
  const { currentTask, tasks, fetchTasks, isCreating, setIsCreating, setCurrentTask, addTask, pollTaskStatus } = useGenerationStore();
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState<CharacterStyle>('realistic');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [referenceImage, setReferenceImage] = useState<File | null>(null);
  const [referencePreview, setReferencePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchTasks({ type: 'character' });
  }, [fetchTasks]);

  const handleReferenceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setReferenceImage(file);
      const url = URL.createObjectURL(file);
      setReferencePreview(url);
    }
  };

  const handleRemoveReference = () => {
    setReferenceImage(null);
    setReferencePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsCreating(true);
    try {
      // 先上传参考图（如果有）
      let referenceImages: string[] | undefined;
      if (referenceImage) {
        const uploadResult = await generationApi.uploadReferenceImage(referenceImage);
        referenceImages = [uploadResult.url];
      }

      // 创建任务
      const task = await generationApi.createCharacterGen({
        prompt,
        style,
        aspect_ratio: aspectRatio,
        reference_images: referenceImages,
      });

      // 更新状态
      setCurrentTask(task);
      addTask(task);
      setIsCreating(false);

      // 开始轮询
      pollTaskStatus(task.id);
    } catch (error) {
      console.error('创建生成任务失败:', error);
      setIsCreating(false);
    }
  };

  const handleSelectTask = (task: GenerationTask) => {
    useGenerationStore.setState({ currentTask: task });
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
            TEXT TO IMAGE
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
            人物生成
          </h1>
        </div>

        {/* Main Layout: Left 60% + Right 40% */}
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left Panel */}
          <div className="w-full lg:w-[60%] space-y-6">
            {/* Prompt Textarea */}
            <div
              style={{
                background: '#1a1a1a',
                border: '1px solid #27272a',
                borderRadius: '8px',
                padding: '20px',
              }}
            >
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="描述你想要生成的人物形象，例如：一位穿着白色连衣裙的年轻女性，长发飘逸，站在樱花树下..."
                style={{
                  width: '100%',
                  minHeight: '120px',
                  padding: '12px',
                  background: '#030303',
                  border: '1px solid #27272a',
                  borderRadius: '6px',
                  color: '#ffffff',
                  fontSize: '14px',
                  lineHeight: 1.5,
                  outline: 'none',
                  resize: 'vertical',
                }}
              />
              <div className="flex items-center justify-between mt-2">
                <span style={{ fontSize: '12px', color: '#7d848e' }}>
                  {prompt.length} 字
                </span>
                <button
                  onClick={() => setPrompt('')}
                  style={{
                    fontSize: '12px',
                    color: '#7d848e',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '4px 8px',
                  }}
                >
                  清空
                </button>
              </div>
            </div>

            {/* Style Selector */}
            <div>
              <p
                style={{
                  fontSize: '13px',
                  fontWeight: 500,
                  color: '#a7a7a7',
                  marginBottom: '12px',
                }}
              >
                风格
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {styleOptions.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setStyle(option.value)}
                    style={{
                      background: '#1a1a1a',
                      border: style === option.value ? '1px solid #ffffff' : '1px solid #27272a',
                      borderRadius: '6px',
                      padding: '14px 12px',
                      color: style === option.value ? '#ffffff' : '#a7a7a7',
                      fontSize: '13px',
                      fontWeight: 500,
                      cursor: 'pointer',
                      transition: 'border-color 0.15s ease, color 0.15s ease',
                      textAlign: 'center',
                    }}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Aspect Ratio Selector */}
            <div>
              <p
                style={{
                  fontSize: '13px',
                  fontWeight: 500,
                  color: '#a7a7a7',
                  marginBottom: '12px',
                }}
              >
                宽高比
              </p>
              <div className="flex gap-3">
                {aspectRatioOptions.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setAspectRatio(option.value)}
                    style={{
                      background: '#1a1a1a',
                      border:
                        aspectRatio === option.value
                          ? '1px solid #ffffff'
                          : '1px solid #27272a',
                      borderRadius: '6px',
                      padding: '10px 20px',
                      color: aspectRatio === option.value ? '#ffffff' : '#a7a7a7',
                      fontSize: '13px',
                      fontWeight: 500,
                      cursor: 'pointer',
                      transition: 'border-color 0.15s ease, color 0.15s ease',
                    }}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Reference Image Upload */}
            <div>
              <p
                style={{
                  fontSize: '13px',
                  fontWeight: 500,
                  color: '#a7a7a7',
                  marginBottom: '12px',
                }}
              >
                参考图（可选）
              </p>
              {referencePreview ? (
                <div
                  style={{
                    position: 'relative',
                    width: '200px',
                    height: '200px',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    border: '1px solid #27272a',
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={referencePreview}
                    alt="参考图"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <button
                    onClick={handleRemoveReference}
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      width: '24px',
                      height: '24px',
                      background: '#1a1a1a',
                      border: '1px solid #27272a',
                      borderRadius: '4px',
                      color: '#a7a7a7',
                      cursor: 'pointer',
                      fontSize: '12px',
                    }}
                  >
                    x
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: '1px dashed #27272a',
                    borderRadius: '6px',
                    padding: '32px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'border-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#404040';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#27272a';
                  }}
                >
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#7d848e"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ margin: '0 auto 8px' }}
                  >
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <p style={{ fontSize: '13px', color: '#7d848e' }}>
                    点击上传参考图
                  </p>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleReferenceUpload}
                style={{ display: 'none' }}
              />
            </div>

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={!prompt.trim() || isCreating}
              style={{
                width: '100%',
                padding: '14px 24px',
                background: !prompt.trim() || isCreating ? '#333333' : '#ffffff',
                color: '#000000',
                border: 'none',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: !prompt.trim() || isCreating ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'background 0.15s ease',
              }}
            >
              {isCreating ? (
                <svg
                  className="animate-spin"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="3"
                    opacity="0.25"
                  />
                  <path
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    fill="currentColor"
                    opacity="0.75"
                  />
                </svg>
              ) : (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              )}
              {isCreating ? '生成中...' : '生成'}
            </button>
          </div>

          {/* Right Panel */}
          <div className="w-full lg:w-[40%] space-y-6">
            {/* Result Display Area */}
            <div
              style={{
                background: '#1a1a1a',
                border: '1px solid #27272a',
                borderRadius: '8px',
                minHeight: '320px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
              }}
            >
              {currentTask && currentTask.status === 'completed' && currentTask.result_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={currentTask.result_url}
                  alt="生成结果"
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                />
              ) : currentTask && currentTask.status === 'failed' ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '20px',
                  }}
                >
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="15" y1="9" x2="9" y2="15" />
                    <line x1="9" y1="9" x2="15" y2="15" />
                  </svg>
                  <span style={{ fontSize: '14px', color: '#ef4444', fontWeight: 500 }}>
                    生成失败
                  </span>
                  <span style={{ fontSize: '12px', color: '#7d848e', textAlign: 'center', maxWidth: '280px' }}>
                    {currentTask.error_message || '未知错误，请重试'}
                  </span>
                </div>
              ) : currentTask &&
                (currentTask.status === 'pending' || currentTask.status === 'processing') ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '12px',
                  }}
                >
                  <svg
                    className="animate-spin"
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="#7d848e"
                      strokeWidth="2"
                      opacity="0.25"
                    />
                    <path
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      fill="#7d848e"
                      opacity="0.75"
                    />
                  </svg>
                  <span style={{ fontSize: '13px', color: '#7d848e' }}>
                    {currentTask.status === 'pending' ? '排队中...' : `生成中 ${currentTask.progress}%`}
                  </span>
                </div>
              ) : (
                <span style={{ fontSize: '14px', color: '#7d848e' }}>
                  生成结果将在这里显示
                </span>
              )}
            </div>

            {/* Download Button */}
            {currentTask && currentTask.status === 'completed' && currentTask.result_url && (
              <button
                onClick={() => generationApi.downloadResult(currentTask.id)}
                style={{
                  width: '100%',
                  padding: '12px 24px',
                  background: '#1a1a1a',
                  color: '#ffffff',
                  border: '1px solid #27272a',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  transition: 'background 0.15s ease, border-color 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#27272a';
                  e.currentTarget.style.borderColor = '#404040';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#1a1a1a';
                  e.currentTarget.style.borderColor = '#27272a';
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                下载结果
              </button>
            )}

            {/* History List */}
            <div>
              <p
                style={{
                  fontSize: '13px',
                  fontWeight: 500,
                  color: '#a7a7a7',
                  marginBottom: '12px',
                }}
              >
                历史记录
              </p>
              <div className="space-y-2" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {tasks.length === 0 ? (
                  <p style={{ fontSize: '13px', color: '#7d848e', textAlign: 'center', padding: '24px 0' }}>
                    暂无生成记录
                  </p>
                ) : (
                  tasks.slice(0, 20).map((task) => (
                    <div
                      key={task.id}
                      onClick={() => handleSelectTask(task)}
                      style={{
                        background:
                          currentTask?.id === task.id ? '#1a1a1a' : 'transparent',
                        border:
                          currentTask?.id === task.id
                            ? '1px solid #27272a'
                            : '1px solid transparent',
                        borderRadius: '6px',
                        padding: '10px 12px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        transition: 'background 0.15s ease',
                      }}
                    >
                      <div
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '4px',
                          overflow: 'hidden',
                          background: '#030303',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {task.result_url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={task.result_url}
                            alt=""
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#7d848e"
                            strokeWidth="1.5"
                          >
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                            <circle cx="8.5" cy="8.5" r="1.5" />
                            <polyline points="21 15 16 10 5 21" />
                          </svg>
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p
                          style={{
                            fontSize: '13px',
                            color: '#ffffff',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {task.prompt?.slice(0, 40) || '无描述'}
                        </p>
                        <p style={{ fontSize: '11px', color: '#7d848e', marginTop: '2px' }}>
                          {task.style} / {task.aspect_ratio}
                        </p>
                      </div>
                      <span
                        style={{
                          fontSize: '11px',
                          color:
                            task.status === 'completed'
                              ? '#22c55e'
                              : task.status === 'failed'
                              ? '#ef4444'
                              : '#7d848e',
                          flexShrink: 0,
                        }}
                      >
                        {task.status === 'completed'
                          ? '完成'
                          : task.status === 'failed'
                          ? '失败'
                          : task.status === 'processing'
                          ? '处理中'
                          : '排队中'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
