'use client';

import AssetCard from './AssetCard';
import Empty from '@/components/ui/Empty';
import type { Asset } from '@/lib/types';

interface AssetGridProps {
  assets: Asset[];
  loading?: boolean;
  onEdit?: (asset: Asset) => void;
  onDelete?: (asset: Asset) => void;
  onSelect?: (asset: Asset) => void;
  selectedIds?: string[];
  showActions?: boolean;
  emptyText?: string;
}

export default function AssetGrid({
  assets,
  loading,
  onEdit,
  onDelete,
  onSelect,
  selectedIds = [],
  showActions = true,
  emptyText = '暂无数据',
}: AssetGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="aspect-square bg-gray-200 rounded-xl" />
            <div className="mt-2 h-4 bg-gray-200 rounded w-3/4" />
            <div className="mt-1 h-3 bg-gray-200 rounded w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  if (assets.length === 0) {
    return <Empty title={emptyText} />;
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
      {assets.map((asset) => (
        <AssetCard
          key={asset.id}
          asset={asset}
          onEdit={onEdit}
          onDelete={onDelete}
          onSelect={onSelect}
          selected={selectedIds.includes(asset.id)}
          showActions={showActions}
        />
      ))}
    </div>
  );
}
