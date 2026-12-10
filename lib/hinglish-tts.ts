export type VoiceName = 'Fenrir' | 'Puck' | 'Charon' | 'Kore' | 'Zephyr';

export type SynthesisMode = 'single' | 'multi';

export type RegionalFlavor = 'pan-india' | 'mumbai' | 'delhi';

export type PacingMode = 'measured' | 'natural' | 'punchy';

export interface VoiceProfile {
  id: VoiceName;
  label: string;
  gender: 'Male' | 'Female';
  timbre: string;
  bestFor: string;
  sampleLine: string;
}

export interface TopicStarterIdea {
  id: string;
  title: string;
  topic: string;
  resourceNotes: string;
  durationSeconds: 15 | 30 | 45 | 60;
  mode: SynthesisMode;
  styleId: string;
}

export interface ScriptGenerationValidationInput {
  topic: string;
  durationSeconds?: number;
  mode?: SynthesisMode;
  styleId?: string;
  resourceNotes?: string;
  resourceAssetNames?: string[];
}

export interface HinglishStylePreset {
  id: string;
  label: string;
  description: string;
  direction: string;
}

export interface ScriptPreset {
  id: string;
  title: string;
  category: string;
  mode: SynthesisMode;
  recommendedVoice: VoiceName;
  recommendedSecondaryVoice?: VoiceName;
  recommendedStyleId: string;
  text: string;
}

export interface ScriptAnalysis {
  wordCount: number;
  charCount: number;
  beatCount: number;
  beats: string[];
  estimatedSeconds: number;
  isValid: boolean;
  validationError: string | null;
}

export interface TtsValidationInput {
  text: string;
  mode: SynthesisMode;
  voiceName: string;
  secondaryVoiceName?: string;
}

export interface ParsedDialogueTurn {
  speaker: string;
  text: string;
}

export const MAX_SCRIPT_CHARS = 4000;
export const MAX_TOPIC_CHARS = 600;

export const DEFAULT_HINGLISH_SCRIPT = `Das order aaye. Khush ho gaye? Ruko. Hisaab dekho.

Ek order, 499 ka. Product 180. Shipping 70. Packing 20. Gateway 10. Aur ek order laane mein ads ka kharcha, 150. Bache 69 rupaye.

Ab das mein se teen COD order wapas aa gaye. Har ek pe ads, packing aur dono taraf ki shipping gayi.

Total? Das order… aur 447 ka ghata.

Zyada order nahi, sahi hisaab chahiye. "Online Dukaan" ebook mein yahi sikhaya hai: har order ka asli profit, break-even ad cost, aur RTO kam karne ke 8 tareeke.

Ye poora chapter free hai. Neeche link se padho.`;

export const VOICE_PROFILES: VoiceProfile[] = [
  {
    id: 'Fenrir',
    label: 'Aarav',
    gender: 'Male',
    timbre: 'Deep & Authoritative',
    bestFor: 'D2C founder hooks, business reels',
    sampleLine:
      'Namaste! Main Aarav hoon. Aapki Hinglish video aur D2C reel ke liye crisp voiceover bilkul ready hai.',
  },
  {
    id: 'Puck',
    label: 'Kabir',
    gender: 'Male',
    timbre: 'Crisp & Conversational',
    bestFor: 'Fast Hinglish shorts, podcasts',
    sampleLine:
      'Hey guys! Main Kabir hoon. Fast-paced Hinglish reels aur podcasts ke liye natural aur energetic delivery.',
  },
  {
    id: 'Charon',
    label: 'Vikram',
    gender: 'Male',
    timbre: 'Calm & Analytical',
    bestFor: 'Explainers, audiobooks, finance',
    sampleLine:
      'Namaste, main Vikram hoon. Step-by-step explainers aur finance breakdowns ke liye calm aur clear aawaz.',
  },
  {
    id: 'Kore',
    label: 'Ananya',
    gender: 'Female',
    timbre: 'Clear & Warm',
    bestFor: 'Brand narration, product stories',
    sampleLine:
      'Hello! Main Ananya hoon. Aapki brand story ko warm aur natural Hinglish mein sunane ke liye ready.',
  },
  {
    id: 'Zephyr',
    label: 'Meera',
    gender: 'Female',
    timbre: 'Bright & Expressive',
    bestFor: 'Creator promos, energetic CTAs',
    sampleLine:
      'Hi! Main Meera hoon. High-energy social hooks aur product launches ke liye bright Hinglish voice!',
  },
];

