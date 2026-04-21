'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useGenerationStore } from '@/lib/store/generationStore';
import { getAssets } from '@/lib/api/assets';
import * as generationApi from '@/lib/api/generation';
import type { Asset, GenerationTask } from '@/lib/types';

export default function MotionTransferPage() {
  const { currentTask, tasks, fetchTasks, isCreating } = useGenerationStore();
  const [characterImage, setCharacterImage] = useState<File | null>(null);
  const [characterPreview, setCharacterPreview] = useState<string | null>(null);
  const [actionVideo, setActionVideo] = useState<File | null>(null);
  const [actionVideoPreview, setActionVideoPreview] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [selectedCharacter, setSelectedCharacter] = useState<Asset | null>(null);
  const [showCharacterPicker, setShowCharacterPicker] = useState(false);
  const [characters, setCharacters] = useState<Asset[]>([]);
  const [loadingCharacters, setLoadingCharacters] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);

  const characterInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchTasks({ type: 'motion_transfer' });
  }, [fetchTasks]);

  const fetchCharacters = useCallback(async () => {
    setLoadingCharacters(true);
    try {
      const response = await getAssets('character', { page_size: 20 });
      setCharacters(response.items || []);
    } catch (error) {
      console.error('获取人物列表失败:', error);
      setCharacters([]);
    } finally {
      setLoadingCharacters(false);
    }
  }, []);

  const handleCharacterUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCharacterImage(file);
      setSelectedCharacter(null);
      const url = URL.createObjectURL(file);
      setCharacterPreview(url);
    }
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setActionVideo(file);
      const url = URL.createObjectURL(file);
      setActionVideoPreview(url);
    }
  };

  const handleSelectCharacter = (asset: Asset) => {
    setSelectedCharacter(asset);
    setCharacterImage(null);
    setCharacterPreview(asset.thumbnail_url || asset.file_url || null);
    setShowCharacterPicker(false);
  };

  const handleRemoveCharacter = () => {
    setCharacterImage(null);
    setCharacterPreview(null);
    setSelectedCharacter(null);
    if (characterInputRef.current) characterInputRef.current.value = '';
  };

  const handleRemoveVideo = () => {
    setActionVideo(null);
    setActionVideoPreview(null);
    if (videoInputRef.current) videoInputRef.current.value = '';
  };

  const handleGenerate = async () => {
    if (!selectedCharacter) {
      alert('请从资产库选择人物');
      return;
    }
    // 检查人物是否有图片
    const characterImageUrl = selectedCharacter.file_url || selectedCharacter.thumbnail_url;
    if (!characterImageUrl) {
      alert('所选人物没有图片，请选择有图片的人物或先为人物添加图片');
      return;
    }
    if (!actionVideo) {
      alert('请上传动作视频');
      return;
    }

    try {
      // 1. 上传动作视频到本地存储获取 URL
      setUploadingVideo(true);
      const uploadResult = await generationApi.uploadMotionVideo(actionVideo);
      const motionVideoUrl = uploadResult.url;
      setUploadingVideo(false);

      // 2. 创建任务（characterImageUrl 已在前面获取）
      const task = await generationApi.createMotionTransfer({
        character_id: selectedCharacter.id,
        character_image_url: characterImageUrl,
        motion_video_url: motionVideoUrl,
        prompt: prompt || undefined,
      });

      // 4. 开始轮询
      useGenerationStore.setState({ currentTask: task });
      useGenerationStore.getState().pollTaskStatus(task.id);
    } catch (error) {
      console.error('创建动作迁移任务失败:', error);
      setUploadingVideo(false);
      alert('创建任务失败，请重试');
    }
  };

  const handleSelectTask = async (task: GenerationTask) => {
    // 先设置当前任务（使用列表中的数据）
    useGenerationStore.setState({ currentTask: task });

    // 如果任务不是已完成或失败，从后端获取最新状态
    if (task.status !== 'completed' && task.status !== 'failed') {
      try {
        const latestTask = await generationApi.getMotionTask(task.id);
        useGenerationStore.setState({ currentTask: latestTask });

        // 更新任务列表
        useGenerationStore.setState((state) => ({
          tasks: state.tasks.map((t) => (t.id === task.id ? latestTask : t)),
        }));

        // 如果还在处理中，启动轮询
        if (latestTask.status === 'processing' || latestTask.status === 'pending' || latestTask.status === 'queued') {
          useGenerationStore.getState().pollTaskStatus(latestTask.id);
        }
      } catch (error) {
        console.error('获取任务状态失败:', error);
      }
    }
  };

  const handleOpenCharacterPicker = () => {
    fetchCharacters();
    setShowCharacterPicker(true);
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
            MOTION TRANSFER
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
            动作迁移
          </h1>
        </div>

        {/* Two Upload Areas Side by Side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* Left: Character Photo Upload */}
          <div>
            <p
              style={{
                fontSize: '13px',
                fontWeight: 500,
                color: '#a7a7a7',
                marginBottom: '12px',
              }}
            >
              人物照片
            </p>
            {characterPreview ? (
              <div
                style={{
                  position: 'relative',
                  aspectRatio: '1 / 1',
                  background: '#1a1a1a',
                  border: '1px solid #27272a',
                  borderRadius: '8px',
                  overflow: 'hidden',
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={characterPreview}
                  alt="人物照片"
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: '8px',
                    right: '8px',
                    display: 'flex',
                    gap: '6px',
                  }}
                >
                  <button
                    onClick={handleOpenCharacterPicker}
                    style={{
                      width: '28px',
                      height: '28px',
                      background: '#1a1a1a',
                      border: '1px solid #27272a',
                      borderRadius: '4px',
                      color: '#a7a7a7',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </button>
                  <button
                    onClick={handleRemoveCharacter}
                    style={{
                      width: '28px',
                      height: '28px',
                      background: '#1a1a1a',
                      border: '1px solid #27272a',
                      borderRadius: '4px',
                      color: '#a7a7a7',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                {selectedCharacter && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '8px',
                      left: '8px',
                      fontSize: '11px',
                      color: '#a7a7a7',
                      background: 'rgba(0,0,0,0.6)',
                      padding: '4px 8px',
                      borderRadius: '4px',
                    }}
                  >
                    {selectedCharacter.name}
                  </div>
                )}
              </div>
            ) : (
              <div
                onClick={handleOpenCharacterPicker}
                style={{
                  aspectRatio: '1 / 1',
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
                  <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <p style={{ fontSize: '13px', color: '#7d848e' }}>
                  从资产库选择人物
                </p>
                <p style={{ fontSize: '11px', color: '#7d848e', marginTop: '4px' }}>
                  点击打开人物选择器
                </p>
              </div>
            )}
            <input
              ref={characterInputRef}
              type="file"
              accept="image/*"
              onChange={handleCharacterUpload}
              style={{ display: 'none' }}
            />
          </div>

          {/* Right: Action Video Upload */}
          <div>
            <p
              style={{
                fontSize: '13px',
                fontWeight: 500,
                color: '#a7a7a7',
                marginBottom: '12px',
              }}
            >
              动作视频
            </p>
            {actionVideoPreview ? (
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
                  src={actionVideoPreview}
                  muted
                  controls
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: '8px',
                    right: '8px',
                    display: 'flex',
                    gap: '6px',
                  }}
                >
                  <button
                    onClick={handleRemoveVideo}
                    style={{
                      width: '28px',
                      height: '28px',
                      background: '#1a1a1a',
                      border: '1px solid #27272a',
                      borderRadius: '4px',
                      color: '#a7a7a7',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                <div
                  style={{
                    position: 'absolute',
                    bottom: '8px',
                    left: '8px',
                    fontSize: '11px',
                    color: '#a7a7a7',
                    background: 'rgba(0,0,0,0.6)',
                    padding: '2px 8px',
                    borderRadius: '4px',
                  }}
                >
                  {actionVideo?.name}
                </div>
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
                  上传动作视频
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
        </div>

        {/* Optional Prompt */}
        <div className="mb-6">
          <div
            style={{
              background: '#1a1a1a',
              border: '1px solid #27272a',
              borderRadius: '8px',
              padding: '16px 20px',
            }}
          >
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="可选：添加提示词来引导生成效果..."
              style={{
                width: '100%',
                minHeight: '80px',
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
          </div>
        </div>

        {/* Generate Button */}
        <button
          onClick={handleGenerate}
          disabled={!selectedCharacter || !actionVideo || isCreating || uploadingVideo}
          style={{
            width: '100%',
            padding: '14px 24px',
            background: !selectedCharacter || !actionVideo || isCreating || uploadingVideo ? '#333333' : '#ffffff',
            color: '#000000',
            border: 'none',
            borderRadius: '6px',
            fontSize: '14px',
            fontWeight: 600,
            cursor: !selectedCharacter || !actionVideo || isCreating || uploadingVideo ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            transition: 'background 0.15s ease',
          }}
        >
          {uploadingVideo ? (
            <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.25" />
              <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="currentColor" opacity="0.75" />
            </svg>
          ) : isCreating ? (
            <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.25" />
              <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="currentColor" opacity="0.75" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          )}
          {uploadingVideo ? '上传视频中...' : isCreating ? '迁移中...' : '开始迁移'}
        </button>

        {/* Result Area */}
        <div className="mt-6">
          <p
            style={{
              fontSize: '13px',
              fontWeight: 500,
              color: '#a7a7a7',
              marginBottom: '12px',
            }}
          >
            生成结果
          </p>
          <div
            style={{
              background: '#1a1a1a',
              border: '1px solid #27272a',
              borderRadius: '8px',
              minHeight: '280px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            {currentTask && currentTask.status === 'completed' && currentTask.result_url ? (
              <video
                src={currentTask.result_url}
                controls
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
                <svg className="animate-spin" width="32" height="32" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="#7d848e" strokeWidth="2" opacity="0.25" />
                  <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="#7d848e" opacity="0.75" />
                </svg>
                <span style={{ fontSize: '13px', color: '#7d848e' }}>
                  {currentTask.status === 'pending' ? '排队中...' : `处理中 ${currentTask.progress || 0}%`}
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
                marginTop: '12px',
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
        </div>

        {/* History */}
        {tasks.length > 0 && (
          <div className="mt-6">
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
            <div className="space-y-2" style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {tasks.slice(0, 10).map((task) => (
                <div
                  key={task.id}
                  onClick={() => handleSelectTask(task)}
                  style={{
                    background: currentTask?.id === task.id ? '#1a1a1a' : 'transparent',
                    border: currentTask?.id === task.id ? '1px solid #27272a' : '1px solid transparent',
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
                      background: '#030303',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                    }}
                  >
                    {task.result_url ? (
                      <video src={task.result_url} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#7d848e" strokeWidth="1.5">
                        <polygon points="23 7 16 12 23 17 23 7" />
                        <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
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
                      {task.prompt || '动作迁移'}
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
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Character Picker Modal */}
      {showCharacterPicker && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(0,0,0,0.8)',
              backdropFilter: 'blur(4px)',
            }}
            onClick={() => setShowCharacterPicker(false)}
          />
          <div
            style={{
              position: 'relative',
              background: '#1a1a1a',
              border: '1px solid #27272a',
              borderRadius: '12px',
              padding: '24px',
              maxWidth: '600px',
              width: '100%',
              maxHeight: '80vh',
              overflowY: 'auto',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '20px',
              }}
            >
              <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#ffffff' }}>
                选择人物
              </h2>
              <button
                onClick={() => setShowCharacterPicker(false)}
                style={{
                  width: '32px',
                  height: '32px',
                  background: '#030303',
                  border: '1px solid #27272a',
                  borderRadius: '6px',
                  color: '#a7a7a7',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {loadingCharacters ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '40px 0',
                }}
              >
                <svg className="animate-spin" width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="#7d848e" strokeWidth="2" opacity="0.25" />
                  <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="#7d848e" opacity="0.75" />
                </svg>
              </div>
            ) : characters.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '40px 0',
                }}
              >
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#7d848e"
                  strokeWidth="1.5"
                  style={{ marginBottom: '16px' }}
                >
                  <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <p style={{ fontSize: '14px', color: '#7d848e', marginBottom: '8px' }}>
                  暂无人物
                </p>
                <p style={{ fontSize: '12px', color: '#7d848e' }}>
                  请先在人物管理中创建人物
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {characters.map((char) => (
                  <div
                    key={char.id}
                    onClick={() => handleSelectCharacter(char)}
                    style={{
                      background: selectedCharacter?.id === char.id ? '#27272a' : '#030303',
                      border:
                        selectedCharacter?.id === char.id
                          ? '1px solid #ffffff'
                          : '1px solid #27272a',
                      borderRadius: '8px',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      transition: 'border-color 0.15s ease, background 0.15s ease',
                    }}
                  >
                    <div
                      style={{
                        aspectRatio: '1 / 1',
                        background: '#030303',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {char.thumbnail_url || char.file_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={char.thumbnail_url || char.file_url}
                          alt={char.name}
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#7d848e" strokeWidth="1.5">
                          <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      )}
                    </div>
                    <div style={{ padding: '8px 12px' }}>
                      <p
                        style={{
                          fontSize: '13px',
                          color: '#ffffff',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {char.name}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}