'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  RotateCcw,
  Trash2,
  Play,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Layers,
  Loader2,
  Wand2,
  Copy,
  Check,
} from 'lucide-react';
import {
  MAX_SCRIPT_CHARS,
  SCRIPT_PRESETS,
  ScriptAnalysis,
  ScriptPreset,
  SynthesisMode,
  formatDuration,
} from '@/lib/hinglish-tts';
import type { ScriptRewriteAction } from '@/app/api/script/rewrite/route';

const REWRITE_SHORTCUTS: { id: ScriptRewriteAction; label: string }[] = [
  { id: 'shorter-15s', label: 'Shorter 15s Cut' },
  { id: 'stronger-hook', label: 'Stronger Hook' },
  { id: 'mumbai-tone', label: 'Mumbai Hinglish' },
  { id: 'delhi-tone', label: 'Delhi Hinglish' },
  { id: 'dual-speaker', label: 'Dual-Speaker' },
];

interface ScriptEditorPanelProps {
  script: string;
  activePresetId: string;
  mode: SynthesisMode;
  analysis: ScriptAnalysis;
  isGenerating: boolean;
  generatingLabel: string | null;
  isRewriting?: boolean;
  rewritingAction?: ScriptRewriteAction | null;
  rewriteError?: string | null;
  onRewriteScript?: (action: ScriptRewriteAction) => void;
  onChangeScript: (value: string) => void;
  onSelectPreset: (preset: ScriptPreset) => void;
  onResetDefault: () => void;
  onClearScript: () => void;
  onAuditionBeat: (beatText: string, beatIndex: number) => void;
  onInsertCue: (cue: string) => void;
  onBackToTopic?: () => void;
  onNextToVoice?: () => void;
}

