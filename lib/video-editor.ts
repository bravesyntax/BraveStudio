export type AspectRatio = '9:16' | '16:9' | '1:1';

export type SceneTheme = 'studio-dark' | 'clean-light' | 'teal-brand';

export type CaptionPosition = 'bottom' | 'center' | 'top';

export type CaptionStyle = 'boxed' | 'creator-pop' | 'karaoke' | 'minimal';

export type VideoTransition = 'cut' | 'fade';

export type SceneMotion = 'zoom-in' | 'zoom-out' | 'pan-left' | 'static';

export type SceneMediaType = 'kinetic' | 'video' | 'image';

export type WatermarkPosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';

export interface VideoScene {
  id: string;
  beatIndex: number;
  headline: string;
  captionText: string;
  durationSeconds: number;
  mediaType: SceneMediaType;
  mediaUrl?: string;
  mediaName?: string;
  trimStartSeconds: number;
  transition: VideoTransition;
  motion?: SceneMotion;
}

export interface SceneVisualSpec {
  motif: 'metric-card' | 'comparison' | 'steps' | 'spotlight';
  kicker: string;
  statValue: string;
  statLabel: string;
  bulletLines: string[];
}

export interface MediaResource {
  id: string;
  name: string;
  kind: 'video' | 'image';
  url: string;
  sizeBytes: number;
  useAsWatermark?: boolean;
}

export interface PlaybackFrameState {
  sceneIndex: number;
  scene: VideoScene | null;
  localTime: number;
  sceneProgress: number;
  transitionAlpha: number;
  words: string[];
  activeWordIndex: number;
}

export function getCanvasDimensions(aspectRatio: AspectRatio): {
  width: number;
  height: number;
} {
  switch (aspectRatio) {
    case '16:9':
      return { width: 960, height: 540 };
    case '1:1':
      return { width: 720, height: 720 };
    case '9:16':
    default:
      return { width: 540, height: 960 };
  }
}

export function extractSceneHeadline(beatText: string): string {
  const cleaned = beatText
    .replace(/<[^>]+>/g, ' ')
    .replace(/\|[^|]+\|/g, ' ')
    .replace(/^[A-Za-z][A-Za-z0-9 _-]{0,20}:\s*/, '')
    .trim();

  if (!cleaned) return 'Scene';

  // Pick the first short sentence or clause, capped at 5 words for crisp visual readability
  const firstClause = cleaned.split(/[.!?…\n]+/)[0]?.trim() || cleaned;
  const words = firstClause.split(/\s+/).filter(Boolean);
  if (words.length <= 5) {
    return firstClause;
  }
  return `${words.slice(0, 5).join(' ')}...`;
}

export function buildVideoScenesFromScript(
  script: string,
  totalAudioSeconds: number,
  existingScenes: VideoScene[] = []
): VideoScene[] {
  const rawBeats = script
    .trim()
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  if (rawBeats.length === 0) {
    return [];
  }

  const safeTotal = Math.max(rawBeats.length * 1.5, totalAudioSeconds || rawBeats.length * 4);
  const wordCounts = rawBeats.map((beat) => {
    const clean = beat.replace(/<[^>]+>/g, ' ').replace(/\|[^|]+\|/g, ' ');
    return Math.max(1, clean.split(/\s+/).filter(Boolean).length);
  });
  const totalWords = wordCounts.reduce((sum, count) => sum + count, 0);

  // Allocate durations proportionally, then normalize so the sum matches safeTotal accurately
  const rawDurations = wordCounts.map((count) =>
    Math.max(1.2, (count / totalWords) * safeTotal)
  );
  const rawSum = rawDurations.reduce((sum, d) => sum + d, 0);
  const scale = safeTotal / rawSum;

  const durations = rawDurations.map((d) => Number((d * scale).toFixed(2)));
  const currentSum = durations.reduce((sum, d) => sum + d, 0);
  const diff = Number((safeTotal - currentSum).toFixed(2));
  if (durations.length > 0 && Math.abs(diff) > 0) {
    durations[durations.length - 1] = Math.max(
      1.0,
      Number((durations[durations.length - 1] + diff).toFixed(2))
    );
  }

  return rawBeats.map((beat, idx) => {
    const prev = existingScenes[idx];
    const cleanCaption = beat
      .replace(/<[^>]+>/g, '')
      .replace(/\|[^|]+\|/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    return {
      id: prev?.id ?? `scene-${idx + 1}`,
      beatIndex: idx,
      headline: extractSceneHeadline(beat),
      captionText: cleanCaption,
      durationSeconds: durations[idx],
      mediaType: prev?.mediaType ?? 'kinetic',
      mediaUrl: prev?.mediaUrl,
      mediaName: prev?.mediaName,
      trimStartSeconds: prev?.trimStartSeconds ?? 0,
      transition: prev?.transition ?? (idx === 0 ? 'cut' : 'fade'),
      motion: prev?.motion ?? 'zoom-in',
    };
  });
}

export function getTotalTimelineDuration(scenes: VideoScene[]): number {
  return Number(
    scenes.reduce((sum, scene) => sum + Math.max(0.5, scene.durationSeconds), 0).toFixed(2)
  );
}

export function getPlaybackFrameState(
  scenes: VideoScene[],
  currentTime: number
): PlaybackFrameState {
  if (scenes.length === 0) {
    return {
      sceneIndex: 0,
      scene: null,
      localTime: 0,
      sceneProgress: 0,
      transitionAlpha: 1,
      words: [],
      activeWordIndex: -1,
    };
  }

  const clampedTime = Math.max(0, currentTime);
  let elapsed = 0;

  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const dur = Math.max(0.5, scene.durationSeconds);
    const isLast = i === scenes.length - 1;
    if (clampedTime < elapsed + dur || isLast) {
      const localTime = Math.min(dur, Math.max(0, clampedTime - elapsed));
      const sceneProgress = Math.min(1, Math.max(0, localTime / dur));
      const fadeDuration = Math.min(0.35, dur * 0.25);
      const transitionAlpha =
        scene.transition === 'fade' && localTime < fadeDuration
          ? Math.min(1, Math.max(0.15, localTime / fadeDuration))
          : 1;

      const words = scene.captionText.split(/\s+/).filter(Boolean);
      const activeWordIndex =
        words.length > 0
          ? Math.min(words.length - 1, Math.floor(sceneProgress * words.length))
          : -1;

      return {
        sceneIndex: i,
        scene,
        localTime,
        sceneProgress,
        transitionAlpha,
        words,
        activeWordIndex,
      };
    }
    elapsed += dur;
  }

  return {
    sceneIndex: 0,
    scene: scenes[0],
    localTime: 0,
    sceneProgress: 0,
    transitionAlpha: 1,
    words: scenes[0].captionText.split(/\s+/).filter(Boolean),
    activeWordIndex: 0,
  };
}

