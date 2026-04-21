'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store/authStore';

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [agreed, setAgreed] = useState(false);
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
    if (password.length < 6) {
      setError('密码长度不能少于6位');
      return;
    }
    if (password !== confirmPassword) {
      setError('两次输入的密码不一致');
      return;
    }
    if (!agreed) {
      setError('请先阅读并同意服务条款和隐私政策');
      return;
    }

    setLoading(true);
    try {
      await register(email, password, nickname || undefined);
      router.push('/');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(axiosErr.response?.data?.message || '注册失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    backgroundColor: '#000000',
    border: '1px solid #27272a',
  };

  const labelStyle: React.CSSProperties = {
    fontSize: '14px',
    fontWeight: 500,
    letterSpacing: '0.35px',
    color: '#767d88',
    textTransform: 'uppercase',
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

      {/* Register Card */}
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
              <label htmlFor="email" className="block mb-1.5" style={labelStyle}>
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
                style={inputStyle}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = '#404040';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = '#27272a';
                }}
              />
            </div>

            {/* Nickname (optional) */}
            <div className="w-full">
              <label htmlFor="nickname" className="block mb-1.5" style={labelStyle}>
                昵称 <span style={{ color: '#7d848e', textTransform: 'none', fontWeight: 400, letterSpacing: '0' }}>(可选)</span>
              </label>
              <input
                id="nickname"
                type="text"
                placeholder="请输入昵称"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                autoComplete="nickname"
                className="w-full rounded px-3 py-2.5 text-sm text-white placeholder-[#7d848e] outline-none transition-colors duration-150"
                style={inputStyle}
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
              <label htmlFor="password" className="block mb-1.5" style={labelStyle}>
                密码
              </label>
              <input
                id="password"
                type="password"
                placeholder="请输入密码（至少6位）"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                className="w-full rounded px-3 py-2.5 text-sm text-white placeholder-[#7d848e] outline-none transition-colors duration-150"
                style={inputStyle}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = '#404040';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = '#27272a';
                }}
              />
            </div>

            {/* Confirm Password */}
            <div className="w-full">
              <label htmlFor="confirmPassword" className="block mb-1.5" style={labelStyle}>
                确认密码
              </label>
              <input
                id="confirmPassword"
                type="password"
                placeholder="请再次输入密码"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                className="w-full rounded px-3 py-2.5 text-sm text-white placeholder-[#7d848e] outline-none transition-colors duration-150"
                style={{
                  ...inputStyle,
                  ...(confirmPassword && confirmPassword !== password
                    ? { borderColor: 'rgba(239, 68, 68, 0.4)' }
                    : {}),
                }}
                onFocus={(e) => {
                  if (!confirmPassword || confirmPassword === password) {
                    e.currentTarget.style.borderColor = '#404040';
                  }
                }}
                onBlur={(e) => {
                  if (!confirmPassword || confirmPassword === password) {
                    e.currentTarget.style.borderColor = '#27272a';
                  }
                }}
              />
              {confirmPassword && confirmPassword !== password && (
                <p className="mt-1 text-sm" style={{ color: '#ef4444' }}>
                  两次输入的密码不一致
                </p>
              )}
            </div>

            {/* Agreement checkbox */}
            <div className="flex items-start gap-2.5">
              <button
                type="button"
                onClick={() => setAgreed(!agreed)}
                className="mt-0.5 flex-shrink-0 w-4 h-4 rounded-sm flex items-center justify-center transition-colors duration-150"
                style={{
                  backgroundColor: agreed ? '#ffffff' : 'transparent',
                  border: agreed ? '1px solid #ffffff' : '1px solid #27272a',
                }}
              >
                {agreed && (
                  <svg
                    width="10"
                    height="8"
                    viewBox="0 0 10 8"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M1 4L3.5 6.5L9 1"
                      stroke="#000000"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
              <span className="text-sm leading-5" style={{ color: '#7d848e' }}>
                我已阅读并同意{' '}
                <Link
                  href="/terms"
                  className="transition-colors duration-150"
                  style={{ color: '#a7a7a7' }}
                >
                  服务条款
                </Link>{' '}
                和{' '}
                <Link
                  href="/privacy"
                  className="transition-colors duration-150"
                  style={{ color: '#a7a7a7' }}
                >
                  隐私政策
                </Link>
              </span>
            </div>

            {/* Register Button */}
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
                '注册'
              )}
            </button>
          </form>
        </div>

        {/* Login link */}
        <div className="mt-6 text-center">
          <span className="text-sm" style={{ color: '#7d848e' }}>
            已有账号？{' '}
            <Link
              href="/login"
              className="transition-colors duration-150"
              style={{ color: '#a7a7a7' }}
            >
              立即登录
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
}
