'use client';

import { useCallback, useState, useRef } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';

interface FileUploadProps {
  accept?: string;
  maxSize?: number; // MB
  multiple?: boolean;
  value?: File[];
  onChange: (files: File[]) => void;
  label?: string;
  hint?: string;
  error?: string;
  className?: string;
  preview?: boolean;
}

export default function FileUpload({
  accept,
  maxSize = 100,
  multiple = false,
  value = [],
  onChange,
  label,
  hint,
  error,
  className,
  preview = true,
}: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [dragError, setDragError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File): string | null => {
    if (maxSize && file.size > maxSize * 1024 * 1024) {
      return `文件大小不能超过 ${maxSize}MB`;
    }
    if (accept) {
      const acceptedTypes = accept.split(',').map((t) => t.trim());
      const fileExt = '.' + file.name.split('.').pop()?.toLowerCase();
      const isAccepted = acceptedTypes.some((type) => {
        if (type.startsWith('.')) return fileExt === type.toLowerCase();
        if (type.endsWith('/*')) return file.type.startsWith(type.replace('/*', '/'));
        return file.type === type;
      });
      if (!isAccepted) return `不支持的文件类型: ${file.name}`;
    }
    return null;
  };

  const handleFiles = useCallback(
    (files: FileList | File[]) => {
      setDragError('');
      const fileArray = Array.from(files);
      const validFiles: File[] = [];
      const errors: string[] = [];

      fileArray.forEach((file) => {
        const err = validateFile(file);
        if (err) {
          errors.push(err);
        } else {
          validFiles.push(file);
        }
      });

      if (errors.length > 0) {
        setDragError(errors[0]);
      }

      if (multiple) {
        onChange([...value, ...validFiles]);
      } else {
        onChange(validFiles.slice(0, 1));
      }
    },
    [value, onChange, multiple, maxSize, accept]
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
    if (e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleClick = () => {
    inputRef.current?.click();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      handleFiles(e.target.files);
      e.target.value = '';
    }
  };

  const removeFile = (index: number) => {
    const newFiles = [...value];
    newFiles.splice(index, 1);
    onChange(newFiles);
  };

  const getPreviewUrl = (file: File) => {
    if (file.type.startsWith('image/')) return URL.createObjectURL(file);
    if (file.type.startsWith('video/')) return URL.createObjectURL(file);
    return null;
  };

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <label className="block text-sm font-medium text-text-primary mb-1.5">
          {label}
        </label>
      )}

      {/* 上传区域 */}
      <div
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors',
          isDragging
            ? 'border-primary bg-primary-50'
            : 'border-border hover:border-primary-300 hover:bg-gray-50',
          (error || dragError) && 'border-error'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleInputChange}
          className="hidden"
        />

        <svg
          className="w-10 h-10 mx-auto mb-3 text-text-muted"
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
          拖拽文件到此处，或 <span className="text-primary font-medium">点击上传</span>
        </p>
        {hint && (
          <p className="text-xs text-text-muted mt-1">{hint}</p>
        )}
      </div>

      {/* 错误信息 */}
      {(error || dragError) && (
        <p className="mt-1 text-sm text-error">{error || dragError}</p>
      )}

      {/* 文件预览 */}
      {preview && value.length > 0 && (
        <div className="mt-3 space-y-2">
          {value.map((file, index) => {
            const previewUrl = getPreviewUrl(file);
            return (
              <div
                key={`${file.name}-${index}`}
                className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg"
              >
                {previewUrl && file.type.startsWith('image/') && (
                  <Image fill src={previewUrl}
                    alt={file.name}
                    className="w-12 h-12 object-cover rounded"
                  />
                )}
                {previewUrl && file.type.startsWith('video/') && (
                  <video
                    src={previewUrl}
                    className="w-12 h-12 object-cover rounded"
                    muted
                  />
                )}
                {!previewUrl && (
                  <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
                    <svg className="w-6 h-6 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-text-primary truncate">{file.name}</p>
                  <p className="text-xs text-text-muted">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile(index);
                  }}
                  className="p-1 text-text-muted hover:text-error transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
