"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import type { HeroSlide } from "@/lib/types";

const INTERVAL = 6500;

/**
 * Cross-fading photo backdrop for the hero. Only the layering and the timer are
 * client work — the images themselves are optimised and preloaded by next/image,
 * with the first slide marked priority so the banner never opens on a blank navy
 * panel.
 */
export default function HeroSlideshow({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = useCallback(
    (next: number) => setIndex(((next % slides.length) + slides.length) % slides.length),
    [slides.length],
  );

  useEffect(() => {
    if (slides.length < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const id = window.setInterval(
      () => setIndex((i) => (i + 1) % slides.length),
      INTERVAL,
    );
    return () => window.clearInterval(id);
  }, [slides.length, paused]);

  if (slides.length === 0) return null;

  return (
    <>
      <div aria-hidden className="absolute inset-0 overflow-hidden">
        {slides.map((slide, i) => (
          <div
            key={slide.src}
            className={`absolute inset-0 transition-opacity duration-[1200ms] ease-in-out motion-reduce:transition-none ${
              i === index ? "opacity-100" : "opacity-0"
            }`}
          >
            <Image
              src={slide.src}
              alt=""
              fill
              priority={i === 0}
              loading={i === 0 ? undefined : "lazy"}
              sizes="100vw"
              className="object-cover"
              style={{ objectPosition: slide.position ?? "50% 50%" }}
            />
          </div>
        ))}

        {/* Two-stop scrim: keeps headline contrast well past WCAG AA on every
            frame, while the photograph still reads underneath. */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#062647]/95 via-[#0b3a6f]/80 to-[#0b3a6f]/45" />
        <div className="absolute inset-0 bg-[#041a30]/25" />
      </div>

      {/* Screen readers get the photo descriptions without the decorative churn. */}
      <p className="sr-only">
        Background photographs of the Regional Development Council VIII:{" "}
        {slides.map((s) => s.alt).join(". ")}.
      </p>

      {slides.length > 1 && (
        <div className="absolute bottom-5 right-4 z-20 flex items-center gap-3 sm:right-6 lg:right-8">
          {slides[index].caption && (
            <p className="hidden max-w-xs truncate text-[11px] text-blue-100/80 sm:block">
              {slides[index].caption}
            </p>
          )}
          <div
            className="flex items-center gap-1.5"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            {slides.map((slide, i) => (
              <button
                key={slide.src}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show background photo ${i + 1} of ${slides.length}`}
                aria-current={i === index}
                className={`h-1.5 rounded-full transition-all ${
                  i === index
                    ? "w-6 bg-amber-400"
                    : "w-1.5 bg-white/45 hover:bg-white/70"
                }`}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
