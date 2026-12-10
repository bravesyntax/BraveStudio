export type BgmPresetId = 'none' | 'lofi-pulse' | 'ambient-pad' | 'upbeat-reel' | 'custom';

export interface BgmPresetInfo {
  id: Exclude<BgmPresetId, 'custom'>;
  label: string;
  description: string;
}

export const BGM_PRESETS: BgmPresetInfo[] = [
  { id: 'none', label: 'No BGM', description: 'Voiceover only' },
  { id: 'lofi-pulse', label: 'Lo-Fi Pulse', description: 'Soft rhythmic background groove' },
  { id: 'ambient-pad', label: 'Studio Pad', description: 'Warm calm explainer bed' },
  { id: 'upbeat-reel', label: 'Reel Beat', description: 'Crisp D2C promo energy' },
];

export function computeDuckedGain(
  baseVolume: number,
  isVoiceActive: boolean,
  autoDuck: boolean
): number {
  const safeBase = Math.max(0, Math.min(1, baseVolume));
  if (!autoDuck || !isVoiceActive) {
    return safeBase;
  }
  return Number((safeBase * 0.28).toFixed(3));
}

/**
 * Generates an instrumental stereo AudioBuffer directly in browser memory using Web Audio synthesis
 * so creators have instant copyright-free BGM without external downloads or cloud APIs.
 */
export function synthesizeBgmBuffer(
  ctx: BaseAudioContext,
  preset: Exclude<BgmPresetId, 'none' | 'custom'>,
  durationSeconds: number
): AudioBuffer {
  const sampleRate = ctx.sampleRate || 44100;
  const totalDuration = Math.max(4, durationSeconds + 0.5);
  const length = Math.ceil(totalDuration * sampleRate);
  const buffer = ctx.createBuffer(2, length, sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  const bpm = preset === 'upbeat-reel' ? 116 : preset === 'lofi-pulse' ? 88 : 74;
  const beatSec = 60 / bpm;

  // Minor/warm pentatonic progression roots in Hz
  const chords =
    preset === 'upbeat-reel'
      ? [
          [220, 261.63, 329.63], // Am
          [174.61, 220, 261.63], // F
          [196, 246.94, 293.66], // G
          [164.81, 196, 246.94], // Em
        ]
      : preset === 'lofi-pulse'
        ? [
            [196, 233.08, 293.66], // Gm
            [155.56, 196, 233.08], // Eb
            [174.61, 207.65, 261.63], // Fm
            [146.83, 174.61, 220], // Dm
          ]
        : [
            [146.83, 220, 293.66], // Dsus2
            [130.81, 196, 261.63], // Csus2
            [116.54, 174.61, 233.08], // Bbsus2
            [130.81, 196, 261.63], // Csus2
          ];

  const barDuration = beatSec * 4;

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const barIndex = Math.floor(t / barDuration) % chords.length;
    const beatPos = (t % beatSec) / beatSec;
    const chord = chords[barIndex];

    // Warm harmonic pad layer
    let padSample = 0;
    for (let n = 0; n < chord.length; n++) {
      const freq = chord[n];
      padSample += Math.sin(2 * Math.PI * freq * t) * (0.09 / chord.length);
      padSample += Math.sin(2 * Math.PI * freq * 1.003 * t) * (0.04 / chord.length);
    }

    // Subtle rhythmic pluck / kick envelope depending on preset
    let rhythmSample = 0;
    if (preset === 'lofi-pulse' || preset === 'upbeat-reel') {
      const kickEnv = Math.exp(-beatPos * (preset === 'upbeat-reel' ? 11 : 8));
      const kickFreq = 58 + 70 * Math.exp(-beatPos * 24);
      rhythmSample += Math.sin(2 * Math.PI * kickFreq * t) * kickEnv * 0.14;

      const eighthPos = (t % (beatSec / 2)) / (beatSec / 2);
      const arpNote = chord[Math.floor(t / (beatSec / 2)) % chord.length] * 2;
      const pluckEnv = Math.exp(-eighthPos * 6);
      rhythmSample += Math.sin(2 * Math.PI * arpNote * t) * pluckEnv * 0.045;
    }

    // Smooth fade-in and fade-out
    const fadeIn = Math.min(1, t / 0.6);
    const fadeOut = Math.min(1, Math.max(0, (totalDuration - t) / 0.8));
    const envelope = fadeIn * fadeOut;

    const mixed = Math.max(-0.85, Math.min(0.85, (padSample + rhythmSample) * envelope));
    // Subtle stereo spread
    left[i] = mixed * (0.94 + 0.06 * Math.sin(t * 0.8));
    right[i] = mixed * (0.94 + 0.06 * Math.cos(t * 0.8));
  }

  return buffer;
}
