'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Loader2,
  Volume2,
  AlertCircle,
  Play,
  Square,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import {
  HINGLISH_STYLE_PRESETS,
  PacingMode,
  RegionalFlavor,
  SynthesisMode,
  VOICE_PROFILES,
  VoiceName,
  VoiceProfile,
} from '@/lib/hinglish-tts';

interface VoiceControlsPanelProps {
  mode: SynthesisMode;
  voiceName: VoiceName;
  secondaryVoiceName: VoiceName;
  styleId: string;
  regionalFlavor: RegionalFlavor;
  pacing: PacingMode;
  expressive: boolean;
  customStyleNote: string;
  isGenerating: boolean;
  errorMessage: string | null;
  hasAudioTake?: boolean;
  onChangeMode: (mode: SynthesisMode) => void;
  onChangeVoice: (voice: VoiceName) => void;
  onChangeSecondaryVoice: (voice: VoiceName) => void;
  onChangeStyleId: (styleId: string) => void;
  onChangeRegionalFlavor: (flavor: RegionalFlavor) => void;
  onChangePacing: (pacing: PacingMode) => void;
  onToggleExpressive: (expressive: boolean) => void;
  onChangeCustomStyleNote: (note: string) => void;
  onGenerateFull: () => void;
  onBackToScript?: () => void;
  onContinueToVideo?: () => void;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function VoiceControlsPanel({
  mode,
  voiceName,
  secondaryVoiceName,
  styleId,
  regionalFlavor,
  pacing,
  expressive,
  customStyleNote,
  isGenerating,
  errorMessage,
  hasAudioTake = false,
  onChangeMode,
  onChangeVoice,
  onChangeSecondaryVoice,
  onChangeStyleId,
  onChangeRegionalFlavor,
  onChangePacing,
  onToggleExpressive,
  onChangeCustomStyleNote,
  onGenerateFull,
  onBackToScript,
  onContinueToVideo,
}: VoiceControlsPanelProps) {
  const [loadingPreviewVoice, setLoadingPreviewVoice] = useState<VoiceName | null>(null);
  const [playingPreviewVoice, setPlayingPreviewVoice] = useState<VoiceName | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewCacheRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    const cache = previewCacheRef.current;
    return () => {
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, []);

  const stopPreviewAudio = () => {
    const el = previewAudioRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
    setPlayingPreviewVoice(null);
  };

  const handlePreviewVoice = async (profile: VoiceProfile) => {
    setPreviewError(null);

    if (playingPreviewVoice === profile.id) {
      stopPreviewAudio();
      return;
    }

    stopPreviewAudio();
    const cacheKey = `${profile.id}:${styleId}:${regionalFlavor}:${pacing}`;
    const cachedUrl = previewCacheRef.current.get(cacheKey);

    const playUrl = async (url: string) => {
      const el = previewAudioRef.current;
      if (!el) return;
      if (el.src !== url) {
        el.src = url;
        el.load();
      }
      try {
        await el.play();
        setPlayingPreviewVoice(profile.id);
      } catch {
        setPlayingPreviewVoice(null);
      }
    };

    if (cachedUrl) {
      await playUrl(cachedUrl);
      return;
    }

    setLoadingPreviewVoice(profile.id);
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: profile.sampleLine,
          mode: 'single',
          voiceName: profile.id,
          styleId,
          regionalFlavor,
          pacing,
          expressive: false,
        }),
      });
      const data = (await res.json()) as {
        audioBase64?: string;
        mimeType?: string;
        error?: string;
      };
      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || `Unable to preview ${profile.label}.`);
      }

      const bytes = base64ToUint8Array(data.audioBase64);
      const blob = new Blob([bytes.buffer as ArrayBuffer], {
        type: data.mimeType || 'audio/wav',
      });
      const url = URL.createObjectURL(blob);
      previewCacheRef.current.set(cacheKey, url);
      await playUrl(url);
    } catch (err: unknown) {
      setPreviewError(
        err instanceof Error ? err.message : `Unable to preview ${profile.label} voice.`
      );
    } finally {
      setLoadingPreviewVoice(null);
    }
  };

  const secondaryProfile =
    VOICE_PROFILES.find((v) => v.id === secondaryVoiceName) ?? VOICE_PROFILES[3];

  return (
    <section
      id="voice-lab"
      aria-labelledby="voice-lab-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
    >
      <audio
        ref={previewAudioRef}
        onEnded={() => setPlayingPreviewVoice(null)}
        onPause={() => setPlayingPreviewVoice(null)}
        className="hidden"
      />

      <div className="border-b border-slate-200 pb-4">
        <p className="font-mono text-[11px] font-semibold text-teal-700">
          STEP 03 · VOICE AUDITION &amp; SYNTHESIS
        </p>
        <h2
          id="voice-lab-heading"
          className="mt-1 font-display text-lg font-semibold text-slate-900"
        >
          Voice Preview &amp; Hinglish Audio
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Listen to each voice sample before generating your full script audio.
        </p>
      </div>

      {/* Speaker Mode Segmented Toggle */}
      <div className="mt-5">
        <span className="block text-xs font-medium text-slate-600">Speaker Mode</span>
        <div
          role="group"
          aria-label="Speaker mode"
          className="mt-2 grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
        >
          <button
            type="button"
            onClick={() => onChangeMode('single')}
            className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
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
            className={`rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'multi'
                ? 'bg-teal-600 text-white font-semibold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Dual Speaker
          </button>
        </div>
      </div>

      {/* Primary Voice Selection with Per-Voice Play Preview */}
      <div className="mt-4">
        <div className="flex items-center justify-between gap-2">
          <span className="block text-xs font-medium text-slate-600">
            {mode === 'multi' ? 'Speaker 1 Voice' : 'Voice Persona'}
          </span>
          <span className="text-[11px] text-slate-500">Click Play to audition voice</span>
        </div>
        <div className="mt-2 space-y-2">
          {VOICE_PROFILES.map((profile) => {
            const active = voiceName === profile.id;
            const isThisLoading = loadingPreviewVoice === profile.id;
            const isThisPlaying = playingPreviewVoice === profile.id;
            return (
              <div
                key={profile.id}
                className={`flex items-center justify-between gap-2.5 rounded-lg border px-3 py-2.5 transition-colors ${
                  active
                    ? 'border-teal-600 bg-teal-50/70'
                    : 'border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onChangeVoice(profile.id)}
                  aria-pressed={active}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
                >
                  <span
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 shrink-0 rounded-full border ${
                      active
                        ? 'border-4 border-teal-600 bg-white'
                        : 'border-slate-400 bg-white'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-slate-900">{profile.label}</span>
                      <span className="text-xs text-slate-500">· {profile.gender}</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-600">{profile.timbre}</p>
                    {active && (
                      <p className="mt-1 truncate text-[11px] italic text-teal-800">
                        &ldquo;{profile.sampleLine}&rdquo;
                      </p>
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => void handlePreviewVoice(profile)}
                  disabled={isThisLoading}
                  aria-label={
                    isThisPlaying
                      ? `Stop ${profile.label} voice preview`
                      : `Preview ${profile.label} voice`
                  }
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isThisPlaying
                      ? 'border-teal-600 bg-teal-600 text-white font-semibold'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-teal-600 hover:text-teal-700'
                  } disabled:opacity-60`}
                >
                  {isThisLoading ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      <span>Loading</span>
                    </>
                  ) : isThisPlaying ? (
                    <>
                      <span className="flex h-3 items-end gap-[2px]" aria-hidden="true">
                        {[0.5, 1, 0.65].map((h, barIdx) => (
                          <motion.span
                            key={barIdx}
                            className="w-[2px] origin-bottom bg-white"
                            style={{ height: '10px' }}
                            animate={{ scaleY: [h * 0.4, h, h * 0.35] }}
                            transition={{
                              duration: 0.45 + barIdx * 0.1,
                              repeat: Infinity,
                              repeatType: 'reverse',
                            }}
                          />
                        ))}
                      </span>
                      <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3 text-teal-600" aria-hidden="true" />
                      <span>Play</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Secondary Voice for Dual Speaker */}
      {mode === 'multi' && (
        <div className="mt-4">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="secondary-voice-select"
              className="block text-xs font-medium text-slate-600"
            >
              Speaker 2 Voice
            </label>
            <button
              type="button"
              onClick={() => void handlePreviewVoice(secondaryProfile)}
              disabled={loadingPreviewVoice === secondaryProfile.id}
              aria-label={`Preview Speaker 2 ${secondaryProfile.label} voice`}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline whitespace-nowrap shrink-0"
            >
              <Play className="h-3 w-3" aria-hidden="true" />
              <span>
                {playingPreviewVoice === secondaryProfile.id
                  ? 'Playing...'
                  : `Play ${secondaryProfile.label}`}
              </span>
            </button>
          </div>
          <select
            id="secondary-voice-select"
            value={secondaryVoiceName}
            onChange={(e) => onChangeSecondaryVoice(e.target.value as VoiceName)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          >
            {VOICE_PROFILES.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.label} ({profile.gender} · {profile.timbre})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Hinglish Delivery Style */}
      <div className="mt-4">
        <label
          htmlFor="hinglish-style-select"
          className="block text-xs font-medium text-slate-600"
        >
          Delivery Style
        </label>
        <select
          id="hinglish-style-select"
          value={styleId}
          onChange={(e) => onChangeStyleId(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
        >
          {HINGLISH_STYLE_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.label}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-slate-500">
          {HINGLISH_STYLE_PRESETS.find((p) => p.id === styleId)?.description}
        </p>
      </div>

      {/* Regional Hinglish Flavor & Pacing */}
      <div className="mt-4 space-y-3.5">
        <div>
          <span className="block text-xs font-medium text-slate-600">
            Regional Inflection
          </span>
          <div
            role="group"
            aria-label="Regional Hinglish inflection"
            className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
          >
            {(
              [
                { id: 'pan-india', label: 'Pan-India' },
                { id: 'mumbai', label: 'Mumbai' },
                { id: 'delhi', label: 'Delhi' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeRegionalFlavor(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  regionalFlavor === item.id
                    ? 'bg-teal-600 text-white font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-600">Pacing</span>
          <div
            role="group"
            aria-label="Speaking pace"
            className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
          >
            {(
              [
                { id: 'measured', label: 'Measured' },
                { id: 'natural', label: 'Natural' },
                { id: 'punchy', label: 'Punchy' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangePacing(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  pacing === item.id
                    ? 'bg-teal-600 text-white font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Expressive Mode Toggle & Custom Direction */}
      <div className="mt-4 border-t border-slate-200 pt-4">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={expressive || mode === 'multi'}
            disabled={mode === 'multi'}
            onChange={(e) => onToggleExpressive(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 bg-white accent-teal-600"
          />
          <span>
            <span className="block text-sm font-medium text-slate-900">
              Expressive Voice Design
            </span>
            <span className="block text-xs text-slate-600">
              Enables vocal cues like &lt;breath&gt;, |yeah|, and richer intonation control.
            </span>
          </span>
        </label>

        <div className="mt-3.5">
          <label
            htmlFor="custom-direction-input"
            className="block text-xs font-medium text-slate-600"
          >
            Custom Accent or Pause Direction (Optional)
          </label>
          <input
            id="custom-direction-input"
            type="text"
            value={customStyleNote}
            onChange={(e) => onChangeCustomStyleNote(e.target.value)}
            placeholder="e.g. Dramatic pause after 'Ruko.', emphasize '447 ka ghata'"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
          />
        </div>
      </div>

      {(errorMessage || previewError) && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{errorMessage || previewError}</span>
        </div>
      )}

      {/* Primary Generate CTA */}
      <button
        type="button"
        onClick={onGenerateFull}
        disabled={isGenerating}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
      >
        {isGenerating ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Synthesizing Full Script Audio...</span>
          </>
        ) : (
          <>
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            <span>Generate Audio for Script</span>
          </>
        )}
      </button>

      {/* Step Navigation Row */}
      {(onBackToScript || onContinueToVideo) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
          {onBackToScript ? (
            <button
              type="button"
              onClick={onBackToScript}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit Script</span>
            </button>
          ) : (
            <span />
          )}

          {onContinueToVideo && (
            <button
              type="button"
              onClick={onContinueToVideo}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                hasAudioTake
                  ? 'bg-slate-900 text-white hover:bg-slate-800'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-teal-600 hover:text-teal-700'
              }`}
            >
              <span>{hasAudioTake ? 'Generate Video' : 'Open Video Studio'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
