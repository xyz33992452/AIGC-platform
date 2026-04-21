'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import client from '@/lib/api/client';
import type { Work } from '@/lib/types';
import Sidebar from '@/components/layout/Sidebar';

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

  return (
    <div className="min-h-screen bg-runway-black">
      <Sidebar />
      <main className="lg:pl-60 pb-16 lg:pb-0">
        <div className="p-4 sm:p-6 lg:p-8">
          {/* Hero Section */}
          <section className="mb-12 pt-8">
            <h1 className="text-[48px] font-semibold text-runway-white tracking-tight leading-[1.1] mb-3">
              AI 驱动的视频创作
            </h1>
            <p className="text-runway-slate text-[15px] leading-relaxed max-w-xl">
              从人物生成到动作迁移，一站式 AIGC 视频创作平台
            </p>
          </section>

          {/* Tag Filter */}
          <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
            {tags.map((tag) => (
              <button
                key={tag}
                onClick={() => setActiveTag(tag)}
                className={`px-4 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors duration-150 ${
                  activeTag === tag
                    ? 'bg-runway-white text-runway-black'
                    : 'bg-white/[0.06] text-runway-slate hover:text-runway-white hover:bg-white/[0.1]'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          {/* Works Grid */}
          <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4">
            {loading ? (
              <div className="text-runway-charcoal text-sm py-20 text-center">加载中...</div>
            ) : works.length === 0 ? (
              <div className="text-runway-charcoal text-sm py-20 text-center">暂无作品</div>
            ) : (
              works.map((work) => (
                <div
                  key={work.id}
                  className="break-inside-avoid mb-4 bg-runway-surface rounded-lg border border-runway-border overflow-hidden hover:border-runway-slate transition-colors duration-200 cursor-pointer group"
                >
                  {/* Cover */}
                  <div className="aspect-video bg-runway-deep flex items-center justify-center">
                    {work.cover_url ? (
                      <Image fill src={work.cover_url}
                        alt={work.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <svg className="w-12 h-12 text-runway-charcoal" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z" />
                      </svg>
                    )}
                  </div>
                  {/* Info */}
                  <div className="p-3">
                    <h3 className="text-[14px] font-medium text-runway-white mb-1 group-hover:text-runway-white">
                      {work.title}
                    </h3>
                    {work.description && (
                      <p className="text-[12px] text-runway-charcoal line-clamp-2">{work.description}</p>
                    )}
                    <div className="flex items-center gap-3 mt-2 text-[11px] text-runway-charcoal">
                      <span>{(work as any).author?.nickname || (work as any).nickname || '匿名用户'}</span>
                      <span className="flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
                        </svg>
                        {(work as any).like_count || (work as any).likes_count || 0}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
