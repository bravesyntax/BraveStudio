import type { PacingMode, RegionalFlavor, SynthesisMode, VoiceName } from './hinglish-tts';
import type {
  AspectRatio,
  CaptionPosition,
  CaptionStyle,
  SceneTheme,
  VideoScene,
  WatermarkPosition,
} from './video-editor';
import type { BgmPresetId } from './bgm-synth';

export const DRAFT_STORAGE_KEY = 'bravestudio.draft.v1';
export const PROJECTS_STORAGE_KEY = 'bravestudio.projects.v1';

export interface StudioProjectSnapshot {
  id: string;
  name: string;
  updatedAt: string;
  topic: string;
  targetDuration: 15 | 30 | 45 | 60;
  resourceNotes: string;
  script: string;
  activePresetId: string;
  mode: SynthesisMode;
  voiceName: VoiceName;
  secondaryVoiceName: VoiceName;
  styleId: string;
  regionalFlavor: RegionalFlavor;
  pacing: PacingMode;
  expressive: boolean;
  customStyleNote: string;
  aspectRatio: AspectRatio;
  theme: SceneTheme;
  captionStyle: CaptionStyle;
  captionPosition: CaptionPosition;
  showCaptions: boolean;
  showHeadlines: boolean;
  watermarkPosition?: WatermarkPosition;
  bgmPreset: BgmPresetId;
  bgmVolume: number;
  autoDuckBgm: boolean;
  scenes: VideoScene[];
}

export function sanitizeScenesForStorage(scenes: VideoScene[]): VideoScene[] {
  return scenes.map((scene) => {
    const isPersistentUrl =
      typeof scene.mediaUrl === 'string' && scene.mediaUrl.startsWith('data:');
    if (scene.mediaUrl && !isPersistentUrl) {
      return {
        ...scene,
        mediaType: 'kinetic',
        mediaUrl: undefined,
        mediaName: undefined,
        trimStartSeconds: 0,
      };
    }
    return scene;
  });
}

export function serializeSnapshotForStorage(
  snapshot: StudioProjectSnapshot
): StudioProjectSnapshot {
  return {
    ...snapshot,
    bgmPreset: snapshot.bgmPreset === 'custom' ? 'none' : snapshot.bgmPreset,
    scenes: sanitizeScenesForStorage(snapshot.scenes),
  };
}

export function saveDraftToStorage(snapshot: StudioProjectSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    const safe = serializeSnapshotForStorage(snapshot);
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(safe));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadDraftFromStorage(): StudioProjectSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StudioProjectSnapshot>;
    if (!parsed || typeof parsed.script !== 'string') return null;
    return parsed as StudioProjectSnapshot;
  } catch {
    return null;
  }
}

export function listSavedProjects(): StudioProjectSnapshot[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StudioProjectSnapshot =>
        Boolean(item && typeof item === 'object' && typeof (item as StudioProjectSnapshot).id === 'string')
    );
  } catch {
    return [];
  }
}

export function saveProjectSnapshot(
  snapshot: StudioProjectSnapshot
): StudioProjectSnapshot[] {
  const safe = serializeSnapshotForStorage(snapshot);
  const existing = listSavedProjects().filter((p) => p.id !== safe.id);
  const next = [safe, ...existing].slice(0, 15);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function deleteProjectSnapshot(id: string): StudioProjectSnapshot[] {
  const next = listSavedProjects().filter((p) => p.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}