export function ScriptEditorPanel({
  script,
  activePresetId,
  mode,
  analysis,
  isGenerating,
  generatingLabel,
  isRewriting = false,
  rewritingAction = null,
  rewriteError = null,
  onRewriteScript,
  onChangeScript,
  onSelectPreset,
  onResetDefault,
  onClearScript,
  onAuditionBeat,
  onInsertCue,
  onBackToTopic,
  onNextToVoice,
}: ScriptEditorPanelProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyScript = async () => {
    if (!script.trim() || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(script);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures silently
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* Left 7 cols: Hinglish Script Editor */}
      <section
        id="script-studio"
        aria-labelledby="script-studio-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm lg:col-span-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="font-mono text-[11px] font-semibold text-teal-700">
              STEP 02 · HINGLISH BEAT EDITOR
            </p>
            <h2
              id="script-studio-heading"
              className="mt-1 font-display text-lg font-semibold text-slate-900"
            >
              Hinglish Script Editor
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Write or refine your Hindi-English script. Blank lines split paragraphs into video
              scenes automatically.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyScript()}
              disabled={!script.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                  <span className="text-teal-700 font-semibold">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Script</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onResetDefault}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={onClearScript}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* Preset Selector */}
        <div className="mt-4">
          <span className="block font-mono text-[11px] font-semibold text-slate-500">
            SAMPLE HINGLISH SCRIPTS
          </span>
          <div
            role="group"
            aria-label="Sample Hinglish script presets"
            className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2"
          >
            {SCRIPT_PRESETS.map((preset) => {
              const selected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  className={`flex flex-col items-start rounded-lg border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
                    selected
                      ? 'border-teal-600 bg-teal-50/70 text-slate-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <span className="text-sm font-semibold text-slate-900 truncate max-w-full">
                    {preset.title}
                  </span>
                  <span className="mt-0.5 font-mono text-[11px] text-slate-500">
                    {preset.category} · {preset.mode === 'multi' ? '2 Speakers' : '1 Speaker'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 1-Click AI Hinglish Rewrite Shortcuts */}
        {onRewriteScript && (
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-teal-700">
                <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>1-CLICK AI HINGLISH REWRITE</span>
              </span>
              {isRewriting && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-700">
                  <Loader2 className="h-3 w-3 animate-spin text-teal-600" aria-hidden="true" />
                  <span>Rewriting script...</span>
                </span>
              )}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {REWRITE_SHORTCUTS.map((item) => {
                const active = isRewriting && rewritingAction === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isRewriting || !script.trim()}
                    onClick={() => onRewriteScript(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 ${
                      active
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-teal-600 hover:text-teal-700'
                    }`}
                  >
                    {active && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
            {rewriteError && (
              <p role="alert" className="mt-2 text-xs font-medium text-rose-700">
                {rewriteError}
              </p>
            )}
          </div>
        )}

        {/* Textarea */}
        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="hinglish-script-input"
              className="text-sm font-medium text-slate-800"
            >
              Script Text
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onInsertCue(' <breath> ')}
                title="Insert a subtle natural breath pause"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-700 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3 w-3 text-teal-600" aria-hidden="true" />
                <span>+ Breath Cue</span>
              </button>
              {mode === 'multi' && (
                <button
                  type="button"
                  onClick={() => onInsertCue(' |yeah| ')}
                  title="Insert conversational backchannel cue"
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-700 whitespace-nowrap shrink-0"
                >
                  <span>+ Backchannel</span>
                </button>
              )}
            </div>
          </div>

          <textarea
            id="hinglish-script-input"
            rows={11}
            value={script}
            onChange={(e) => onChangeScript(e.target.value)}
            placeholder={
              mode === 'multi'
                ? 'Rohan: Namaste! Aaj hum baat karenge...\nMeera: Bilkul, chaliye shuru karte hain.'
                : 'Type or paste your Hinglish script here...'
            }
            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
          />

          {/* Unboxed tabular metadata strip */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
              <span>{analysis.wordCount} words</span>
              <span aria-hidden="true">·</span>
              <span>
                {analysis.beatCount} {analysis.beatCount === 1 ? 'beat' : 'beats'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-teal-700">
                ~{formatDuration(analysis.estimatedSeconds)} est.
              </span>
            </div>
            <span
              className={`font-mono tabular-nums ${
                analysis.charCount > MAX_SCRIPT_CHARS ? 'font-semibold text-rose-700' : ''
              }`}
            >
              {analysis.charCount.toLocaleString()} / {MAX_SCRIPT_CHARS.toLocaleString()} chars
            </span>
          </div>

          {mode === 'multi' && (
            <p className="mt-2 text-xs text-slate-600">
              Dual-speaker format: prefix each line with speaker name and colon, e.g.{' '}
              <code className="font-mono font-semibold text-teal-700">Rohan: ...</code> and{' '}
              <code className="font-mono font-semibold text-teal-700">Meera: ...</code>
            </p>
          )}
        </div>

        {(onBackToTopic || onNextToVoice) && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
            {onBackToTopic ? (
              <button
                type="button"
                onClick={onBackToTopic}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Topic &amp; Assets</span>
              </button>
            ) : (
              <span />
            )}

            {onNextToVoice && (
              <button
                type="button"
                onClick={onNextToVoice}
                disabled={!analysis.isValid}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <span>Next: Choose Voice &amp; Audio</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </section>

      {/* Right 5 cols: Live Synced Storyboard Beat Cards */}
      <aside
        aria-labelledby="storyboard-beats-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm lg:col-span-5"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <p className="font-mono text-[11px] font-semibold text-teal-700">
              LIVE STORYBOARD SYNC
            </p>
            <h3
              id="storyboard-beats-heading"
              className="mt-1 font-display text-lg font-semibold text-slate-900"
            >
              Synced Scene Beats ({analysis.beats.length})
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Every paragraph becomes one scene in Video Studio. Test any beat before full audio.
            </p>
          </div>
          <Layers className="h-4 w-4 text-teal-600 shrink-0 mt-1" aria-hidden="true" />
        </div>

        {analysis.beats.length === 0 ? (
          <p className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
            Start typing your Hinglish script on the left to generate live scene beats.
          </p>
        ) : (
          <div className="mt-4 max-h-[560px] space-y-3 overflow-y-auto pr-1">
            {analysis.beats.map((beat, idx) => {
              const beatLabel = `Beat ${idx + 1}`;
              const isThisGenerating = isGenerating && generatingLabel === beatLabel;
              const beatWords = beat.trim().split(/\s+/).filter(Boolean).length;
              const estBeatSec = Math.max(2, Math.round(beatWords / 2.4));

              return (
                <motion.div
                  key={`${idx}-${beat.slice(0, 16)}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16, delay: Math.min(idx * 0.03, 0.2) }}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                    <span className="font-semibold text-teal-700">
                      Scene {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-slate-500">
                      {beatWords} words · ~{estBeatSec}s
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-800">{beat}</p>

                  {mode === 'single' && (
                    <div className="mt-3 flex justify-end border-t border-slate-200 pt-2.5">
                      <button
                        type="button"
                        disabled={isGenerating}
                        onClick={() => onAuditionBeat(beat, idx)}
                        aria-label={`Audition ${beatLabel}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-700 disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        <Play className="h-3 w-3 text-teal-600" aria-hidden="true" />
                        <span>{isThisGenerating ? 'Rendering...' : 'Test Beat'}</span>
                      </button>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </aside>
    </div>
  );
}
