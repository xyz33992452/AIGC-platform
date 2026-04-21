'use client';

import { useState, useRef, useCallback } from 'react';
import { cn, formatFileSize } from '@/lib/utils';

interface VideoUploadProps {
  accept?: string;
  maxSize?: number;
  value?: File | null;
  onChange: (file: File | null) => void;
  className?: string;
  onProgress?: (progress: number) => void;
}

export default function VideoUpload({
  accept = 'video/*',
  maxSize = 500,
  value,
  onChange,
  className,
  onProgress,
}: VideoUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File): string | null => {
    if (!file.type.startsWith('video/')) {
      return '请上传视频文件';
    }
    if (maxSize && file.size > maxSize * 1024 * 1024) {
      return `视频大小不能超过 ${maxSize}MB`;
    }
    return null;
  };

  const handleFile = useCallback(
    (file: File) => {
      setError('');
      const err = validateFile(file);
      if (err) {
        setError(err);
        return;
      }

      // 释放之前的预览URL
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }

      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      onChange(file);

      // 模拟上传进度
      if (onProgress) {
        let progress = 0;
        const timer = setInterval(() => {
          progress += Math.random() * 20;
          if (progress >= 100) {
            progress = 100;
            clearInterval(timer);
          }
          onProgress(Math.min(progress, 100));
        }, 200);
      }
    },
    [onChange, maxSize, previewUrl, onProgress]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleRemove = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    onChange(null);
    setError('');
  };

  return (
    <div className={cn('w-full', className)}>
      {!value && !previewUrl ? (
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors',
            isDragging
              ? 'border-primary bg-primary-50'
              : 'border-border hover:border-primary-300 hover:bg-gray-50',
            error && 'border-error'
          )}
        >
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={(e) => {
              if (e.target.files?.[0]) handleFile(e.target.files[0]);
              e.target.value = '';
            }}
            className="hidden"
          />
          <svg
            className="w-12 h-12 mx-auto mb-3 text-text-muted"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
          <p className="text-sm text-text-secondary">
            拖拽视频到此处，或 <span className="text-primary font-medium">点击上传</span>
          </p>
          <p className="text-xs text-text-muted mt-1">
            支持 MP4、WebM 格式，最大 {maxSize}MB
          </p>
        </div>
      ) : (
        <div className="relative rounded-xl overflow-hidden border border-border bg-gray-50">
          {previewUrl && (
            <video
              src={previewUrl}
              controls
              className="w-full max-h-64 object-contain bg-black"
            />
          )}
          <div className="flex items-center justify-between p-3">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              <div>
                <p className="text-sm font-medium text-text-primary">
                  {value?.name || '视频文件'}
                </p>
                {value && (
                  <p className="text-xs text-text-muted">{formatFileSize(value.size)}</p>
                )}
              </div>
            </div>
            <button
              onClick={handleRemove}
              className="p-2 text-text-muted hover:text-error hover:bg-red-50 rounded-lg transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="mt-1 text-sm text-error">{error}</p>
      )}
    </div>
  );
}
