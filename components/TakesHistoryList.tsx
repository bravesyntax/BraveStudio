'use client';

import React from 'react';
import { Play, Pause, Download, Trash2 } from 'lucide-react';
import { formatDuration } from '@/lib/hinglish-tts';
import type { GeneratedTake } from './AudioPlayerPanel';

interface TakesHistoryListProps {
  takes: GeneratedTake[];
  activeTakeId: string | null;
  isPlaying: boolean;
  onSelectTake: (take: GeneratedTake) => void;
  onDeleteTake: (takeId: string) => void;
}

export function TakesHistoryList({
  takes,
  activeTakeId,
  isPlaying,
  onSelectTake,
  onDeleteTake,
}: TakesHistoryListProps) {
  return (
    <section
      id="takes-history"
      aria-labelledby="takes-history-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
    >
      <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2
            id="takes-history-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Rendered Takes ({takes.length})
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Compare voices, pacing, and regional Hinglish styles side by side.
          </p>
        </div>
      </div>

      {takes.length === 0 ? (
        <p className="py-6 text-sm text-slate-600">
          Your rendered audio takes will appear here for instant comparison and download.
        </p>
      ) : (
        <ul className="divide-y divide-slate-200">
          {takes.map((take) => {
            const isActive = take.id === activeTakeId;
            return (
              <li
                key={take.id}
                className="flex flex-wrap items-center justify-between gap-4 py-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {take.title}
                    </span>
                    {isActive && (
                      <span className="text-xs font-semibold text-teal-700">· Active</span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600 truncate">{take.textPreview}</p>
                  <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                    {take.voiceLabel} · {take.styleLabel} ·{' '}
                    {formatDuration(take.durationSeconds)} · {take.createdAt}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectTake(take)}
                    aria-label={
                      isActive && isPlaying
                        ? `Pause ${take.title}`
                        : `Play ${take.title}`
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'border-teal-600 bg-teal-50 text-teal-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {isActive && isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                        <span>Play</span>
                      </>
                    )}
                  </button>

                  <a
                    href={take.audioUrl}
                    download={take.fileName}
                    aria-label={`Download ${take.title} WAV`}
                    className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-700"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={() => onDeleteTake(take.id)}
                    aria-label={`Delete ${take.title}`}
                    className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
