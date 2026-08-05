"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Expanded ("full screen") state for the map explorer.
 *
 * This is a viewport overlay rather than the browser's Fullscreen API on
 * purpose: the native API takes over the whole screen and hides the OS chrome,
 * which is disorienting on a public information page, and it cannot be entered
 * without a user gesture. An overlay keeps Escape, the back button, and
 * screen readers behaving normally.
 */
export function useFullscreen() {
  const [expanded, setExpanded] = useState(false);

  const toggle = useCallback(() => setExpanded((v) => !v), []);
  const exit = useCallback(() => setExpanded(false), []);

  useEffect(() => {
    if (!expanded) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKeyDown);

    // Stop the page behind the overlay from scrolling.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [expanded]);

  return { expanded, toggle, exit };
}
