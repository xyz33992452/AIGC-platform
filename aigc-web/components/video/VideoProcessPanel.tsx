'use client';

import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface VideoProcessPanelProps {
  children: ReactNode;
  title?: string;
  className?: string;
}

export default function VideoProcessPanel({ children, title, className }: VideoProcessPanelProps) {
  return (
    <div className={cn('bg-surface rounded-xl border border-border p-4 sm:p-6', className)}>
      {title && (
        <h3 className="text-base font-semibold text-text-primary mb-4">{title}</h3>
      )}
      <div className="space-y-5">
        {children}
      </div>
    </div>
  );
}

interface ParamGroupProps {
  label: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export function ParamGroup({ label, description, children, className }: ParamGroupProps) {
  return (
    <div className={cn('space-y-2', className)}>
      <div>
        <label className="text-sm font-medium text-text-primary">{label}</label>
        {description && (
          <p className="text-xs text-text-muted mt-0.5">{description}</p>
        )}
      </div>
      {children}
    </div>
  );
}
