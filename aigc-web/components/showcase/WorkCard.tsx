'use client';

import { useState } from 'react';
import Image from 'next/image';
import { cn, formatDate, truncateText } from '@/lib/utils';
import type { Work } from '@/lib/types';

interface WorkCardProps {
  work: Work;
  onClick?: (work: Work) => void;
  onLike?: (work: Work) => void;
  onFavorite?: (work: Work) => void;
  className?: string;
}

export default function WorkCard({ work, onClick, onLike, onFavorite, className }: WorkCardProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <div
      className={cn(
        'group bg-surface rounded-xl border border-border overflow-hidden transition-all duration-200',
        'hover:shadow-lg hover:border-primary-200 hover:-translate-y-1',
        className
      )}
    >
      {/* 封面图 */}
      <div
        className="relative aspect-video bg-gray-100 cursor-pointer overflow-hidden"
        onClick={() => onClick?.(work)}
      >
        {!imageError && work.cover_url ? (
          <Image fill src={work.cover_url}
            alt={work.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg className="w-12 h-12 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
        )}

        {/* 视频标识 */}
        {work.video_url && (
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="w-14 h-14 bg-white/90 rounded-full flex items-center justify-center shadow-lg">
              <svg className="w-7 h-7 text-primary ml-1" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </div>
        )}

        {/* 时长标签 */}
        {work.video_url && (
          <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/70 rounded text-xs text-white">
            00:30
          </div>
        )}
      </div>

      {/* 信息 */}
      <div className="p-3 sm:p-4">
        <h3
          className="text-sm font-medium text-text-primary truncate cursor-pointer hover:text-primary transition-colors"
          onClick={() => onClick?.(work)}
        >
          {work.title}
        </h3>

        {/* 作者 */}
        <div className="flex items-center gap-2 mt-2">
          <div className="w-5 h-5 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
            {work.author.avatar_url ? (
              <Image fill src={work.author.avatar_url}
                alt=""
                className="w-5 h-5 rounded-full object-cover"
              />
            ) : (
              <span className="text-[10px] font-medium text-primary">
                {work.author.nickname.charAt(0)}
              </span>
            )}
          </div>
          <span className="text-xs text-text-secondary truncate">{work.author.nickname}</span>
        </div>

        {/* 底部操作 */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
          <div className="flex items-center gap-3">
            {/* 点赞 */}
            <button
              onClick={() => onLike?.(work)}
              className={cn(
                'flex items-center gap-1 text-xs transition-colors',
                work.is_liked ? 'text-error' : 'text-text-muted hover:text-error'
              )}
            >
              <svg
                className="w-4 h-4"
                fill={work.is_liked ? 'currentColor' : 'none'}
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                />
              </svg>
              <span>{work.likes_count}</span>
            </button>

            {/* 收藏 */}
            <button
              onClick={() => onFavorite?.(work)}
              className={cn(
                'flex items-center gap-1 text-xs transition-colors',
                work.is_favorited ? 'text-yellow-500' : 'text-text-muted hover:text-yellow-500'
              )}
            >
              <svg
                className="w-4 h-4"
                fill={work.is_favorited ? 'currentColor' : 'none'}
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                />
              </svg>
              <span>{work.favorites_count}</span>
            </button>

            {/* 浏览量 */}
            <span className="flex items-center gap-1 text-xs text-text-muted">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              <span>{work.views_count}</span>
            </span>
          </div>

          <span className="text-xs text-text-muted">{formatDate(work.created_at)}</span>
        </div>
      </div>
    </div>
  );
}
