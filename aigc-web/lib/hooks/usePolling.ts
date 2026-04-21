'use client';

import { useEffect, useRef, useCallback } from 'react';

/**
 * 轮询 Hook
 * @param fn 轮询执行的函数
 * @param interval 轮询间隔（毫秒）
 * @param enabled 是否启用轮询
 */
export function usePolling(
  fn: () => Promise<void>,
  interval: number = 3000,
  enabled: boolean = true
) {
  const fnRef = useRef(fn);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    fnRef.current = fn;
  }, [fn]);

  const stop = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;

    if (!enabled) {
      stop();
      return;
    }

    const poll = async () => {
      if (!isMountedRef.current) return;

      try {
        await fnRef.current();
      } catch (error) {
        console.error('轮询执行出错:', error);
      }

      if (isMountedRef.current && enabled) {
        timerRef.current = setTimeout(poll, interval);
      }
    };

    poll();

    return () => {
      isMountedRef.current = false;
      stop();
    };
  }, [interval, enabled, stop]);

  return { stop };
}
