'use client';

import Link from 'next/link';

const tools = [
  {
    title: '去 AI 味',
    subtitle: 'DE-AI',
    href: '/tools/de-ai',
    description: '去除视频中的 AI 生成痕迹，添加噪点、色彩偏移和帧扰动，使其更加自然真实',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
  },
  {
    title: '抠像',
    subtitle: 'MATTING',
    href: '/tools/matting',
    description: '智能视频抠像，自动去除背景，支持自定义背景色或背景图替换',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 4h16v16H4z" />
        <path d="M4 4l16 16" />
        <path d="M12 8v8" />
        <path d="M8 12h8" />
      </svg>
    ),
  },
  {
    title: '合并',
    subtitle: 'MERGE',
    href: '/tools/merge',
    description: '将多个视频片段合并为一个完整视频，支持多种转场效果和输出格式',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="6" width="8" height="12" rx="1" />
        <rect x="14" y="6" width="8" height="12" rx="1" />
        <path d="M10 12h4" />
      </svg>
    ),
  },
  {
    title: '模糊',
    subtitle: 'BLUR',
    href: '/tools/blur',
    description: '视频模糊处理工具，支持高斯模糊、马赛克和运动模糊，可对全画面或指定区域处理',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="12" cy="12" r="8" opacity="0.5" />
      </svg>
    ),
  },
  {
    title: '白噪音',
    subtitle: 'NOISE',
    href: '/tools/noise',
    description: '生成白噪音、粉红噪音等环境音效，可调节音量和时长，支持淡入淡出效果',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 12h2l3-9 4 18 4-18 3 9h2" />
      </svg>
    ),
  },
];

export default function ToolsPage() {
  return (
    <div className="min-h-screen" style={{ background: '#000000' }}>
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-10">
          <p
            style={{
              fontSize: '11px',
              fontWeight: 500,
              letterSpacing: '0.12em',
              color: '#767d88',
              marginBottom: '8px',
            }}
          >
            TOOLS
          </p>
          <h1
            style={{
              fontSize: '36px',
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
              color: '#ffffff',
            }}
          >
            工具箱
          </h1>
        </div>

        {/* Tool Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tools.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              style={{
                textDecoration: 'none',
                display: 'block',
              }}
            >
              <div
                style={{
                  background: '#1a1a1a',
                  border: '1px solid #27272a',
                  borderRadius: '8px',
                  padding: '24px',
                  cursor: 'pointer',
                  transition: 'border-color 0.15s ease',
                  height: '100%',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#404040';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#27272a';
                }}
              >
                <div
                >
                  {tool.icon}
                </div>
                <p
                  style={{
                    fontSize: '11px',
                    fontWeight: 500,
                    letterSpacing: '0.08em',
                    color: '#7d848e',
                    marginBottom: '6px',
                  }}
                >
                  {tool.subtitle}
                </p>
                <h3
                  style={{
                    fontSize: '18px',
                    fontWeight: 600,
                    color: '#ffffff',
                    marginBottom: '8px',
                  }}
                >
                  {tool.title}
                </h3>
                <p
                  style={{
                    fontSize: '13px',
                    lineHeight: '1.5',
                    color: '#7d848e',
                  }}
                >
                  {tool.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
