'use client';

import WorkCard from './WorkCard';
import Empty from '@/components/ui/Empty';
import Spinner from '@/components/ui/Spinner';
import type { Work } from '@/lib/types';

interface WorkGridProps {
  works: Work[];
  loading?: boolean;
  onWorkClick?: (work: Work) => void;
  onLike?: (work: Work) => void;
  onFavorite?: (work: Work) => void;
  className?: string;
}

export default function WorkGrid({
  works,
  loading,
  onWorkClick,
  onLike,
  onFavorite,
  className,
}: WorkGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="aspect-video bg-gray-200 rounded-xl" />
            <div className="mt-3 h-4 bg-gray-200 rounded w-3/4" />
            <div className="mt-2 h-3 bg-gray-200 rounded w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  if (works.length === 0) {
    return <Empty title="暂无作品" description="还没有人发布作品，快来成为第一个吧" className={className} />;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {works.map((work) => (
        <WorkCard
          key={work.id}
          work={work}
          onClick={onWorkClick}
          onLike={onLike}
          onFavorite={onFavorite}
        />
      ))}
    </div>
  );
}