export function wrapCaptionLines(text: string, maxCharsPerLine = 32): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxCharsPerLine) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function rebalanceSceneDuration(
  scenes: VideoScene[],
  sceneId: string,
  nextDuration: number
): VideoScene[] {
  const safeDuration = Number(Math.min(60, Math.max(0.8, nextDuration)).toFixed(2));
  return scenes.map((scene) =>
    scene.id === sceneId ? { ...scene, durationSeconds: safeDuration } : scene
  );
}

export function addBlankScene(scenes: VideoScene[]): VideoScene[] {
  const nextIndex = scenes.length;
  const newScene: VideoScene = {
    id: `scene-${Date.now()}-${nextIndex + 1}`,
    beatIndex: nextIndex,
    headline: `Scene ${nextIndex + 1}`,
    captionText: 'Naya Hinglish scene beat yahan likhein.',
    durationSeconds: 3.5,
    mediaType: 'kinetic',
    trimStartSeconds: 0,
    transition: nextIndex === 0 ? 'cut' : 'fade',
    motion: 'zoom-in',
  };
  return [...scenes, newScene];
}

export function duplicateSceneById(scenes: VideoScene[], sceneId: string): VideoScene[] {
  const idx = scenes.findIndex((s) => s.id === sceneId);
  if (idx === -1) return scenes;
  const source = scenes[idx];
  const copy: VideoScene = {
    ...source,
    id: `scene-${Date.now()}-${idx + 2}`,
    headline: `${source.headline} (Copy)`.slice(0, 48),
  };
  const next = [...scenes.slice(0, idx + 1), copy, ...scenes.slice(idx + 1)];
  return next.map((s, i) => ({ ...s, beatIndex: i }));
}

export function deleteSceneById(scenes: VideoScene[], sceneId: string): VideoScene[] {
  if (scenes.length <= 1) return scenes;
  return scenes
    .filter((s) => s.id !== sceneId)
    .map((s, i) => ({ ...s, beatIndex: i }));
}

export function toFileSlug(name: string, fallback = 'bravestudio-project'): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || fallback;
}

export function assignResourcesToScenes(
  scenes: VideoScene[],
  resources: MediaResource[]
): VideoScene[] {
  const assignable = resources.filter((r) => !r.useAsWatermark);
  if (assignable.length === 0) return scenes;

  return scenes.map((scene, idx) => {
    const resource = assignable[idx % assignable.length];
    return {
      ...scene,
      mediaType: resource.kind,
      mediaUrl: resource.url,
      mediaName: resource.name,
      trimStartSeconds: 0,
    };
  });
}

