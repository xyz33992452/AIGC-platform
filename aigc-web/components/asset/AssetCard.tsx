'use client';

import { useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import Badge from '@/components/ui/Badge';
import type { Asset } from '@/lib/types';

interface AssetCardProps {
  asset: Asset;
  onEdit?: (asset: Asset) => void;
  onDelete?: (asset: Asset) => void;
  onSelect?: (asset: Asset) => void;
  selected?: boolean;
  showActions?: boolean;
}

export default function AssetCard({
  asset,
  onEdit,
  onDelete,
  onSelect,
  selected = false,
  showActions = true,
}: AssetCardProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <div
      className={cn(
        'group relative bg-surface rounded-xl border border-border overflow-hidden transition-all duration-200',
        'hover:shadow-md hover:border-primary-200',
        selected && 'ring-2 ring-primary border-primary',
        onSelect && 'cursor-pointer'
      )}
      onClick={() => onSelect?.(asset)}
    >
      {/* 缩略图 */}
      <div className="relative aspect-square bg-gray-100">
        {!imageError && asset.thumbnail_url ? (
          <Image fill src={asset.thumbnail_url}
            alt={asset.name}
            className="w-full h-full object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg className="w-12 h-12 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}

        {/* 选中标记 */}
        {selected && (
          <div className="absolute top-2 right-2 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        )}

        {/* 操作按钮 */}
        {showActions && (
          <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {onEdit && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(asset);
                }}
                className="p-1.5 bg-white/90 rounded-lg shadow-sm hover:bg-white transition-colors"
                title="编辑"
              >
                <svg className="w-4 h-4 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
            )}
            {onDelete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(asset);
                }}
                className="p-1.5 bg-white/90 rounded-lg shadow-sm hover:bg-red-50 transition-colors"
                title="删除"
              >
                <svg className="w-4 h-4 text-error" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 信息 */}
      <div className="p-3">
        <h3 className="text-sm font-medium text-text-primary truncate">{asset.name}</h3>
        {asset.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {asset.tags.slice(0, 3).map((tag) => (
              <Badge key={tag} size="sm" variant="default">
                {tag}
              </Badge>
            ))}
            {asset.tags.length > 3 && (
              <Badge size="sm" variant="default">+{asset.tags.length - 3}</Badge>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
