'use client';

import React, { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

/**
 * Daylight-calibrated ambient spotlight wash using Framer Motion
 */
export function SpotlightBeam({ className = '' }: { className?: string }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      aria-hidden="true"
      initial={prefersReducedMotion ? { opacity: 0.7 } : { opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      className={`pointer-events-none absolute inset-x-0 -top-24 mx-auto h-[400px] max-w-4xl blur-3xl ${className}`}
      style={{
        background:
          'radial-gradient(ellipse 65% 55% at 50% 25%, rgba(13, 148, 136, 0.11), rgba(20, 184, 166, 0.04) 48%, transparent 78%)',
      }}
    />
  );
}

/**
 * Crisp architectural grid backdrop for light theme hero
 */
export function StudioGridBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(15, 23, 42, 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.045) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
        maskImage: 'radial-gradient(ellipse 80% 60% at 50% 15%, black 35%, transparent 85%)',
        WebkitMaskImage:
          'radial-gradient(ellipse 80% 60% at 50% 15%, black 35%, transparent 85%)',
      }}
    />
  );
}

/**
 * Light-surface Bento Card with subtle cursor-tracked teal wash + Framer Motion reveal
 */
export function BentoHoverCard({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setCoords({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.22, delay }}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setCoords(null)}
      className={`group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-colors hover:border-teal-300 ${className}`}
    >
      {coords && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(360px circle at ${coords.x}px ${coords.y}px, rgba(13, 148, 136, 0.06), transparent 65%)`,
          }}
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}

/**
 * Infinite Moving Cards Marquee for Hinglish Creator Templates (Light Primary)
 */
export interface MarqueeTemplateItem {
  id: string;
  category: string;
  title: string;
  hinglishLine: string;
  voice: string;
  format: string;
  topicSeed: string;
  durationSeconds: 15 | 30 | 45 | 60;
}

export function InfiniteScriptMarquee({
  items,
  onSelectTemplate,
}: {
  items: MarqueeTemplateItem[];
  onSelectTemplate: (item: MarqueeTemplateItem) => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);

  if (prefersReducedMotion) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {items.slice(0, 4).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTemplate(item)}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left shadow-xs transition-colors hover:border-teal-500"
          >
            <div>
              <p className="font-mono text-[11px] font-medium text-teal-700">
                {item.category} · {item.format}
              </p>
              <h3 className="mt-1.5 font-display text-sm font-semibold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                &ldquo;{item.hinglishLine}&rdquo;
              </p>
            </div>
            <p className="mt-4 font-mono text-[11px] text-slate-500">
              Voice: {item.voice} · {item.durationSeconds}s
            </p>
          </button>
        ))}
      </div>
    );
  }

  const doubled = [...items, ...items];

  return (
    <div
      className="relative overflow-hidden py-2"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Left & right light edge fade masks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#F8FAFC] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#F8FAFC] to-transparent"
      />

      <motion.div
        className="flex w-max gap-4"
        animate={paused ? undefined : { x: ['0%', '-50%'] }}
        transition={{
          x: {
            repeat: Infinity,
            repeatType: 'loop',
            duration: 38,
            ease: 'linear',
          },
        }}
      >
        {doubled.map((item, idx) => (
          <button
            key={`${item.id}-${idx}`}
            type="button"
            onClick={() => onSelectTemplate(item)}
            className="flex w-[320px] shrink-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 text-left shadow-xs transition-colors hover:border-teal-500 hover:bg-teal-50/30"
          >
            <div>
              <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                <span className="font-medium text-teal-700">{item.category}</span>
                <span className="text-slate-500">{item.format}</span>
              </div>
              <h3 className="mt-2 font-display text-sm font-semibold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                &ldquo;{item.hinglishLine}&rdquo;
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 font-mono text-[11px] text-slate-500">
              <span>Voice: {item.voice}</span>
              <span className="font-semibold text-teal-700">Use Template →</span>
            </div>
          </button>
        ))}
      </motion.div>
    </div>
  );
}