function formatSubtitleTimestamp(seconds: number, separator: ',' | '.'): string {
  const safeMs = Math.max(0, Math.round(seconds * 1000));
  const hrs = Math.floor(safeMs / 3_600_000);
  const mins = Math.floor((safeMs % 3_600_000) / 60_000);
  const secs = Math.floor((safeMs % 60_000) / 1000);
  const ms = safeMs % 1000;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}${separator}${String(ms).padStart(3, '0')}`;
}

export function generateSrtSubtitles(scenes: VideoScene[]): string {
  let cursor = 0;
  const blocks: string[] = [];
  let cueIndex = 1;

  for (const scene of scenes) {
    const dur = Math.max(0.5, scene.durationSeconds);
    const start = cursor;
    const end = cursor + dur;
    cursor = end;

    const text = scene.captionText.trim();
    if (!text) continue;

    const lines = wrapCaptionLines(text, 42).join('\n');
    blocks.push(
      `${cueIndex}\n${formatSubtitleTimestamp(start, ',')} --> ${formatSubtitleTimestamp(end, ',')}\n${lines}`
    );
    cueIndex += 1;
  }

  return blocks.join('\n\n');
}

export function generateVttSubtitles(scenes: VideoScene[]): string {
  let cursor = 0;
  const blocks: string[] = ['WEBVTT'];

  for (const scene of scenes) {
    const dur = Math.max(0.5, scene.durationSeconds);
    const start = cursor;
    const end = cursor + dur;
    cursor = end;

    const text = scene.captionText.trim();
    if (!text) continue;

    const lines = wrapCaptionLines(text, 42).join('\n');
    blocks.push(
      `${formatSubtitleTimestamp(start, '.')} --> ${formatSubtitleTimestamp(end, '.')}\n${lines}`
    );
  }

  return blocks.join('\n\n');
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function renderSceneVisualSvgDataUrl(
  spec: SceneVisualSpec,
  aspectRatio: AspectRatio,
  theme: SceneTheme = 'studio-dark'
): string {
  const { width, height } = getCanvasDimensions(aspectRatio);
  const isLight = theme === 'clean-light';
  const isTeal = theme === 'teal-brand';

  const bg1 = isLight ? '#F1F5F9' : isTeal ? '#042F2E' : '#08101E';
  const bg2 = isLight ? '#E2E8F0' : isTeal ? '#0A4B47' : '#0F1A2E';
  const cardFill = isLight ? '#FFFFFF' : '#0B1322';
  const cardStroke = isLight ? '#CBD5E1' : '#1E293B';
  const accent = isLight ? '#0F766E' : isTeal ? '#FBBF24' : '#2DD4BF';
  const textMain = isLight ? '#0F172A' : '#F8FAFC';
  const textMuted = isLight ? '#475569' : '#94A3B8';

  const cardPad = Math.round(width * 0.08);
  const cardW = width - cardPad * 2;
  const cardH = Math.round(height * 0.44);
  const cardY = Math.round((height - cardH) * 0.46);

  const kicker = escapeXml((spec.kicker || 'BRAVESTUDIO VISUAL').slice(0, 34).toUpperCase());
  const statValue = escapeXml((spec.statValue || '01').slice(0, 20));
  const statLabel = escapeXml((spec.statLabel || 'Key Insight').slice(0, 46));
  const bullets = (spec.bulletLines || []).slice(0, 3).map((b) => escapeXml(b.slice(0, 44)));

  const statFontSize = aspectRatio === '16:9' ? 54 : 62;
  const labelFontSize = aspectRatio === '16:9' ? 20 : 22;

  const bulletsSvg = bullets
    .map(
      (line, idx) => `
    <g transform="translate(${cardPad + 28}, ${cardY + 178 + idx * 34})">
      <rect x="0" y="-11" width="10" height="10" rx="2" fill="${accent}" />
      <text x="20" y="-2" fill="${textMain}" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="500">${line}</text>
    </g>`
    )
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}" />
      <stop offset="100%" stop-color="${bg2}" />
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="35%" r="60%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.24" />
      <stop offset="100%" stop-color="${accent}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg)" />
  <rect width="${width}" height="${height}" fill="url(#glow)" />
  <g stroke="${accent}" stroke-opacity="0.08" stroke-width="1">
    <line x1="0" y1="${Math.round(height * 0.25)}" x2="${width}" y2="${Math.round(height * 0.25)}" />
    <line x1="0" y1="${Math.round(height * 0.75)}" x2="${width}" y2="${Math.round(height * 0.75)}" />
    <line x1="${Math.round(width * 0.5)}" y1="0" x2="${Math.round(width * 0.5)}" y2="${height}" />
  </g>
  <rect x="${cardPad}" y="${cardY}" width="${cardW}" height="${cardH}" rx="18" fill="${cardFill}" fill-opacity="0.92" stroke="${cardStroke}" stroke-width="1.5" />
  <rect x="${cardPad + 28}" y="${cardY + 28}" width="44" height="4" rx="2" fill="${accent}" />
  <text x="${cardPad + 28}" y="${cardY + 56}" fill="${accent}" font-family="ui-monospace, monospace" font-size="13" font-weight="700" letter-spacing="1.4">${kicker}</text>
  <text x="${cardPad + 28}" y="${cardY + 118}" fill="${textMain}" font-family="system-ui, -apple-system, sans-serif" font-size="${statFontSize}" font-weight="800">${statValue}</text>
  <text x="${cardPad + 28}" y="${cardY + 148}" fill="${textMuted}" font-family="system-ui, -apple-system, sans-serif" font-size="${labelFontSize}" font-weight="600">${statLabel}</text>
  ${bulletsSvg}
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
