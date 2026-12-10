'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Sparkles,
  FileText,
  Film,
  Upload,
  Sliders,
  Download,
  Code2,
  Layers,
  Mic,
  Play,
  Pause,
  Square,
  Loader2,
  Captions,
  ChevronDown,
  Users,
} from 'lucide-react';
import {
  HINGLISH_STYLE_PRESETS,
  TOPIC_STARTER_IDEAS,
  VOICE_PROFILES,
} from '@/lib/hinglish-tts';
import type { AspectRatio } from '@/lib/video-editor';
import type { StudioStep } from './HeaderBar';
import {
  BentoHoverCard,
  InfiniteScriptMarquee,
  MarqueeTemplateItem,
  SpotlightBeam,
  StudioGridBackdrop,
} from './ui/AceternityPrimitives';

export interface StudioLaunchSeed {
  topic?: string;
  durationSeconds?: 15 | 30 | 45 | 60;
  aspectRatio?: AspectRatio;
}

interface HomeOverviewProps {
  onLaunchStudio: (step: StudioStep, seed?: StudioLaunchSeed) => void;
}

interface DetailedStepSpec {
  number: string;
  step: StudioStep;
  shortLabel: string;
  title: string;
  summary: string;
  inputSpec: string;
  outputSpec: string;
  actionLabel: string;
  stageCaption: string;
  sampleLines: string[];
}

const DETAILED_STEPS: DetailedStepSpec[] = [
  {
    number: '01.',
    step: 1,
    shortLabel: 'Topic & Assets',
    title: 'Topic Idea & Visual Media Vault',
    summary:
      'Enter your video topic, select duration (15s–60s) and speaker format, attach local MP4/WebM clips or JPG/PNG slides, and mark your brand logo for corner watermarking.',
    inputSpec: 'Topic prompt + MP4/WebM/MOV clips + JPG/PNG + facts',
    outputSpec: 'Structured brief + Resource Vault ready for script & video',
    actionLabel: 'Start Step 1: Topic & Assets',
    stageCaption: 'Topic Brief · Media Vault · Fact Grounding',
    sampleLines: [
      'Topic: Explain why 10 COD orders at ₹499 lose ₹447 when 3 orders return (RTO).',
      'Assets: product-unboxing.mp4 · calc-chart.png · brand-mark.png [Watermark]',
      'Facts: Product ₹180 · Shipping ₹70 · Ads ₹150 · 30% COD RTO',
    ],
  },
  {
    number: '02.',
    step: 2,
    shortLabel: 'Script & Beats',
    title: 'AI Hinglish Script & Storyboard Beats',
    summary:
      'Edit natural Romanized Hinglish split by blank lines into visual story beats—each paragraph becomes one timed scene. Use 1-click AI rewrites, insert <breath> pauses, or audition individual beats.',
    inputSpec: 'Topic + duration + tone preset + factual notes',
    outputSpec: 'Beat-segmented Hinglish script with live scene timing',
    actionLabel: 'Open Step 2: Script Editor',
    stageCaption: 'Beat 01 → Beat 06 · 1:1 Video Timeline Sync',
    sampleLines: [
      'Beat 01: Das order aaye. Khush ho gaye? Ruko. Hisaab dekho.',
      'Beat 02: Ek order, 499 ka. Product 180. Shipping 70. Ads 150. <breath>',
      'Beat 03: Ab das mein se teen COD order wapas aa gaye...',
    ],
  },
  {
    number: '03.',
    step: 3,
    shortLabel: 'Voice & Audio',
    title: 'Voice Audition & 24 kHz Hinglish Audio',
    summary:
      'Preview all 5 Indian voice personas with dedicated Play buttons before rendering your full track. Fine-tune Pan-India, Mumbai, or Delhi inflection and export uncompressed 24 kHz WAV audio.',
    inputSpec: 'Edited Hinglish script + Voice persona + Regional inflection',
    outputSpec: '24 kHz 16-bit mono WAV + peak waveform + take history',
    actionLabel: 'Open Step 3: Voice & Audio',
    stageCaption: '5 Indian Voices · Play Sample · 24 kHz PCM WAV',
    sampleLines: [
      'Voice: Aarav (Male · Deep & Authoritative) — Sample ready',
      'Style: D2C Reel Hook · Cadence: Pan-India · Pace: Natural',
      'Master WAV: 24,000 Hz · 16-bit Mono · Real peak waveform synced',
    ],
  },
  {
    number: '04.',
    step: 4,
    shortLabel: 'Video Studio',
    title: 'Multi-Track Video Studio & Export',
    summary:
      'Your generated audio locks scene timings and word-by-word highlighted Hinglish captions. Add/duplicate scenes, mix auto-ducked BGM, set corner logo placement, and export .MP4, .WEBM, or .SRT directly in browser.',
    inputSpec: 'Script beats + 24 kHz WAV + clips/images/BGM',
    outputSpec: '30 fps synced .MP4 / .WEBM video + .SRT / .VTT subtitles',
    actionLabel: 'Open Step 4: Video Studio',
    stageCaption: '9:16 / 16:9 / 1:1 · Word Captions · Browser Export',
    sampleLines: [
      'Format: 9:16 Vertical Reel (540×960) · 30 fps · Light / Dark / Teal',
      'Scene 01 (0.0s–5.8s): product-unboxing.mp4 + Corner Logo',
      'Export: Combined Canvas + Voice + Auto-Ducked BGM → .MP4 / .WEBM',
    ],
  },
];