export const TOPIC_STARTER_IDEAS: TopicStarterIdea[] = [
  {
    id: 'd2c-rto',
    title: 'D2C RTO & Profit Reality',
    topic:
      'Explain why 10 COD orders at 499 still lose money when 3 orders return (RTO), and pitch the Online Dukaan ebook.',
    resourceNotes:
      'Product cost: 180 INR, Shipping: 70 INR, Packing: 20 INR, Gateway: 10 INR, Ads: 150 INR, 3/10 COD RTO = -447 INR loss.',
    durationSeconds: 45,
    mode: 'single',
    styleId: 'd2c-hook',
  },
  {
    id: 'ai-tool-launch',
    title: 'SaaS / App Launch Reel',
    topic:
      '30-second product launch video for Indian creators showing how to turn raw ideas into Hinglish voiceover reels in 2 minutes.',
    resourceNotes:
      'Free open-source creator tool on studio.bravesyntax.com — Hinglish script, voice preview, and synced reel export.',
    durationSeconds: 30,
    mode: 'single',
    styleId: 'high-energy',
  },
  {
    id: 'freelance-pricing',
    title: 'Freelancer Pricing Podcast',
    topic:
      'Two Indian founders debating hourly billing vs fixed project retainers for video editors and designers.',
    resourceNotes:
      'Compare hourly rate INR 1,500 vs monthly retainer INR 45,000 for 8 short-form reels.',
    durationSeconds: 30,
    mode: 'multi',
    styleId: 'podcast',
  },
  {
    id: 'festive-drop',
    title: 'Festive Drop Offer',
    topic:
      '15-second festive sale promo highlighting same-day dispatch, 20% prepaid discount, and limited stock urgency.',
    resourceNotes:
      'Festive hamper at 899 INR, same-day dispatch, 20% off on UPI prepaid orders, limited 50 boxes.',
    durationSeconds: 15,
    mode: 'single',
    styleId: 'high-energy',
  },
];

export const HINGLISH_STYLE_PRESETS: HinglishStylePreset[] = [
  {
    id: 'd2c-hook',
    label: 'D2C Reel Hook',
    description: 'Punchy founder cadence with crisp pauses on numbers.',
    direction:
      'Speak in a natural Indian Hinglish accent. Deliver with a sharp, punchy D2C creator cadence, crisp articulation of Hindi words and English business terms (order, shipping, COD, RTO, ads, ebook), and brief dramatic pauses at periods and ellipses.',
  },
  {
    id: 'storyteller',
    label: 'Warm Explainer',
    description: 'Clear, unhurried narration for chapters and tutorials.',
    direction:
      'Speak in a warm, trustworthy Indian Hinglish voice. Smooth conversational flow, natural Hindi-English code-switching, gentle emphasis on key numbers and takeaways.',
  },
  {
    id: 'podcast',
    label: 'Casual Podcast',
    description: 'Relaxed urban Indian studio conversation.',
    direction:
      'Speak in an authentic, relaxed urban Indian Hinglish accent like two founders talking on a studio podcast. Natural breathing and conversational rhythm.',
  },
  {
    id: 'editorial',
    label: 'Broadcast Crisp',
    description: 'Balanced editorial delivery with zero rush.',
    direction:
      'Speak in a clear, confident Indian broadcast cadence. Even pacing, clean pronunciation of rupees and figures, authoritative yet approachable.',
  },
  {
    id: 'high-energy',
    label: 'High-Energy Promo',
    description: 'Fast-moving social ad tone with strong CTA lift.',
    direction:
      'Speak with high energy and urgency in an Indian creator Hinglish accent. Fast hook, punchy emphasis on metrics, and an engaging call-to-action lift at the end.',
  },
];

export const SCRIPT_PRESETS: ScriptPreset[] = [
  {
    id: 'online-dukaan',
    title: 'Online Dukaan — RTO Reality Check',
    category: 'D2C Ad Script',
    mode: 'single',
    recommendedVoice: 'Fenrir',
    recommendedStyleId: 'd2c-hook',
    text: DEFAULT_HINGLISH_SCRIPT,
  },
  {
    id: 'cod-podcast',
    title: 'COD vs Prepaid — Founder Podcast',
    category: 'Dual Speaker',
    mode: 'multi',
    recommendedVoice: 'Puck',
    recommendedSecondaryVoice: 'Kore',
    recommendedStyleId: 'podcast',
    text: `Rohan: Bhai, kal humne 100 orders ship kiye, par cash flow abhi bhi tight kyun lag raha hai?
Meera: Kyunki 70 percent COD the, Rohan! <breath> Jab tak delivery confirm nahi hoti, paisa courier ke paas atka rehta hai.
Rohan: Aur upar se agar 25 percent RTO aa gaya, toh margin seedha zero.
Meera: Bilkul. Isliye prepaid orders pe chota instant discount dena best move hota hai.`,
  },
  {
    id: 'festive-reel',
    title: 'Diwali Drop — 15s Reel Hook',
    category: 'Social Promo',
    mode: 'single',
    recommendedVoice: 'Zephyr',
    recommendedStyleId: 'high-energy',
    text: `Is festive season wahi boring gifts? Bilkul nahi!

Humara naya handcrafted brass hamper ab live hai, sirf 899 mein. Same-day dispatch, premium gift wrap, aur prepaid orders pe free shipping.

Stock limited hai… aaj hi apna order book karo!`,
  },
  {
    id: 'ivr-confirm',
    title: 'COD Order Confirmation Call',
    category: 'Customer Support',
    mode: 'single',
    recommendedVoice: 'Kore',
    recommendedStyleId: 'storyteller',
    text: `Namaste! Aapka 499 rupaye ka Cash on Delivery order confirm karne ke liye call kiya hai.

Aapka parcel aaj shaam dispatch hoga aur 3 din mein deliver ho jayega. Order confirm karne ke liye 1 dabayein, ya cancel karne ke liye 2 dabayein. Dhanyavaad!`,
  },
];

