'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store/authStore';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('请输入邮箱地址');
      return;
    }
    if (!password.trim()) {
      setError('请输入密码');
      return;
    }

    setLoading(true);
    try {
      await login(email, password);
      router.push('/');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(axiosErr.response?.data?.message || '登录失败，请检查邮箱和密码');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-black overflow-hidden">
      {/* Subtle film-grain texture overlay */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
      />

      {/* Subtle radial vignette */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 0%, rgba(0,0,0,0.4) 100%)',
        }}
      />

      {/* Login Card */}
      <div className="relative z-10 w-full max-w-[400px] mx-4">
        {/* Logo */}
        <div className="text-center mb-10">
          <h1
            className="text-white font-normal tracking-[-0.03em] leading-[1.0]"
            style={{ fontSize: '48px' }}
          >
            AIGC
          </h1>
          <p
            className="mt-3 tracking-wide"
            style={{
              fontSize: '14px',
              fontWeight: 500,
              letterSpacing: '0.35px',
              color: '#767d88',
            }}
          >
            视频生成平台
          </p>
        </div>

        {/* Form Card */}
        <div
          className="rounded-lg p-8"
          style={{
            backgroundColor: '#1a1a1a',
            border: '1px solid #27272a',
          }}
        >
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div
                className="rounded px-3 py-2.5 text-sm"
                style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.2)',
                  color: '#ef4444',
                }}
              >
                {error}
              </div>
            )}

            {/* Email */}
            <div className="w-full">
              <label
                htmlFor="email"
                className="block mb-1.5"
                style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  letterSpacing: '0.35px',
                  color: '#767d88',
                  textTransform: 'uppercase',
                }}
              >
                邮箱地址
              </label>
              <input
                id="email"
                type="email"
                placeholder="请输入邮箱"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className="w-full rounded px-3 py-2.5 text-sm text-white placeholder-[#7d848e] outline-none transition-colors duration-150"
                style={{
                  backgroundColor: '#000000',
                  border: '1px solid #27272a',
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = '#404040';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = '#27272a';
                }}
              />
            </div>

            {/* Password */}
            <div className="w-full">
              <label
                htmlFor="password"
                className="block mb-1.5"
                style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  letterSpacing: '0.35px',
                  color: '#767d88',
                  textTransform: 'uppercase',
                }}
              >
                密码
              </label>
              <input
                id="password"
                type="password"
                placeholder="请输入密码"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full rounded px-3 py-2.5 text-sm text-white placeholder-[#7d848e] outline-none transition-colors duration-150"
                style={{
                  backgroundColor: '#000000',
                  border: '1px solid #27272a',
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = '#404040';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = '#27272a';
                }}
              />
            </div>

            {/* Forgot password */}
            <div className="flex justify-end">
              <button
                type="button"
                className="text-sm transition-colors duration-150"
                style={{ color: '#7d848e' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#a7a7a7';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '#7d848e';
                }}
              >
                忘记密码?
              </button>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded py-2.5 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center"
              style={{
                backgroundColor: '#ffffff',
                color: '#000000',
              }}
              onMouseEnter={(e) => {
                if (!loading) e.currentTarget.style.backgroundColor = '#e9ecf2';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#ffffff';
              }}
            >
              {loading ? (
                <svg
                  className="animate-spin h-4 w-4"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
              ) : (
                '登录'
              )}
            </button>
          </form>
        </div>

        {/* Register link */}
        <div className="mt-6 text-center">
          <span className="text-sm" style={{ color: '#7d848e' }}>
            还没有账号？{' '}
            <Link
              href="/register"
              className="transition-colors duration-150"
              style={{ color: '#a7a7a7' }}
            >
              立即注册
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
}
