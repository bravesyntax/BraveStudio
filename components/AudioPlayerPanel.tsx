'use client';

import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Play,
  Pause,
  Download,
  RotateCcw,
  AudioLines,
  Loader2,
} from 'lucide-react';
import { formatDuration } from '@/lib/hinglish-tts';

const EQ_BAR_HEIGHTS = [
  0.42, 0.78, 0.56, 0.94, 0.68, 0.85, 0.48, 0.9, 0.62, 0.74, 0.5, 0.82, 0.44, 0.86, 0.6,
  0.92,
];

export interface GeneratedTake {
  id: string;
  title: string;
  textPreview: string;
  voiceLabel: string;
  styleLabel: string;
  regionalLabel: string;
  model: string;
  audioUrl: string;
  fileName: string;
  peaks: number[];
  durationSeconds: number;
  sampleRate: number;
  sizeBytes: number;
  createdAt: string;
}

interface AudioPlayerPanelProps {
  activeTake: GeneratedTake | null;
  isGenerating: boolean;
  isPlaying: boolean;
  currentTime: number;
  playbackRate: number;
  onTogglePlay: () => void;
  onSeek: (timeSeconds: number) => void;
  onChangePlaybackRate: (rate: number) => void;
}

export function AudioPlayerPanel({
  activeTake,
  isGenerating,
  isPlaying,
  currentTime,
  playbackRate,
  onTogglePlay,
  onSeek,
  onChangePlaybackRate,
}: AudioPlayerPanelProps) {
  const duration = activeTake?.durationSeconds ?? 0;
  const progressRatio = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;

  useEffect(() => {
    if (!activeTake) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        tag === 'BUTTON' ||
        tag === 'A' ||
        target?.getAttribute('role') === 'slider' ||
        target?.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      onTogglePlay();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTake, onTogglePlay]);

  return (
    <section
      id="audio-player"
      aria-labelledby="audio-player-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
    >
      {/* Studio Spectrum Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3.5">
        <div>
          <p className="font-mono text-[11px] font-semibold text-teal-700">
            MASTER AUDIO STUDIO · 24 kHz MONO PCM
          </p>
          <p className="mt-0.5 font-display text-sm font-semibold text-slate-900">
            {activeTake ? activeTake.voiceLabel : 'Ready to Render Studio WAV'}
          </p>
        </div>

        <div className="flex h-8 items-end gap-1" aria-hidden="true">
          {EQ_BAR_HEIGHTS.map((ratio, idx) => (
            <motion.span
              key={idx}
              className="w-1 origin-bottom rounded-xs bg-teal-600"
              style={{ height: '28px' }}
              animate={
                isPlaying
                  ? { scaleY: [ratio * 0.45, ratio, ratio * 0.3, ratio * 0.9] }
                  : { scaleY: ratio * 0.32 }
              }
              transition={
                isPlaying
                  ? {
                      duration: 0.65 + (idx % 4) * 0.14,
                      repeat: Infinity,
                      repeatType: 'reverse',
                      ease: 'easeInOut',
                    }
                  : { duration: 0.2 }
              }
            />
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2
            id="audio-player-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Master Audio Output
          </h2>
          {activeTake ? (
            <p className="mt-1 text-xs text-slate-600">
              {activeTake.voiceLabel} · {activeTake.styleLabel} · {activeTake.regionalLabel} ·{' '}
              <span className="font-mono tabular-nums font-medium text-teal-700">
                {(activeTake.sampleRate / 1000).toFixed(0)} kHz WAV
              </span>{' '}
              ·{' '}
              <span className="font-mono tabular-nums">
                {Math.max(1, Math.round(activeTake.sizeBytes / 1024))} KB
              </span>
            </p>
          ) : (
            <p className="mt-1 text-xs text-slate-600">
              Studio 24 kHz mono WAV output ready for reels, podcasts, or explainers.
            </p>
          )}
        </div>

        {activeTake && (
          <a
            href={activeTake.audioUrl}
            download={activeTake.fileName}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-700 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download WAV</span>
          </a>
        )}
      </div>

      {/* Loading State */}
      {isGenerating && !activeTake && (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-teal-600" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-slate-900">
            Generating Hinglish voiceover...
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Rendering 24 kHz studio WAV audio via Gemini TTS
          </p>
        </div>
      )}

      {/* Empty State */}
      {!isGenerating && !activeTake && (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-teal-600">
            <AudioLines className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-medium text-slate-900">No audio rendered yet</p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-600">
            Click Play next to any voice on the left to preview its tone, then click Generate
            Audio for Script to render and export WAV.
          </p>
        </div>
      )}

      {/* Populated Waveform Player */}
      {activeTake && (
        <div className="mt-5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
            <span className="font-medium text-slate-900 truncate">{activeTake.title}</span>
            <span className="font-mono tabular-nums font-medium text-teal-700 shrink-0">
              {formatDuration(currentTime)} / {formatDuration(duration)}
            </span>
          </div>

          {/* Real WAV Peak Waveform Scrubber */}
          <div
            role="slider"
            tabIndex={0}
            aria-label="Audio waveform scrubber"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(currentTime)}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
              onSeek(ratio * duration);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                onSeek(Math.min(duration, currentTime + 3));
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                onSeek(Math.max(0, currentTime - 3));
              } else if (e.key === ' ') {
                e.preventDefault();
                onTogglePlay();
              }
            }}
            className="mt-3 flex h-18 w-full cursor-pointer items-center gap-[3px] rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            {activeTake.peaks.map((peak, index) => {
              const barRatio = index / activeTake.peaks.length;
              const isPlayed = barRatio <= progressRatio;
              const heightPct = Math.max(12, Math.round(peak * 100));
              return (
                <span
                  key={index}
                  aria-hidden="true"
                  style={{ height: `${heightPct}%` }}
                  className={`flex-1 rounded-xs transition-colors ${
                    isPlayed ? 'bg-teal-600' : 'bg-slate-300'
                  }`}
                />
              );
            })}
          </div>

          {/* Transport Controls */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onSeek(0)}
                aria-label="Restart audio from beginning"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Restart</span>
              </button>
              <span className="hidden sm:inline font-mono text-[11px] text-slate-400">
                Space to play/pause
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-600">Speed</span>
              <div
                role="group"
                aria-label="Playback speed"
                className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
              >
                {[0.85, 1.0, 1.15, 1.25].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => onChangePlaybackRate(rate)}
                    className={`rounded-md px-2 py-1 font-mono text-xs tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                      playbackRate === rate
                        ? 'bg-teal-600 font-semibold text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
