'use client';

import { ReactNode, useState } from 'react';
import { cn } from '@/lib/utils';

interface TabItem {
  key: string;
  label: string;
  icon?: ReactNode;
  content: ReactNode;
}

interface TabsProps {
  items: TabItem[];
  defaultActiveKey?: string;
  onChange?: (key: string) => void;
  className?: string;
  variant?: 'line' | 'card';
}

export default function Tabs({
  items,
  defaultActiveKey,
  onChange,
  className,
  variant = 'line',
}: TabsProps) {
  const [activeKey, setActiveKey] = useState(defaultActiveKey || items[0]?.key || '');

  const handleTabChange = (key: string) => {
    setActiveKey(key);
    onChange?.(key);
  };

  const activeItem = items.find((item) => item.key === activeKey);

  return (
    <div className={cn('w-full', className)}>
      {/* Tab 头部 */}
      <div
        className={cn(
          variant === 'line' && 'flex border-b border-border',
          variant === 'card' && 'flex gap-1 bg-gray-100 p-1 rounded-lg'
        )}
      >
        {items.map((item) => (
          <button
            key={item.key}
            onClick={() => handleTabChange(item.key)}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition-colors',
              variant === 'line' && (
                activeKey === item.key
                  ? 'border-b-2 -mb-px border-primary text-primary'
                  : 'border-b-2 -mb-px border-transparent text-text-secondary hover:text-text-primary'
              ),
              variant === 'card' && (
                activeKey === item.key
                  ? 'rounded-md flex-1 justify-center bg-white text-primary shadow-sm'
                  : 'rounded-md flex-1 justify-center text-text-secondary hover:text-text-primary'
              )
            )}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab 内容 */}
      <div className="mt-4">{activeItem?.content}</div>
    </div>
  );
}
