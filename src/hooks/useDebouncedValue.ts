"use client";

import { useEffect, useState } from "react";

/**
 * Keeps keystrokes from re-clustering 10k markers. The input stays responsive
 * because only the debounced copy feeds the filter memo.
 */
export function useDebouncedValue<T>(value: T, delay = 220): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);

  return debounced;
}