const MARQUEE_TEMPLATES: MarqueeTemplateItem[] = [
  {
    id: 'd2c-rto',
    category: 'D2C Founders',
    title: 'COD RTO Profit Reality Check',
    hinglishLine:
      'Das order aaye. Khush ho gaye? Ruko. Asli hisaab dekho—teen COD return par 447 ka ghata!',
    voice: 'Aarav',
    format: '9:16 Reel',
    durationSeconds: 45,
    topicSeed:
      'Explain why 10 COD orders at 499 still lose money when 3 orders return (RTO), and pitch the Online Dukaan ebook.',
  },
  {
    id: 'saas-launch',
    category: 'SaaS & Apps',
    title: 'Product Launch Demo Hook',
    hinglishLine:
      'Naya AI workflow launch karne mein hafta lagta tha. Ab sirf ek prompt daalo aur 60 second mein reel ready.',
    voice: 'Kabir',
    format: '16:9 Wide',
    durationSeconds: 30,
    topicSeed:
      'Introduce a fast AI workflow app for Indian founders that replaces manual spreadsheet reporting in 60 seconds.',
  },
  {
    id: 'podcast-duet',
    category: 'Dual Podcast',
    title: 'Founder vs Marketer Debate',
    hinglishLine:
      'Rohan: Prepaid orders badhane ka best tareeka kya hai? Meera: Simple—checkout par UPI discount dikhao.',
    voice: 'Aarav & Ananya',
    format: '1:1 Square',
    durationSeconds: 45,
    topicSeed:
      'Two founders debate COD vs Prepaid checkout incentives for Indian e-commerce stores.',
  },
  {
    id: 'edtech-finance',
    category: 'Finance & EdTech',
    title: 'SIP Compounding Explainer',
    hinglishLine:
      'Mahine ke sirf 5,000 rupaye se shuru karo. Step-by-step dekho 15 saal mein compounding kaise kaam karti hai.',
    voice: 'Vikram',
    format: '9:16 Reel',
    durationSeconds: 60,
    topicSeed:
      'Explain how a ₹5,000 monthly SIP compounds over 15 years in simple conversational Hinglish.',
  },
  {
    id: 'festive-drop',
    category: 'E-Commerce Promo',
    title: 'Festive Flash Sale Reel',
    hinglishLine:
      'Sirf aaj raat 12 baje tak! Flat 30% off aur free express shipping—stock khatam hone se pehle order karo.',
    voice: 'Meera',
    format: '9:16 Reel',
    durationSeconds: 15,
    topicSeed:
      'High-energy 15-second festive sale announcement with 30% off and free shipping CTA.',
  },
];

const TECHNICAL_SPECS = [
  { label: 'Video Aspect Ratios', value: '9:16 (540×960) · 16:9 (960×540) · 1:1 (720×720)' },
  { label: 'Uploaded Media Types', value: 'MP4, WebM, MOV clips · JPG, PNG slides & corner logo' },
  { label: 'Audio Output Format', value: '24,000 Hz · 16-bit Mono PCM WAV · Real peak waveform' },
  { label: 'Video Render Engine', value: 'Browser HTML5 Canvas 30 fps + WebCodecs .MP4 / .WEBM' },
  { label: 'Subtitle & BGM Track', value: '.SRT / .VTT export · Built-in & custom BGM with auto-ducking' },
  { label: 'Open-Source Deployment', value: 'MIT License · localhost:3000 & studio.bravesyntax.com' },
];

const VOICE_WAVE_SIGNATURES: Record<string, number[]> = {
  Fenrir: [0.45, 0.9, 0.72, 1.0, 0.6, 0.85, 0.4, 0.78, 0.92, 0.55, 0.7, 0.42],
  Puck: [0.7, 0.55, 0.95, 0.82, 0.48, 0.9, 0.76, 0.52, 0.88, 0.66, 0.94, 0.6],
  Charon: [0.35, 0.62, 0.8, 0.54, 0.74, 0.6, 0.86, 0.48, 0.68, 0.52, 0.76, 0.44],
  Kore: [0.5, 0.84, 0.64, 0.92, 0.72, 0.46, 0.82, 0.68, 0.9, 0.56, 0.78, 0.48],
  Zephyr: [0.62, 0.92, 0.54, 0.78, 0.96, 0.64, 0.48, 0.88, 0.7, 0.84, 0.58, 0.74],
};

const FAQ_ITEMS = [
  {
    q: 'How does BraveStudio write natural Hinglish instead of literal translations?',
    a: 'BraveStudio prompts Gemini specifically for Romanized conversational Hindi blended with authentic Indian business and creator terms (like hisaab, ads ka kharcha, ghata, aur ROI). Every blank line automatically segments into a timed video scene beat.',
  },
  {
    q: 'Can I listen to voices before generating audio for the entire script?',
    a: 'Yes. Both here on the overview and inside Step 3 (Voice & Audio Lab), every Indian voice persona has its own dedicated Play / Stop sample button so you can audition tone, regional cadence, and speed before rendering your full 24 kHz WAV.',
  },
  {
    q: 'Can I add my own product videos, screenshots, BGM, and brand logo?',
    a: 'Yes. Upload local MP4, WebM, MOV clips and JPG/PNG slides, pin a logo to any corner of your video frame, and add built-in or custom MP3/WAV background music with automatic ducking under your voiceover.',
  },
  {
    q: 'Where does video rendering happen—are there cloud queues or watermarks?',
    a: 'Rendering happens 100% locally in your browser using HTML5 Canvas at 30 fps with WebCodecs .MP4 / MediaRecorder .WEBM export. There are zero render queues, zero forced platform watermarks, and instant .SRT / .VTT subtitle downloads.',
  },
  {
    q: 'How can I run BraveStudio locally on my PC or deploy it to my own domain?',
    a: 'BraveStudio is MIT open-source Next.js App Router code. Clone the repo, add GEMINI_API_KEY in .env.local (kept server-side in Route Handlers), and run npm install && npm run dev for localhost:3000 or deploy with the included Dockerfile.',
  },
];