export function analyzeHinglishScript(
  text: string,
  pacing: PacingMode = 'natural'
): ScriptAnalysis {
  const trimmed = text.trim();
  const charCount = trimmed.length;

  if (!trimmed) {
    return {
      wordCount: 0,
      charCount: 0,
      beatCount: 0,
      beats: [],
      estimatedSeconds: 0,
      isValid: false,
      validationError: 'Please enter a Hinglish script before generating speech.',
    };
  }

  if (charCount > MAX_SCRIPT_CHARS) {
    return {
      wordCount: trimmed.split(/\s+/).filter(Boolean).length,
      charCount,
      beatCount: trimmed.split(/\n\s*\n/).filter((b) => b.trim().length > 0).length,
      beats: trimmed
        .split(/\n\s*\n/)
        .map((b) => b.trim())
        .filter(Boolean),
      estimatedSeconds: 0,
      isValid: false,
      validationError: `Script exceeds the ${MAX_SCRIPT_CHARS.toLocaleString()} character limit (${charCount} used).`,
    };
  }

  const beats = trimmed
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const words = trimmed.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const wpm = pacing === 'measured' ? 125 : pacing === 'punchy' ? 160 : 142;
  const pauseOverhead = Math.max(0, beats.length - 1) * 0.45;
  const estimatedSeconds = Math.max(1, Math.round((wordCount / wpm) * 60 + pauseOverhead));

  return {
    wordCount,
    charCount,
    beatCount: beats.length,
    beats,
    estimatedSeconds,
    isValid: true,
    validationError: null,
  };
}

export function buildStyleInstruction(options: {
  styleId: string;
  regionalFlavor: RegionalFlavor;
  pacing: PacingMode;
  customStyleNote?: string;
}): string {
  const preset =
    HINGLISH_STYLE_PRESETS.find((p) => p.id === options.styleId) ?? HINGLISH_STYLE_PRESETS[0];

  const regionText =
    options.regionalFlavor === 'mumbai'
      ? 'Use a subtle Mumbai / West Indian urban Hinglish inflection.'
      : options.regionalFlavor === 'delhi'
        ? 'Use a crisp Delhi / North Indian urban Hinglish inflection.'
        : 'Use a clean, pan-Indian urban Hinglish accent understood across India.';

  const pacingText =
    options.pacing === 'measured'
      ? 'Keep pacing slightly unhurried with clear pauses between clauses.'
      : options.pacing === 'punchy'
        ? 'Keep pacing brisk, tight, and rhythmic with snappy transitions.'
        : 'Maintain a natural, balanced speaking pace.';

  const parts = [preset.direction, regionText, pacingText];
  if (options.customStyleNote && options.customStyleNote.trim()) {
    parts.push(options.customStyleNote.trim());
  }

  return parts.join(' ');
}

export function parseDualSpeakerLines(text: string): ParsedDialogueTurn[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const turns: ParsedDialogueTurn[] = [];
  for (const line of lines) {
    const match = line.match(/^([A-Za-z][A-Za-z0-9 _-]{0,24}):\s*(.+)$/);
    if (match) {
      turns.push({
        speaker: match[1].trim(),
        text: `${match[1].trim()}: ${match[2].trim()}`,
      });
    } else if (turns.length > 0) {
      const prev = turns[turns.length - 1];
      prev.text = `${prev.text} ${line}`;
    } else {
      turns.push({
        speaker: 'Speaker 1',
        text: `Speaker 1: ${line}`,
      });
    }
  }
  return turns;
}

