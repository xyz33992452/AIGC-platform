'use client';

import { ReactNode } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import { cn } from '@/lib/utils';

interface MainLayoutProps {
  children: ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      {/* PC端侧边栏 */}
      <Sidebar />

      {/* 主内容区 */}
      <div className="lg:pl-64">
        <Header />

        {/* 页面内容 */}
        <main className={cn('p-4 sm:p-6 pb-20 lg:pb-6')}>
          {children}
        </main>
      </div>
    </div>
  );
}