const HERO_LIVE_BEATS = [
  {
    id: '01 Hook',
    line1: 'Das order aaye.',
    line2: 'Asli hisaab dekho.',
    voiceNote: 'Aarav · Pan-India · 00:00–00:08',
  },
  {
    id: '02 Math',
    line1: 'Order ₹499 ka.',
    line2: 'Ads ₹150 + Pack ₹90.',
    voiceNote: 'Aarav · Breakdown · 00:08–00:18',
  },
  {
    id: '03 RTO',
    line1: 'Teen COD return?',
    line2: 'Seedha -₹447 loss.',
    voiceNote: 'Aarav · Reality Check · 00:18–00:31',
  },
  {
    id: '04 CTA',
    line1: 'Prepaid badhao!',
    line2: 'Online Dukaan padho.',
    voiceNote: 'Aarav · Action CTA · 00:31–00:45',
  },
];

function StageUiMockup({ step }: { step: StudioStep }) {
  if (step === 1) {
    return (
      <div className="flex h-full flex-col justify-between bg-slate-50 p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <span className="font-mono text-[11px] font-semibold text-teal-700">
            STEP 01 · PROMPT &amp; MEDIA VAULT
          </span>
          <span className="font-mono text-[11px] text-slate-500">3 assets attached</span>
        </div>

        <div className="my-4 space-y-3">
          <div className="rounded-lg border border-slate-200 bg-white p-3.5">
            <p className="font-mono text-[10px] text-slate-500">TOPIC BRIEF · 45S · D2C REEL</p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-800">
              Explain why 10 COD orders at ₹499 lose ₹447 when 3 orders return (RTO), and pitch
              the Online Dukaan guide.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-lg border border-teal-200 bg-teal-50/70 p-2.5">
              <div className="flex h-12 items-center justify-center rounded bg-white text-teal-700 border border-teal-100">
                <Film className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="mt-2 truncate font-mono text-[10px] text-slate-800">unboxing.mp4</p>
              <p className="font-mono text-[10px] text-teal-700">Video · Scene 01</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <div className="flex h-12 items-center justify-center rounded bg-slate-50 text-amber-600 border border-slate-200">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="mt-2 truncate font-mono text-[10px] text-slate-800">profit-math.png</p>
              <p className="font-mono text-[10px] text-slate-500">Slide · Scene 02</p>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5">
              <div className="flex h-12 items-center justify-center rounded bg-white text-amber-600 border border-amber-100">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="mt-2 truncate font-mono text-[10px] text-slate-800">brand-mark.png</p>
              <p className="font-mono text-[10px] text-amber-700">Corner Logo</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 font-mono text-[11px] text-slate-500">
          <span>Facts: Product ₹180 · Ads ₹150 · 30% RTO</span>
          <span className="font-semibold text-teal-700">Ready → Step 02</span>
        </div>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="flex h-full flex-col justify-between bg-slate-50 p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <span className="font-mono text-[11px] font-semibold text-teal-700">
            STEP 02 · HINGLISH BEATS → SCENES
          </span>
          <span className="font-mono text-[11px] text-slate-500">6 beats · ~41s</span>
        </div>

        <div className="my-4 space-y-2.5">
          {[
            {
              beat: 'Scene 01',
              time: '00:00 → 00:05',
              line: 'Das order aaye. Khush ho gaye? Ruko. Hisaab dekho.',
            },
            {
              beat: 'Scene 02',
              time: '00:05 → 00:14',
              line: 'Ek order 499 ka. Product 180. Shipping 70. Ads 150. <breath>',
            },
            {
              beat: 'Scene 03',
              time: '00:14 → 00:22',
              line: 'Ab das mein se teen COD order wapas aa gaye...',
            },
          ].map((item, idx) => (
            <div
              key={item.beat}
              className={`rounded-lg border p-3 ${
                idx === 0
                  ? 'border-teal-300 bg-teal-50/70'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                <span className={idx === 0 ? 'font-semibold text-teal-700' : 'text-slate-500'}>
                  {item.beat} · {item.time}
                </span>
                <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-slate-700">
                  <Play className="h-2.5 w-2.5 text-teal-600" aria-hidden="true" />
                  Test Beat
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-800">{item.line}</p>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 pt-3 font-mono text-[11px] text-slate-500">
          <span>Blank line splits next scene automatically</span>
          <span className="font-semibold text-teal-700">1:1 Video Sync</span>
        </div>
      </div>
    );
  }

  if (step === 3) {
    return (
      <div className="flex h-full flex-col justify-between bg-slate-50 p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <span className="font-mono text-[11px] font-semibold text-teal-700">
            STEP 03 · VOICE AUDITION &amp; 24 kHz WAV
          </span>
          <span className="font-mono text-[11px] text-slate-500">Pan-India · Natural</span>
        </div>

        <div className="my-4 space-y-2">
          {VOICE_PROFILES.slice(0, 3).map((voice, idx) => (
            <div
              key={voice.id}
              className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 ${
                idx === 0
                  ? 'border-teal-300 bg-teal-50/70'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900">
                  {voice.label}{' '}
                  <span className="font-normal text-slate-500">· {voice.timbre}</span>
                </p>
                <p className="mt-0.5 truncate text-[11px] text-slate-500">{voice.bestFor}</p>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-mono text-[10px] font-medium shrink-0 ${
                  idx === 0
                    ? 'bg-teal-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                <Play className="h-2.5 w-2.5" aria-hidden="true" />
                {idx === 0 ? 'Previewed' : 'Play'}
              </span>
            </div>
          ))}

          <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3">
            <div className="flex items-center justify-between font-mono text-[10px] text-slate-500">
              <span>MASTER WAVEFORM · 24 kHz MONO WAV</span>
              <span className="font-semibold text-teal-700">00:18 / 00:41</span>
            </div>
            <div className="mt-2.5 flex h-10 items-center gap-[3px]">
              {[
                0.35, 0.72, 0.9, 0.55, 0.84, 0.42, 0.95, 0.65, 0.78, 0.48, 0.88, 0.62, 0.92,
                0.5, 0.76, 0.4, 0.85, 0.7, 0.45, 0.8, 0.6, 0.52, 0.74, 0.38,
              ].map((h, i) => (
                <span
                  key={i}
                  style={{ height: `${Math.round(h * 100)}%` }}
                  className={`flex-1 rounded-xs ${i < 12 ? 'bg-teal-600' : 'bg-slate-200'}`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 pt-3 font-mono text-[11px] text-slate-500">
          <span>Compare takes side by side</span>
          <span className="font-semibold text-teal-700">Download .WAV</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col justify-between bg-slate-50 p-5 sm:p-6">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <span className="font-mono text-[11px] font-semibold text-teal-700">
          STEP 04 · NLE MULTI-TRACK COMPOSER
        </span>
        <span className="font-mono text-[11px] text-slate-500">9:16 · 30 fps · Browser Export</span>
      </div>

      <div className="my-4 space-y-3">
        <div className="grid grid-cols-12 gap-3 rounded-lg border border-slate-200 bg-white p-3">
          <div className="col-span-5 flex items-center justify-center rounded border border-slate-200 bg-slate-100 py-4">
            <div className="flex h-24 w-14 flex-col justify-between rounded border border-teal-600/40 bg-white p-1.5 text-center shadow-xs">
              <span className="font-mono text-[7px] font-semibold text-teal-700">9:16 REEL</span>
              <span className="text-[9px] font-bold leading-tight text-slate-900">
                Das order <span className="text-teal-700">aaye.</span>
              </span>
              <span className="h-1 w-full rounded bg-teal-600" />
            </div>
          </div>
          <div className="col-span-7 flex flex-col justify-between py-1">
            <div>
              <p className="font-mono text-[10px] font-semibold text-amber-700">
                ACTIVE SCENE 01 / 06
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-900">
                Word-Synced Hinglish Captions
              </p>
              <p className="mt-1 text-[11px] text-slate-600">
                Canvas frames lock automatically to your 24 kHz WAV duration.
              </p>
            </div>
            <div className="flex items-center gap-2 font-mono text-[10px] text-slate-600">
              <span className="rounded border border-teal-300 bg-teal-50 px-1.5 py-0.5 font-semibold text-teal-700">
                9:16
              </span>
              <span className="rounded border border-slate-200 px-1.5 py-0.5">16:9</span>
              <span className="rounded border border-slate-200 px-1.5 py-0.5">1:1</span>
            </div>
          </div>
        </div>

        <div className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-[10px]">
          <div className="flex items-center gap-2">
            <span className="w-14 shrink-0 text-slate-500">VIDEO</span>
            <div className="grid flex-1 grid-cols-4 gap-1">
              <span className="truncate rounded border border-teal-300 bg-teal-50 px-1.5 py-1 font-semibold text-teal-800">
                01 Clip
              </span>
              <span className="truncate rounded bg-slate-100 px-1.5 py-1 text-slate-700">
                02 Chart
              </span>
              <span className="truncate rounded bg-slate-100 px-1.5 py-1 text-slate-700">
                03 Slide
              </span>
              <span className="truncate rounded bg-slate-100 px-1.5 py-1 text-slate-700">
                04 CTA
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-14 shrink-0 text-slate-500">AUDIO</span>
            <div className="flex h-5 flex-1 items-center rounded border border-teal-200 bg-teal-50/70 px-2 text-teal-800">
              24 kHz Hinglish Master WAV + BGM (00:41)
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-14 shrink-0 text-slate-500">TEXT</span>
            <div className="flex h-5 flex-1 items-center rounded border border-amber-200 bg-amber-50/80 px-2 text-amber-900">
              Word-by-Word Hinglish Subtitles + Corner Logo
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-200 pt-3 font-mono text-[11px] text-slate-500">
        <span>Zero cloud render queue</span>
        <span className="font-semibold text-teal-700">Export .MP4 / .WEBM / .SRT</span>
      </div>
    </div>
  );
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function HomeOverview({ onLaunchStudio }: HomeOverviewProps) {
  const [activeShowcaseStep, setActiveShowcaseStep] = useState<StudioStep>(1);
  const [heroPrompt, setHeroPrompt] = useState<string>(
    'Explain why 10 COD orders at 499 still lose money when 3 orders return (RTO), and pitch the Online Dukaan ebook.'
  );
  const [heroDuration, setHeroDuration] = useState<15 | 30 | 45 | 60>(45);
  const [heroAspectRatio, setHeroAspectRatio] = useState<AspectRatio>('9:16');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const [heroBeatPlaying, setHeroBeatPlaying] = useState<boolean>(false);
  const [heroBeatIndex, setHeroBeatIndex] = useState<number>(0);

  const [loadingVoiceId, setLoadingVoiceId] = useState<string | null>(null);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [voicePreviewError, setVoicePreviewError] = useState<string | null>(null);
  const voiceCacheRef = useRef<Map<string, string>>(new Map());
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!heroBeatPlaying) return;
    const interval = window.setInterval(() => {
      setHeroBeatIndex((prev) => (prev + 1) % HERO_LIVE_BEATS.length);
    }, 1750);
    return () => window.clearInterval(interval);
  }, [heroBeatPlaying]);

  useEffect(() => {
    const cache = voiceCacheRef.current;
    return () => {
      if (voiceAudioRef.current) {
        voiceAudioRef.current.pause();
        voiceAudioRef.current = null;
      }
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, []);

  const stopVoiceSample = () => {
    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      voiceAudioRef.current.currentTime = 0;
    }
    setPlayingVoiceId(null);
  };

  const handlePlayHomeVoiceSample = async (voiceId: string, sampleLine: string) => {
    setVoicePreviewError(null);

    if (playingVoiceId === voiceId) {
      stopVoiceSample();
      return;
    }

    stopVoiceSample();

    try {
      let audioUrl = voiceCacheRef.current.get(voiceId);
      if (!audioUrl) {
        setLoadingVoiceId(voiceId);
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: sampleLine,
            mode: 'single',
            voiceName: voiceId,
            styleId: 'd2c-hook',
            regionalFlavor: 'pan-india',
            pacing: 'natural',
          }),
        });
        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
          error?: string;
        };
        if (!res.ok || !data.audioBase64) {
          throw new Error(data.error || 'Unable to preview voice sample.');
        }

        const bytes = base64ToBytes(data.audioBase64);
        const blob = new Blob([bytes.buffer as ArrayBuffer], {
          type: data.mimeType || 'audio/wav',
        });
        audioUrl = URL.createObjectURL(blob);
        voiceCacheRef.current.set(voiceId, audioUrl);
      }

      const audio = new Audio(audioUrl);
      voiceAudioRef.current = audio;
      audio.onended = () => setPlayingVoiceId(null);
      audio.onerror = () => {
        setPlayingVoiceId(null);
        setVoicePreviewError('Unable to play generated voice sample.');
      };
      setPlayingVoiceId(voiceId);
      await audio.play();
    } catch (err: unknown) {
      setPlayingVoiceId(null);
      setVoicePreviewError(
        err instanceof Error ? err.message : 'Unable to audition voice right now.'
      );
    } finally {
      setLoadingVoiceId(null);
    }
  };

  const activeShowcase =
    DETAILED_STEPS.find((s) => s.step === activeShowcaseStep) ?? DETAILED_STEPS[0];

  const handleHeroLaunch = () => {
    onLaunchStudio(1, {
      topic: heroPrompt.trim() || undefined,
      durationSeconds: heroDuration,
      aspectRatio: heroAspectRatio,
    });
  };

  const handleSelectMarqueeTemplate = (item: MarqueeTemplateItem) => {
    const ratio: AspectRatio = item.format.includes('16:9')
      ? '16:9'
      : item.format.includes('1:1')
        ? '1:1'
        : '9:16';
    onLaunchStudio(1, {
      topic: item.topicSeed,
      durationSeconds: item.durationSeconds,
      aspectRatio: ratio,
    });
  };

  return (
    <div className="relative overflow-x-clip">
      {/* 1. DAYLIGHT EDITORIAL HERO + INTERACTIVE STUDIO LAUNCHER */}
      <section className="relative border-b border-slate-200 bg-white pt-10 pb-16 sm:pt-14 lg:pt-16">
        <StudioGridBackdrop />
        <SpotlightBeam />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto max-w-3xl text-center"
          >
            <p className="font-mono text-xs font-semibold tracking-wider text-teal-700 uppercase">
              BraveStudio · Open-Source Hinglish Video Studio · studio.bravesyntax.com
            </p>
            <h1 className="mt-3.5 font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.5rem] text-balance leading-[1.06]">
              Prompt to Hinglish script, voiceover, and synced video.
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Built for Indian creators, D2C founders, and educators. Go step by step from a raw
              idea and uploaded clips to auditioned Indian voiceovers, word-synced captions, and
              browser-rendered reels.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
              <button
                type="button"
                onClick={handleHeroLaunch}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Start Creating Free</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <a
                href="#workflow"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
              >
                <span>Explore 4-Step Workflow</span>
              </a>
            </div>
          </motion.div>

          {/* Elevated Light Workspace Launcher Window */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-11 max-w-6xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" aria-hidden="true" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" aria-hidden="true" />
                <span className="h-2.5 w-2.5 rounded-full bg-teal-600" aria-hidden="true" />
                <span className="ml-2 font-mono text-xs text-slate-600">
                  studio.bravesyntax.com — Workspace Launcher
                </span>
              </div>
              <span className="font-mono text-[11px] font-semibold text-teal-700">
                {heroAspectRatio} · {heroDuration}s · 24 kHz WAV Sync
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left 6 cols: Interactive Prompt Studio */}
              <div className="border-b border-slate-200 p-5 sm:p-6 lg:col-span-6 lg:border-r lg:border-b-0">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="hero-prompt-input"
                    className="font-mono text-[11px] font-semibold uppercase tracking-wider text-teal-700"
                  >
                    Quick Start Prompt
                  </label>
                  <span className="font-mono text-[11px] text-slate-500">01 Topic → 04 Reel</span>
                </div>

                <textarea
                  id="hero-prompt-input"
                  rows={4}
                  value={heroPrompt}
                  onChange={(e) => setHeroPrompt(e.target.value)}
                  placeholder="Describe your video topic in Hindi or English..."
                  className="mt-2.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                />

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {TOPIC_STARTER_IDEAS.map((idea) => (
                    <button
                      key={idea.id}
                      type="button"
                      onClick={() => {
                        setHeroPrompt(idea.topic);
                        setHeroDuration(idea.durationSeconds);
                      }}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-teal-500 hover:bg-teal-50 hover:text-teal-800"
                    >
                      {idea.title}
                    </button>
                  ))}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                  <div>
                    <span className="block font-mono text-[10px] font-medium text-slate-500">
                      FORMAT
                    </span>
                    <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
                      {(['9:16', '16:9', '1:1'] as const).map((ratio) => (
                        <button
                          key={ratio}
                          type="button"
                          onClick={() => setHeroAspectRatio(ratio)}
                          className={`rounded-md px-2 py-1 font-mono text-[11px] font-medium transition-colors ${
                            heroAspectRatio === ratio
                              ? 'bg-white text-teal-700 font-semibold shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {ratio}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="block font-mono text-[10px] font-medium text-slate-500">
                      LENGTH
                    </span>
                    <div className="mt-1.5 grid grid-cols-4 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
                      {([15, 30, 45, 60] as const).map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => setHeroDuration(sec)}
                          className={`rounded-md px-1.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                            heroDuration === sec
                              ? 'bg-white text-teal-700 font-semibold shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {sec}s
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleHeroLaunch}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Start Creating in Studio</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Right 6 cols: Live Synchronized Studio Preview Monitor */}
              <div className="flex flex-col justify-between bg-slate-50 p-5 sm:p-6 lg:col-span-6">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="font-semibold text-slate-600">LIVE OUTPUT FRAME PREVIEW</span>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setHeroBeatPlaying((prev) => !prev)}
                      aria-label={
                        heroBeatPlaying ? 'Pause live frame preview' : 'Play live frame preview'
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 text-[10px] font-semibold text-teal-700 transition-colors hover:bg-teal-100"
                    >
                      {heroBeatPlaying ? (
                        <>
                          <Pause className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>Pause Beats</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>Play Beats</span>
                        </>
                      )}
                    </button>
                    <span className="font-semibold text-teal-700">{heroAspectRatio} · 30 fps</span>
                  </div>
                </div>

                {/* Aspect Ratio Animated Monitor Frame */}
                <div className="my-5 flex min-h-[200px] items-center justify-center rounded-xl border border-slate-200 bg-white p-4">
                  <motion.div
                    layout
                    transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                    className={`flex flex-col justify-between rounded-lg border border-slate-900/15 bg-slate-900 p-3.5 shadow-md ${
                      heroAspectRatio === '9:16'
                        ? 'h-48 w-28'
                        : heroAspectRatio === '16:9'
                          ? 'h-36 w-64'
                          : 'h-44 w-44'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[9px] text-teal-300">
                      <span>BRAVESTUDIO</span>
                      <span>{heroDuration}s</span>
                    </div>
                    <motion.div
                      key={HERO_LIVE_BEATS[heroBeatIndex].id}
                      initial={{ opacity: 0.4, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.14 }}
                      className="my-auto text-center"
                    >
                      <p className="font-display text-xs font-bold leading-snug text-white">
                        {HERO_LIVE_BEATS[heroBeatIndex].line1}
                      </p>
                      <p className="mt-1 text-[11px] font-semibold text-teal-300">
                        {HERO_LIVE_BEATS[heroBeatIndex].line2}
                      </p>
                    </motion.div>
                    <div className="space-y-1">
                      <div className="flex h-3 items-end gap-[2px]">
                        {[0.4, 0.85, 0.6, 0.95, 0.5, 0.8, 0.65, 0.9, 0.45, 0.75].map((h, i) => (
                          <span
                            key={i}
                            style={{ height: `${Math.round(h * 100)}%` }}
                            className={`flex-1 rounded-xs transition-colors ${
                              heroBeatPlaying && i % 2 === heroBeatIndex % 2
                                ? 'bg-amber-300'
                                : 'bg-teal-400/85'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="h-1 w-full rounded bg-slate-700">
                        <div
                          style={{
                            width: `${((heroBeatIndex + 1) / HERO_LIVE_BEATS.length) * 100}%`,
                          }}
                          className="h-1 rounded bg-teal-400 transition-all duration-300"
                        />
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* Synced Mini Timeline */}
                <div className="space-y-1.5 rounded-lg border border-slate-200 bg-white p-3 font-mono text-[10px]">
                  <div className="flex items-center gap-2">
                    <span className="w-14 shrink-0 text-slate-500">BEATS</span>
                    <div className="grid flex-1 grid-cols-4 gap-1">
                      {HERO_LIVE_BEATS.map((beat, idx) => (
                        <button
                          key={beat.id}
                          type="button"
                          onClick={() => setHeroBeatIndex(idx)}
                          className={`truncate rounded px-1.5 py-1 text-left transition-colors ${
                            heroBeatIndex === idx
                              ? 'border border-teal-300 bg-teal-50 text-teal-800 font-semibold'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                          }`}
                        >
                          {beat.id}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-14 shrink-0 text-slate-500">VOICE</span>
                    <div className="flex h-5 flex-1 items-center rounded border border-teal-200 bg-teal-50/60 px-2 text-teal-800">
                      {HERO_LIVE_BEATS[heroBeatIndex].voiceNote}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* 2. CAPABILITIES SUMMARY + BENTO ARCHITECTURE (#features) */}
        <section
          aria-label="BraveStudio capabilities summary"
          className="grid grid-cols-2 gap-6 border-b border-slate-200 py-8 sm:grid-cols-4"
        >
          <div>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">4 Steps</p>
            <p className="mt-1 text-xs text-slate-600">Guided topic-to-video pipeline</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">5 Voices</p>
            <p className="mt-1 text-xs text-slate-600">Indian personas with Play sample preview</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">24 kHz</p>
            <p className="mt-1 text-xs text-slate-600">16-bit mono WAV &amp; synced export</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">3 Formats</p>
            <p className="mt-1 text-xs text-slate-600">9:16 Reel, 16:9 Wide, and 1:1 Square</p>
          </div>
        </section>

        <section id="features" aria-labelledby="features-heading" className="scroll-mt-24 py-14">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold tracking-wide text-teal-700 uppercase">
              Platform Capabilities
            </p>
            <h2
              id="features-heading"
              className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl text-balance"
            >
              Built for Hinglish reels, explainers, and podcasts.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Clean workflow without cluttered timelines—full script editability, pre-render voice
              auditions, auto-ducked BGM, and browser-native .MP4/.WEBM export.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-6">
            <BentoHoverCard className="md:col-span-4 p-6" delay={0}>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <p className="font-mono text-xs font-semibold text-teal-700">AI HINGLISH WRITER</p>
                  <h3 className="mt-1.5 font-display text-xl font-semibold text-slate-900">
                    Natural Romanized Hinglish split 1:1 into video beats
                  </h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
                    Ground scripts in your real pricing and facts. Each paragraph maps to one
                    timed scene—apply 1-click AI rewrites, insert &lt;breath&gt; pauses, or copy
                    the full script cleanly.
                  </p>
                </div>
                <FileText className="h-6 w-6 text-teal-600 shrink-0" aria-hidden="true" />
              </div>
              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3 font-mono text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <span className="font-semibold text-teal-700">Beat 01 · Hook</span>
                  <p className="mt-1 text-slate-700">Das order aaye. Khush ho gaye?</p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <span className="font-semibold text-teal-700">Beat 02 · Breakdown</span>
                  <p className="mt-1 text-slate-700">Product 180. Ads 150. &lt;breath&gt;</p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <span className="font-semibold text-teal-700">Beat 03 · CTA</span>
                  <p className="mt-1 text-slate-700">Neeche link se chapter padho.</p>
                </div>
              </div>
            </BentoHoverCard>

            <BentoHoverCard className="md:col-span-2 p-6" delay={0.04}>
              <Upload className="h-5 w-5 text-teal-600" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-900">
                Media Vault &amp; Corner Logo
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Upload local MP4, WebM, MOV clips and JPG/PNG slides, or generate free AI visual
                stat cards and pin your brand logo to any corner.
              </p>
            </BentoHoverCard>

            <BentoHoverCard className="md:col-span-2 p-6" delay={0.07}>
              <Mic className="h-5 w-5 text-teal-600" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-900">
                Play-Before-Render Audition
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Preview all 5 Indian voice personas with dedicated Play buttons before synthesizing
                your 24 kHz studio WAV.
              </p>
            </BentoHoverCard>

            <BentoHoverCard className="md:col-span-2 p-6" delay={0.1}>
              <Users className="h-5 w-5 text-teal-600" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-900">
                Dual-Speaker Podcasts
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Switch between Single Narrator reels and two-host Hinglish conversations using
                paired Speaker 1 &amp; Speaker 2 voices.
              </p>
            </BentoHoverCard>

            <BentoHoverCard className="md:col-span-2 p-6" delay={0.13}>
              <Captions className="h-5 w-5 text-teal-600" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-900">
                Synced Captions, BGM &amp; Export
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Word-highlighted captions, auto-ducked background music, safe-zone guides, and
                local .MP4 / .WEBM / .SRT export with zero server queues.
              </p>
            </BentoHoverCard>
          </div>
        </section>

        {/* 3. UNIFIED 4-STEP INTERACTIVE WORKFLOW & DIRECT TOOL LAUNCHER (#workflow) */}
        <section
          id="workflow"
          aria-labelledby="workflow-heading"
          className="scroll-mt-24 border-t border-slate-200 py-14"
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold tracking-wide text-teal-700 uppercase">
                4-Step Studio Workflow
              </p>
              <h2
                id="workflow-heading"
                className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl text-balance"
              >
                Inspect each step or jump directly to any tool.
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Inspect studio step outputs"
              className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 sm:grid-cols-4 shrink-0"
            >
              {DETAILED_STEPS.map((item) => {
                const selected = activeShowcaseStep === item.step;
                return (
                  <button
                    key={item.step}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveShowcaseStep(item.step)}
                    className={`relative rounded-lg px-3 py-2 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'text-white font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {selected && (
                      <motion.span
                        layoutId="workflow-tab-pill"
                        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                        className="absolute inset-0 rounded-lg bg-teal-600"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">
                      {item.number} {item.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeShowcase.step}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.16 }}
                className="grid grid-cols-1 lg:grid-cols-12 lg:items-stretch"
              >
                <div className="border-b border-slate-200 lg:col-span-6 lg:border-r lg:border-b-0">
                  <StageUiMockup step={activeShowcase.step} />
                </div>

                <div className="flex flex-col justify-between p-6 lg:col-span-6">
                  <div>
                    <p className="font-mono text-xs font-semibold text-teal-700">
                      Stage {activeShowcase.step} / 4 · {activeShowcase.stageCaption}
                    </p>
                    <h3 className="mt-1.5 font-display text-xl font-bold text-slate-900">
                      {activeShowcase.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {activeShowcase.summary}
                    </p>

                    <div className="mt-5 grid grid-cols-1 gap-3 border-y border-slate-200 py-4 sm:grid-cols-2">
                      <div>
                        <p className="font-mono text-[11px] font-semibold text-slate-500">
                          INPUT TO STEP {activeShowcase.step}
                        </p>
                        <p className="mt-1 text-xs font-medium text-slate-800">
                          {activeShowcase.inputSpec}
                        </p>
                      </div>
                      <div>
                        <p className="font-mono text-[11px] font-semibold text-teal-700">
                          OUTPUT GENERATED
                        </p>
                        <p className="mt-1 text-xs font-medium text-slate-800">
                          {activeShowcase.outputSpec}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                      <p className="font-mono text-[11px] font-semibold text-slate-500">
                        Example Output Snapshot
                      </p>
                      <div className="mt-2 space-y-1.5 font-mono text-xs text-slate-700">
                        {activeShowcase.sampleLines.map((line) => (
                          <p key={line} className="leading-relaxed">
                            {line}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-4 pt-2">
                    <span className="text-xs text-slate-500">
                      Auto-saved locally in your browser
                    </span>
                    <button
                      type="button"
                      onClick={() => onLaunchStudio(activeShowcase.step)}
                      className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-700 whitespace-nowrap shrink-0"
                    >
                      <span>{activeShowcase.actionLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Direct 4-Module Quick Launch Strip */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DETAILED_STEPS.map((tool) => (
              <button
                key={tool.step}
                type="button"
                onClick={() => onLaunchStudio(tool.step)}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-left shadow-xs transition-colors hover:border-teal-500 hover:bg-teal-50/40"
              >
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-semibold text-teal-700">
                    Step {tool.step}
                  </p>
                  <p className="truncate text-sm font-semibold text-slate-900">{tool.shortLabel}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>

        {/* 4. CREATOR TEMPLATES MARQUEE (#templates) */}
        <section
          id="templates"
          aria-labelledby="templates-marquee-heading"
          className="scroll-mt-24 border-t border-slate-200 py-14"
        >
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs font-semibold tracking-wide text-teal-700 uppercase">
                Creator Templates
              </p>
              <h2
                id="templates-marquee-heading"
                className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
              >
                Click any Hinglish script template to load into Studio.
              </h2>
            </div>
            <span className="font-mono text-xs text-slate-500">Hover to pause · Click to load</span>
          </div>

          <InfiniteScriptMarquee
            items={MARQUEE_TEMPLATES}
            onSelectTemplate={handleSelectMarqueeTemplate}
          />
        </section>

        {/* 5. VOICES AUDITION & TECHNICAL ARCHITECTURE (#voices) */}
        <section
          id="voices"
          aria-labelledby="voices-specs-heading"
          className="scroll-mt-24 border-t border-slate-200 py-14"
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <p className="font-mono text-xs font-semibold text-teal-700">
                    Indian Hinglish Voice Roster
                  </p>
                  <h2
                    id="voices-specs-heading"
                    className="mt-1 font-display text-xl font-semibold text-slate-900"
                  >
                    5 Voice Personas &amp; Regional Cadence Presets
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Audition any voice right here or open Step 3 for full WAV synthesis.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchStudio(3)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-teal-500 hover:bg-teal-50 hover:text-teal-800 whitespace-nowrap shrink-0"
                >
                  <Mic className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                  <span>Open Voice Lab</span>
                </button>
              </div>

              <div className="mt-4 divide-y divide-slate-100">
                {VOICE_PROFILES.map((voice) => {
                  const bars = VOICE_WAVE_SIGNATURES[voice.id] ?? VOICE_WAVE_SIGNATURES.Fenrir;
                  const isLoading = loadingVoiceId === voice.id;
                  const isPlayingThis = playingVoiceId === voice.id;

                  return (
                    <div key={voice.id} className="py-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-2 text-sm">
                            <span className="font-semibold text-slate-900">{voice.label}</span>
                            <span className="text-xs text-slate-500">
                              · {voice.gender} · {voice.timbre}
                            </span>
                            <span className="font-mono text-[11px] font-medium text-teal-700">
                              · {voice.bestFor}
                            </span>
                          </div>
                          <p className="mt-1 text-xs italic text-slate-600">
                            &ldquo;{voice.sampleLine}&rdquo;
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="hidden sm:flex h-5 items-center gap-[2px]" aria-hidden="true">
                            {bars.map((val, idx) => (
                              <span
                                key={idx}
                                style={{ height: `${Math.round(val * 100)}%` }}
                                className={`w-[3px] rounded-xs transition-colors ${
                                  isPlayingThis ? 'bg-amber-500' : 'bg-teal-600/70'
                                }`}
                              />
                            ))}
                          </div>

                          <button
                            type="button"
                            disabled={Boolean(loadingVoiceId) && !isLoading}
                            onClick={() =>
                              void handlePlayHomeVoiceSample(voice.id, voice.sampleLine)
                            }
                            aria-label={
                              isPlayingThis
                                ? `Stop ${voice.label} sample`
                                : `Play ${voice.label} sample`
                            }
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              isPlayingThis
                                ? 'border-amber-400 bg-amber-50 text-amber-800'
                                : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-teal-500 hover:bg-teal-50 hover:text-teal-800'
                            }`}
                          >
                            {isLoading ? (
                              <>
                                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                                <span>Loading</span>
                              </>
                            ) : isPlayingThis ? (
                              <>
                                <Square className="h-3 w-3" aria-hidden="true" />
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
                      </div>
                    </div>
                  );
                })}
              </div>

              {voicePreviewError && (
                <p role="alert" className="mt-3 text-xs font-medium text-rose-600">
                  {voicePreviewError}
                </p>
              )}

              <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    Delivery Styles ({HINGLISH_STYLE_PRESETS.length})
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {HINGLISH_STYLE_PRESETS.map((s) => s.label).join(' · ')}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    Regional Inflection &amp; Pacing
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Pan-India · Mumbai · Delhi cadences with Measured, Natural, or Punchy speed.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
              <div>
                <div className="border-b border-slate-200 pb-4">
                  <p className="font-mono text-xs font-semibold text-teal-700">
                    Architecture &amp; Export
                  </p>
                  <h3 className="mt-1 font-display text-xl font-semibold text-slate-900">
                    Technical Specifications &amp; Self-Hosting
                  </h3>
                </div>

                <dl className="mt-4 divide-y divide-slate-100 text-xs">
                  {TECHNICAL_SPECS.map((spec) => (
                    <div key={spec.label} className="py-2.5">
                      <dt className="font-semibold text-slate-900">{spec.label}</dt>
                      <dd className="mt-0.5 font-mono text-[11px] leading-relaxed text-slate-600">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 text-xs text-slate-700">
                <div className="flex items-start gap-2">
                  <Upload className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" aria-hidden="true" />
                  <span>Browser-local media uploads</span>
                </div>
                <div className="flex items-start gap-2">
                  <Sliders className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" aria-hidden="true" />
                  <span>Frame-accurate scene sync</span>
                </div>
                <div className="flex items-start gap-2">
                  <Download
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600"
                    aria-hidden="true"
                  />
                  <span>WAV + .MP4 / .SRT export</span>
                </div>
                <div className="flex items-start gap-2">
                  <Code2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" aria-hidden="true" />
                  <span>MIT Open Source</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. FAQ ACCORDION (#faq) */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="scroll-mt-24 border-t border-slate-200 py-14"
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-xs font-semibold tracking-wide text-teal-700 uppercase">
                Frequently Asked Questions
              </p>
              <h2
                id="faq-heading"
                className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 text-balance"
              >
                Questions creators &amp; developers ask.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Everything about Hinglish script writing, voice auditioning, uploaded assets, local
                browser export, and self-hosting.
              </p>
            </div>

            <div className="divide-y divide-slate-200 border-y border-slate-200 lg:col-span-7">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={item.q} className="py-4">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 text-left"
                    >
                      <span className="text-sm font-semibold text-slate-900 sm:text-base">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-teal-600' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <p className="pt-3 text-sm leading-relaxed text-slate-600">{item.a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
