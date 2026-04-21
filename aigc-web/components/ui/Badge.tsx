import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface BadgeProps {
  children: ReactNode;
  variant?: 'default' | 'active' | 'success' | 'warning' | 'error' | 'info';
  size?: 'sm' | 'md';
  className?: string;
  onClick?: () => void;
  removable?: boolean;
  onRemove?: () => void;
}

export default function Badge({
  children,
  variant = 'default',
  size = 'sm',
  className,
  onClick,
  removable,
  onRemove,
}: BadgeProps) {
  const variants = {
    default: 'bg-white/[0.06] text-runway-muted',
    active: 'bg-white/[0.10] text-runway-white',
    success: 'bg-green-500/[0.10] text-green-400',
    warning: 'bg-yellow-500/[0.10] text-yellow-400',
    error: 'bg-red-500/[0.10] text-red-400',
    info: 'bg-blue-500/[0.10] text-blue-400',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-[11px]',
    md: 'px-2.5 py-1 text-[12px]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[4px] font-medium uppercase tracking-wide',
        variants[variant],
        sizes[size],
        onClick && 'cursor-pointer hover:opacity-80',
        className
      )}
      onClick={onClick}
    >
      {children}
      {removable && onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="ml-0.5 inline-flex items-center justify-center w-3.5 h-3.5 rounded-[4px] hover:bg-white/10 transition-colors duration-150"
        >
          <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </span>
  );
}
