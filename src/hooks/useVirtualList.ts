"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface Options {
  count: number;
  rowHeight: number;
  overscan?: number;
}

/**
 * Fixed-height windowing. Keeps the results panel at ~20 DOM rows no matter how
 * many records match, which is what lets the sidebar list every result instead
 * of truncating at the first hundred.
 */
export function useVirtualList<E extends HTMLElement>({
  count,
  rowHeight,
  overscan = 6,
}: Options) {
  const ref = useRef<E>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewport, setViewport] = useState(0);

  const onScroll = useCallback(() => {
    const el = ref.current;
    if (el) setScrollTop(el.scrollTop);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setViewport(el.clientHeight));
    observer.observe(el);
    setViewport(el.clientHeight);
    return () => observer.disconnect();
  }, []);

  // A shorter result set can leave the container scrolled past the new end.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const max = Math.max(0, count * rowHeight - el.clientHeight);
    if (el.scrollTop > max) {
      el.scrollTop = max;
      setScrollTop(max);
    }
  }, [count, rowHeight]);

  const visibleCount = Math.ceil((viewport || 600) / rowHeight) + overscan * 2;
  const start = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const end = Math.min(count, start + visibleCount);

  return {
    ref,
    onScroll,
    start,
    end,
    totalHeight: count * rowHeight,
    offsetTop: start * rowHeight,
  };
}
