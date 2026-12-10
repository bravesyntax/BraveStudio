'use client';

import React from 'react';
import { motion } from 'motion/react';
import {
  Sparkles,
  Upload,
  Trash2,
  Film,
  Image as ImageIcon,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import {
  HINGLISH_STYLE_PRESETS,
  MAX_TOPIC_CHARS,
  SynthesisMode,
  TOPIC_STARTER_IDEAS,
  TopicStarterIdea,
} from '@/lib/hinglish-tts';
import type { MediaResource } from '@/lib/video-editor';

interface TopicResourcesPanelProps {
  topic: string;
  targetDuration: 15 | 30 | 45 | 60;
  mode: SynthesisMode;
  styleId: string;
  resourceNotes: string;
  resources: MediaResource[];
  isGeneratingScript: boolean;
  scriptError: string | null;
  onChangeTopic: (value: string) => void;
  onChangeDuration: (dur: 15 | 30 | 45 | 60) => void;
  onChangeMode: (mode: SynthesisMode) => void;
  onChangeStyleId: (styleId: string) => void;
  onChangeResourceNotes: (notes: string) => void;
  onSelectStarterIdea: (idea: TopicStarterIdea) => void;
  onUploadResources: (files: FileList | null) => void;
  onToggleWatermark: (id: string) => void;
  onRemoveResource: (id: string) => void;
  onGenerateScript: () => void;
  onSkipToScript: () => void;
}

export function TopicResourcesPanel({
  topic,
  targetDuration,
  mode,
  styleId,
  resourceNotes,
  resources,
  isGeneratingScript,
  scriptError,
  onChangeTopic,
  onChangeDuration,
  onChangeMode,
  onChangeStyleId,
  onChangeResourceNotes,
  onSelectStarterIdea,
  onUploadResources,
  onToggleWatermark,
  onRemoveResource,
  onGenerateScript,
  onSkipToScript,
}: TopicResourcesPanelProps) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* Left: Video Idea & Topic Brief */}
      <section
        aria-labelledby="topic-idea-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm lg:col-span-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <p className="font-mono text-[11px] font-semibold text-teal-700">
              STEP 01 · TOPIC &amp; BRIEF
            </p>
            <h2
              id="topic-idea-heading"
              className="mt-1 font-display text-lg font-semibold text-slate-900"
            >
              Video Topic &amp; Script Idea
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Describe what your video is about. BraveStudio writes a beat-by-beat Hinglish script
              ready for voiceover and video scenes.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
            {targetDuration}s · {mode === 'multi' ? 'Dual Speaker' : 'Single Narrator'}
          </span>
        </div>

        {/* Starter Topic Ideas */}
        <div className="mt-4">
          <span className="block font-mono text-[11px] font-semibold text-slate-500">
            QUICK TOPIC PRESETS
          </span>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {TOPIC_STARTER_IDEAS.map((idea) => (
              <motion.button
                key={idea.id}
                type="button"
                whileTap={{ scale: 0.99 }}
                onClick={() => onSelectStarterIdea(idea)}
                className="flex flex-col items-start rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left transition-colors hover:border-teal-600 hover:bg-white"
              >
                <span className="text-sm font-medium text-slate-900">{idea.title}</span>
                <span className="mt-0.5 font-mono text-[11px] text-slate-500">
                  {idea.durationSeconds}s · {idea.mode === 'multi' ? '2 Speakers' : '1 Speaker'}
                </span>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Topic Input */}
        <div className="mt-5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="video-topic-input" className="text-sm font-medium text-slate-800">
              Topic or Video Prompt
            </label>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {topic.length} / {MAX_TOPIC_CHARS}
            </span>
          </div>
          <textarea
            id="video-topic-input"
            rows={4}
            maxLength={MAX_TOPIC_CHARS}
            value={topic}
            onChange={(e) => onChangeTopic(e.target.value)}
            placeholder="e.g. Explain how D2C brands lose money on 30% COD RTO even at 499 order value, and share 3 tips to fix it..."
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
          />
        </div>

        {/* Target Length, Speaker Format & Style */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <span className="block text-xs font-medium text-slate-600">Target Video Length</span>
            <div
              role="group"
              aria-label="Target video duration"
              className="mt-1.5 grid grid-cols-4 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
            >
              {([15, 30, 45, 60] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onChangeDuration(sec)}
                  className={`rounded-md px-2 py-1.5 font-mono text-xs font-medium tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                    targetDuration === sec
                      ? 'bg-teal-600 text-white font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-600">Speaker Format</span>
            <div
              role="group"
              aria-label="Script speaker format"
              className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
            >
              <button
                type="button"
                onClick={() => onChangeMode('single')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'single'
                    ? 'bg-teal-600 text-white font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Single Narrator
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('multi')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'multi'
                    ? 'bg-teal-600 text-white font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Dual Speaker
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <label
            htmlFor="topic-style-select"
            className="block text-xs font-medium text-slate-600"
          >
            Script Tone &amp; Style
          </label>
          <select
            id="topic-style-select"
            value={styleId}
            onChange={(e) => onChangeStyleId(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          >
            {HINGLISH_STYLE_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label} — {preset.description}
              </option>
            ))}
          </select>
        </div>

        {scriptError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{scriptError}</span>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
          <button
            type="button"
            onClick={onSkipToScript}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            <span>Use Loaded Script</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onGenerateScript}
            disabled={isGeneratingScript}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {isGeneratingScript ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Writing Hinglish Script...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Generate Hinglish Script</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Right: Visual Media Vault & Reference Notes */}
      <section
        aria-labelledby="video-resources-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm lg:col-span-5"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <p className="font-mono text-[11px] font-semibold text-teal-700">MEDIA RESOURCE VAULT</p>
            <h2
              id="video-resources-heading"
              className="mt-1 font-display text-lg font-semibold text-slate-900"
            >
              Clips, Brand Logo &amp; Facts
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Attach video clips, product photos, a corner watermark logo, or pricing notes.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
            {resources.length} files
          </span>
        </div>

        {/* Multi-file uploader */}
        <div className="mt-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition-colors hover:border-teal-600 hover:bg-teal-50/40">
            <Upload className="h-5 w-5 text-teal-600" aria-hidden="true" />
            <span className="mt-2 text-xs font-semibold text-slate-900">
              Upload Video Clips or Images
            </span>
            <span className="mt-0.5 text-xs text-slate-500">
              MP4, WebM, MOV, JPG, PNG · Attach to scenes or set as corner logo
            </span>
            <input
              type="file"
              multiple
              accept="video/*,image/*"
              className="sr-only"
              onChange={(e) => {
                onUploadResources(e.target.files);
                e.currentTarget.value = '';
              }}
            />
          </label>
        </div>

        {/* Uploaded Resource Thumbnail Grid */}
        {resources.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {resources.map((res) => (
              <div
                key={res.id}
                className={`overflow-hidden rounded-lg border bg-slate-50 ${
                  res.useAsWatermark ? 'border-amber-400 bg-amber-50/40' : 'border-slate-200'
                }`}
              >
                <div className="relative aspect-video w-full bg-slate-100">
                  {res.kind === 'video' ? (
                    <video
                      src={res.url}
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={res.url}
                      alt={res.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  )}
                  <span className="absolute right-2 bottom-2 rounded bg-white/95 px-1.5 py-0.5 font-mono text-[10px] font-medium text-teal-700 border border-slate-200 shadow-xs inline-flex items-center gap-1">
                    {res.kind === 'video' ? (
                      <Film className="h-2.5 w-2.5" aria-hidden="true" />
                    ) : (
                      <ImageIcon className="h-2.5 w-2.5" aria-hidden="true" />
                    )}
                    {res.kind.toUpperCase()}
                  </span>
                </div>

                <div className="p-2.5">
                  <p className="truncate text-xs font-medium text-slate-900">{res.name}</p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    {res.kind === 'image' ? (
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={Boolean(res.useAsWatermark)}
                          onChange={() => onToggleWatermark(res.id)}
                          className="h-3.5 w-3.5 rounded border-slate-300 bg-white accent-teal-600"
                        />
                        <span>{res.useAsWatermark ? 'Watermark Logo' : 'Set Logo'}</span>
                      </label>
                    ) : (
                      <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                        {Math.max(1, Math.round(res.sizeBytes / 1024))} KB
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemoveResource(res.id)}
                      aria-label={`Remove resource ${res.name}`}
                      className="rounded p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-600">
            No clips uploaded yet — BraveStudio generates crisp kinetic slides automatically if you
            skip media uploads.
          </p>
        )}

        {/* Reference Facts / Product Notes */}
        <div className="mt-5 border-t border-slate-200 pt-4">
          <label
            htmlFor="resource-notes-input"
            className="block text-xs font-medium text-slate-700"
          >
            Reference Facts, Pricing or Links for Script (Optional)
          </label>
          <textarea
            id="resource-notes-input"
            rows={4}
            maxLength={2000}
            value={resourceNotes}
            onChange={(e) => onChangeResourceNotes(e.target.value)}
            placeholder="e.g. Price: ₹499, Product cost ₹180, Shipping ₹70, Ads ₹150, CTA: Download free chapter on studio.bravesyntax.com"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
          />
        </div>
      </section>
    </div>
  );
}
