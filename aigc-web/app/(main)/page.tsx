'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import client from '@/lib/api/client';
import type { Work } from '@/lib/types';

const DEFAULT_TAGS = ['全部', '人物生成', '动作迁移', '视频处理', '创意作品'];

export default function HomePage() {
  const [works, setWorks] = useState<Work[]>([]);
  const [tags, setTags] = useState<string[]>(DEFAULT_TAGS);
  const [activeTag, setActiveTag] = useState<string>('全部');
  const [loading, setLoading] = useState(true);

  const fetchWorks = useCallback(async () => {
    setLoading(true);
    try {
      const response = await client.get('/showcase/works', {
        params: {
          page: 1,
          page_size: 20,
          tag: activeTag === '全部' ? undefined : activeTag,
        },
      });
      setWorks(response.data?.data?.items || []);
    } catch (error) {
      console.error('获取作品列表失败:', error);
      setWorks([]);
    } finally {
      setLoading(false);
    }
  }, [activeTag]);

  const fetchTags = async () => {
    try {
      const response = await client.get('/showcase/tags');
      const fetchedTags = response.data?.data;
      if (Array.isArray(fetchedTags) && fetchedTags.length > 0) {
        setTags(['全部', ...fetchedTags]);
      }
    } catch {
      // Use default tags on error
    }
  };

  useEffect(() => {
    fetchWorks();
  }, [fetchWorks]);

  useEffect(() => {
    fetchTags();
  }, []);

  const handleTagClick = (tag: string) => {
    setActiveTag(tag);
  };

  return (
    <div className="min-h-screen bg-black">
      {/* Hero Section */}
      <section className="w-full px-6 pt-16 pb-12 md:pt-24 md:pb-16">
        <div className="max-w-5xl mx-auto">
          <h1
            className="text-white font-normal leading-[1.0] tracking-[-0.03em]"
            style={{ fontSize: '48px' }}
          >
            AI 驱动的视频创作
          </h1>
          <p
            className="mt-4 max-w-xl"
            style={{
              fontSize: '16px',
              lineHeight: '1.6',
              color: '#767d88',
            }}
          >
            从人物生成到动作迁移，一站式 AIGC 视频创作平台
          </p>
        </div>
      </section>

      {/* Tag Filter Bar */}
      <section className="w-full px-6 pb-8">
        <div className="max-w-5xl mx-auto">
          <div
            className="flex gap-2 overflow-x-auto pb-2"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
          >
            {tags.map((tag) => {
              const isActive = activeTag === tag;
              return (
                <button
                  key={tag}
                  onClick={() => handleTagClick(tag)}
                  className="flex-shrink-0 rounded px-4 py-1.5 text-sm font-medium transition-colors duration-150"
                  style={{
                    backgroundColor: isActive ? '#ffffff' : 'transparent',
                    color: isActive ? '#000000' : '#767d88',
                    border: isActive ? '1px solid #ffffff' : '1px solid #27272a',
                    letterSpacing: '0.35px',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.borderColor = '#404040';
                      e.currentTarget.style.color = '#a7a7a7';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.borderColor = '#27272a';
                      e.currentTarget.style.color = '#767d88';
                    }
                  }}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Works Grid - Masonry Layout */}
      <section className="w-full px-6 pb-20">
        <div className="max-w-5xl mx-auto">
          {loading ? (
            /* Loading skeleton */
            <div
              className="masonry-grid"
              style={{
                columns: '1',
                columnGap: '16px',
              }}
            >
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="mb-4 rounded-lg overflow-hidden"
                  style={{
                    backgroundColor: '#1a1a1a',
                    border: '1px solid #27272a',
                  }}
                >
                  <div
                    className="w-full animate-pulse"
                    style={{
                      aspectRatio: '16/9',
                      backgroundColor: '#030303',
                    }}
                  />
                  <div className="p-3 space-y-2">
                    <div
                      className="h-3 rounded animate-pulse"
                    />
                    <div
                      className="h-2.5 rounded animate-pulse"
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : works.length === 0 ? (
            /* Empty state */
            <div className="flex flex-col items-center justify-center py-24">
              <p style={{ color: '#7d848e', fontSize: '16px' }}>
                暂无作品
              </p>
            </div>
          ) : (
            /* Masonry grid using CSS columns */
            <div
              className="masonry-grid"
              style={{
                columns: '1',
                columnGap: '16px',
              }}
            >
              {works.map((work) => (
                <div
                  key={work.id}
                  className="mb-4 rounded-lg overflow-hidden transition-colors duration-150 cursor-pointer group"
                  style={{
                    backgroundColor: '#1a1a1a',
                    border: '1px solid #27272a',
                    breakInside: 'avoid',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#404040';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#27272a';
                  }}
                >
                  {/* Thumbnail */}
                  <div
                    className="w-full relative overflow-hidden"
                    style={{
                      aspectRatio: '16/9',
                      backgroundColor: '#030303',
                    }}
                  >
                    {work.cover_url ? (
                      <Image fill src={work.cover_url}
                        alt={work.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <svg
                          width="32"
                          height="32"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#27272a"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polygon points="23 7 16 12 23 17 23 7" />
                          <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                        </svg>
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="p-3">
                    <h3
                      className="text-sm font-medium truncate"
                      style={{ color: '#ffffff' }}
                    >
                      {work.title}
                    </h3>
                    <div
                      className="flex items-center justify-between mt-1.5"
                    >
                      <span
                        className="text-xs truncate"
                        style={{ color: '#7d848e' }}
                      >
                        {work.author?.nickname || '匿名用户'}
                      </span>
                      <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill={work.is_liked ? '#ffffff' : 'none'}
                          stroke={work.is_liked ? '#ffffff' : '#7d848e'}
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                        </svg>
                        <span
                          className="text-xs"
                          style={{ color: '#7d848e' }}
                        >
                          {work.likes_count || 0}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
