'use client';

import { cn, formatDate } from '@/lib/utils';
import Image from 'next/image';
import Badge from '@/components/ui/Badge';
import Empty from '@/components/ui/Empty';
import type { GenerationTask } from '@/lib/types';

interface TaskHistoryProps {
  tasks: GenerationTask[];
  onSelect?: (task: GenerationTask) => void;
  activeId?: string;
  className?: string;
}

const statusConfig: Record<string, { label: string; variant: 'default' | 'success' | 'warning' | 'error' | 'info' }> = {
  pending: { label: '排队中', variant: 'warning' },
  processing: { label: '生成中', variant: 'info' },
  completed: { label: '已完成', variant: 'success' },
  failed: { label: '失败', variant: 'error' },
};

const typeLabels: Record<string, string> = {
  character: '人物生成',
  motion_transfer: '动作迁移',
};

export default function TaskHistory({ tasks, onSelect, activeId, className }: TaskHistoryProps) {
  if (tasks.length === 0) {
    return <Empty title="暂无历史记录" description="提交生成任务后，历史记录将在此处展示" className={className} />;
  }

  return (
    <div className={cn('space-y-2', className)}>
      {tasks.map((task) => {
        const status = statusConfig[task.status] || statusConfig.pending;
        return (
          <button
            key={task.id}
            onClick={() => onSelect?.(task)}
            className={cn(
              'w-full flex items-center gap-3 p-3 rounded-xl border transition-colors text-left',
              activeId === task.id
                ? 'border-primary bg-primary-50'
                : 'border-border hover:border-primary-200 hover:bg-gray-50'
            )}
          >
            {/* 缩略图 */}
            <div className="w-12 h-12 rounded-lg bg-gray-100 flex-shrink-0 overflow-hidden">
              {task.result_url ? (
                <Image fill src={task.result_url}
                  alt=""
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              )}
            </div>

            {/* 信息 */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-text-primary truncate">
                  {typeLabels[task.type] || task.type}
                </span>
                <Badge size="sm" variant={status.variant}>
                  {status.label}
                </Badge>
              </div>
              <p className="text-xs text-text-muted mt-0.5 truncate">
                {task.prompt || '无描述'}
              </p>
              <p className="text-xs text-text-muted mt-0.5">
                {formatDate(task.created_at)}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
