'use client';

import { cn } from '@/lib/utils';
import Image from 'next/image';
import type { GenerationTask } from '@/lib/types';
import Spinner from '@/components/ui/Spinner';
import Empty from '@/components/ui/Empty';

interface GenerationResultProps {
  task: GenerationTask | null;
  className?: string;
}

export default function GenerationResult({ task, className }: GenerationResultProps) {
  if (!task) {
    return (
      <Empty
        title="等待生成"
        description="提交生成任务后，结果将在此处展示"
        className={className}
      />
    );
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* 状态指示 */}
      <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
        {task.status === 'processing' && (
          <>
            <Spinner size="sm" />
            <div>
              <p className="text-sm font-medium text-text-primary">正在生成中...</p>
              <p className="text-xs text-text-muted">预计需要1-3分钟</p>
            </div>
          </>
        )}
        {task.status === 'pending' && (
          <>
            <Spinner size="sm" />
            <div>
              <p className="text-sm font-medium text-text-primary">排队中...</p>
              <p className="text-xs text-text-muted">请耐心等待</p>
            </div>
          </>
        )}
        {task.status === 'completed' && (
          <>
            <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
              <svg className="w-5 h-5 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-success">生成完成</p>
            </div>
          </>
        )}
        {task.status === 'failed' && (
          <>
            <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
              <svg className="w-5 h-5 text-error" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-error">生成失败</p>
              <p className="text-xs text-text-muted">{task.error_message || '请重试'}</p>
            </div>
          </>
        )}
      </div>

      {/* 进度条 */}
      {(task.status === 'processing' || task.status === 'pending') && (
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-primary h-2 rounded-full transition-all duration-500"
            style={{ width: `${task.progress}%` }}
          />
        </div>
      )}

      {/* 结果展示 */}
      {task.status === 'completed' && (
        <div className="space-y-3">
          {/* 单张结果 */}
          {task.result_url && (
            <div className="rounded-xl overflow-hidden border border-border">
              {task.type === 'character' ? (
                <Image fill src={task.result_url}
                  alt="生成结果"
                  className="w-full h-auto"
                />
              ) : (
                <video
                  src={task.result_url}
                  controls
                  className="w-full"
                />
              )}
            </div>
          )}

          {/* 多张结果 */}
          {task.result_urls && task.result_urls.length > 0 && (
            <div className="grid grid-cols-2 gap-3">
              {task.result_urls.map((url, index) => (
                <div key={index} className="rounded-xl overflow-hidden border border-border">
                  {task.type === 'character' ? (
                    <Image fill src={url}
                      alt={`生成结果 ${index + 1}`}
                      className="w-full h-auto"
                    />
                  ) : (
                    <video
                      src={url}
                      controls
                      className="w-full"
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
