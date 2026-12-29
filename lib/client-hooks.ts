"use client";
import { useCallback, useEffect, useRef, useState } from "react";

let scrollLockCount = 0;
let savedBodyOverflow = "";

/** 引用计数式全局 body 滚动锁：避免多浮层叠加关闭时恢复 "hidden" 造成页面永久卡死 */
export function useBodyScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    if (scrollLockCount === 0) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    scrollLockCount += 1;
    return () => {
      scrollLockCount = Math.max(0, scrollLockCount - 1);
      if (scrollLockCount === 0) {
        document.body.style.overflow = savedBodyOverflow;
      }
    };
  }, [active]);
}

/** 带定时器去竞态与卸载清理的统一剪贴板复制 Hook（内部 ref 持有回调，兼容 React Compiler） */
export function useCopyFeedback(
  onSuccess?: (text: string, label?: string) => void,
  onError?: () => void,
  resetMs = 2200,
) {
  const [copiedKey, setCopiedKey] = useState("");
  const timerRef = useRef<number | null>(null);
  const callbacksRef = useRef({ onSuccess, onError });

  useEffect(() => {
    callbacksRef.current = { onSuccess, onError };
  }, [onSuccess, onError]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const copy = useCallback(
    async (key: string, text: string, label?: string) => {
      try {
        await navigator.clipboard.writeText(text);
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        setCopiedKey(key);
        timerRef.current = window.setTimeout(() => {
          setCopiedKey((curr) => (curr === key ? "" : curr));
          timerRef.current = null;
        }, resetMs);
        callbacksRef.current.onSuccess?.(text, label);
        return true;
      } catch {
        callbacksRef.current.onError?.();
        return false;
      }
    },
    [resetMs],
  );

  return { copiedKey, copy };
}