export function validateTtsPayload(input: TtsValidationInput): {
  ok: true;
  text: string;
  mode: SynthesisMode;
  voiceName: VoiceName;
  secondaryVoiceName: VoiceName;
  speakers?: [string, string];
  turns?: ParsedDialogueTurn[];
} | {
  ok: false;
  error: string;
} {
  const trimmed = (input.text ?? '').trim();
  if (!trimmed) {
    return { ok: false, error: 'Script text cannot be empty.' };
  }
  if (trimmed.length > MAX_SCRIPT_CHARS) {
    return {
      ok: false,
      error: `Script text must be ${MAX_SCRIPT_CHARS} characters or fewer.`,
    };
  }

  const validVoiceIds = new Set<string>(VOICE_PROFILES.map((v) => v.id));
  const voiceName = validVoiceIds.has(input.voiceName)
    ? (input.voiceName as VoiceName)
    : 'Fenrir';
  const secondaryVoiceName =
    input.secondaryVoiceName && validVoiceIds.has(input.secondaryVoiceName)
      ? (input.secondaryVoiceName as VoiceName)
      : 'Kore';

  const mode: SynthesisMode = input.mode === 'multi' ? 'multi' : 'single';

  if (mode === 'multi') {
    const turns = parseDualSpeakerLines(trimmed);
    const uniqueSpeakers = Array.from(new Set(turns.map((t) => t.speaker)));
    if (uniqueSpeakers.length !== 2) {
      return {
        ok: false,
        error:
          'Dual-speaker mode requires exactly 2 named speakers formatted as "Name: dialogue" (for example, "Rohan: ..." and "Meera: ...").',
      };
    }
    return {
      ok: true,
      text: trimmed,
      mode,
      voiceName,
      secondaryVoiceName,
      speakers: [uniqueSpeakers[0], uniqueSpeakers[1]],
      turns,
    };
  }

  return {
    ok: true,
    text: trimmed,
    mode,
    voiceName,
    secondaryVoiceName,
  };
}

export function extractWavPeaks(
  wavBytes: Uint8Array,
  barCount = 64
): { peaks: number[]; durationSeconds: number; sampleRate: number } {
  const fallback = {
    peaks: Array.from({ length: barCount }, () => 0.15),
    durationSeconds: 0,
    sampleRate: 24000,
  };

  if (wavBytes.byteLength < 44) {
    return fallback;
  }

  const view = new DataView(wavBytes.buffer, wavBytes.byteOffset, wavBytes.byteLength);

  // Check RIFF header; if valid WAV, parse sampleRate and find 'data' chunk.
  const isRiff =
    wavBytes[0] === 0x52 &&
    wavBytes[1] === 0x49 &&
    wavBytes[2] === 0x46 &&
    wavBytes[3] === 0x46;

  let sampleRate = 24000;
  let dataOffset = 44;
  let dataLength = wavBytes.byteLength - 44;

  if (isRiff) {
    sampleRate = view.getUint32(24, true) || 24000;
    let offset = 12;
    while (offset + 8 <= wavBytes.byteLength) {
      const chunkId = String.fromCharCode(
        wavBytes[offset],
        wavBytes[offset + 1],
        wavBytes[offset + 2],
        wavBytes[offset + 3]
      );
      const chunkSize = view.getUint32(offset + 4, true);
      if (chunkId === 'data') {
        dataOffset = offset + 8;
        dataLength = Math.min(chunkSize, wavBytes.byteLength - dataOffset);
        break;
      }
      offset += 8 + chunkSize + (chunkSize % 2);
    }
  }

  const totalSamples = Math.floor(dataLength / 2);
  if (totalSamples <= 0) {
    return { ...fallback, sampleRate };
  }

  const durationSeconds = totalSamples / sampleRate;
  const samplesPerBar = Math.max(1, Math.floor(totalSamples / barCount));
  const rawPeaks: number[] = [];
  let maxPeak = 0;

  for (let i = 0; i < barCount; i++) {
    const startSample = i * samplesPerBar;
    const endSample =
      i === barCount - 1 ? totalSamples : Math.min(totalSamples, startSample + samplesPerBar);
    let peak = 0;
    const stride = Math.max(1, Math.floor((endSample - startSample) / 120));
    for (let s = startSample; s < endSample; s += stride) {
      const bytePos = dataOffset + s * 2;
      if (bytePos + 1 < wavBytes.byteLength) {
        const val = Math.abs(view.getInt16(bytePos, true)) / 32768;
        if (val > peak) peak = val;
      }
    }
    rawPeaks.push(peak);
    if (peak > maxPeak) maxPeak = peak;
  }

  const norm = maxPeak > 0.01 ? maxPeak : 1;
  const peaks = rawPeaks.map((p) => {
    const scaled = p / norm;
    return Math.max(0.08, Math.min(1, Number(scaled.toFixed(3))));
  });

  return {
    peaks,
    durationSeconds,
    sampleRate,
  };
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const rounded = Math.round(seconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
