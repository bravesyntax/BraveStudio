'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Download,
  Upload,
  RefreshCw,
  Film,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  RotateCcw,
  Loader2,
  X,
  Volume2,
  Wand2,
  Music,
  Sparkles,
  FileText,
  Plus,
  Copy,
  Trash2,
} from 'lucide-react';
import { formatDuration } from '@/lib/hinglish-tts';
import {
  AspectRatio,
  CaptionPosition,
  CaptionStyle,
  MediaResource,
  SceneMotion,
  SceneTheme,
  SceneVisualSpec,
  VideoScene,
  VideoTransition,
  WatermarkPosition,
  addBlankScene,
  assignResourcesToScenes,
  deleteSceneById,
  duplicateSceneById,
  generateSrtSubtitles,
  generateVttSubtitles,
  getCanvasDimensions,
  getPlaybackFrameState,
  getTotalTimelineDuration,
  rebalanceSceneDuration,
  renderSceneVisualSvgDataUrl,
  toFileSlug,
} from '@/lib/video-editor';
import {
  BGM_PRESETS,
  BgmPresetId,
  computeDuckedGain,
  synthesizeBgmBuffer,
} from '@/lib/bgm-synth';
import { exportCanvasToMp4Blob } from '@/lib/mp4-export';
import { renderVideoFrame } from '@/lib/canvas-renderer';
import type { GeneratedTake } from './AudioPlayerPanel';

interface VideoEditorPanelProps {
  projectName?: string;
  topic?: string;
  scenes: VideoScene[];
  resources: MediaResource[];
  activeTake: GeneratedTake | null;
  aspectRatio?: AspectRatio;
  onChangeAspectRatio?: (ratio: AspectRatio) => void;
  theme?: SceneTheme;
  onChangeTheme?: (theme: SceneTheme) => void;
  captionStyle?: CaptionStyle;
  onChangeCaptionStyle?: (style: CaptionStyle) => void;
  captionPosition?: CaptionPosition;
  onChangeCaptionPosition?: (pos: CaptionPosition) => void;
  showCaptions?: boolean;
  onChangeShowCaptions?: (show: boolean) => void;
  showHeadlines?: boolean;
  onChangeShowHeadlines?: (show: boolean) => void;
  watermarkPosition?: WatermarkPosition;
  onChangeWatermarkPosition?: (pos: WatermarkPosition) => void;
  bgmPreset?: BgmPresetId;
  onChangeBgmPreset?: (preset: BgmPresetId) => void;
  bgmVolume?: number;
  onChangeBgmVolume?: (volume: number) => void;
  autoDuckBgm?: boolean;
  onChangeAutoDuckBgm?: (duck: boolean) => void;
  audioElementRef: React.RefObject<HTMLAudioElement | null>;
  isAudioPlaying: boolean;
  audioCurrentTime: number;
  isGeneratingAudio: boolean;
  onToggleAudioPlay: () => void;
  onSeekAudio: (timeSeconds: number) => void;
  onUpdateScenes: React.Dispatch<React.SetStateAction<VideoScene[]>>;
  onResyncFromScript: () => void;
  onGenerateAudioAndSync: () => void;
  onBackToAudio?: () => void;
}

const CAPTION_STYLE_OPTIONS: { id: CaptionStyle; label: string }[] = [
  { id: 'boxed', label: 'Boxed' },
  { id: 'creator-pop', label: 'Creator Pop' },
  { id: 'karaoke', label: 'Karaoke' },
  { id: 'minimal', label: 'Minimal' },
];

const MOTION_OPTIONS: { id: SceneMotion; label: string }[] = [
  { id: 'zoom-in', label: 'Zoom In' },
  { id: 'zoom-out', label: 'Zoom Out' },
  { id: 'pan-left', label: 'Pan Left' },
  { id: 'static', label: 'Static' },
];

const WATERMARK_POSITIONS: { id: WatermarkPosition; label: string }[] = [
  { id: 'top-right', label: 'Top Right' },
  { id: 'top-left', label: 'Top Left' },
  { id: 'bottom-right', label: 'Bottom Right' },
  { id: 'bottom-left', label: 'Bottom Left' },
];

export function VideoEditorPanel({
  projectName = '',
  topic = '',
  scenes,
  resources,
  activeTake,
  aspectRatio: controlledAspectRatio,
  onChangeAspectRatio,
  theme: controlledTheme,
  onChangeTheme,
  captionStyle: controlledCaptionStyle,
  onChangeCaptionStyle,
  captionPosition: controlledCaptionPosition,
  onChangeCaptionPosition,
  showCaptions: controlledShowCaptions,
  onChangeShowCaptions,
  showHeadlines: controlledShowHeadlines,
  onChangeShowHeadlines,
  watermarkPosition: controlledWatermarkPosition,
  onChangeWatermarkPosition,
  bgmPreset: controlledBgmPreset,
  onChangeBgmPreset,
  bgmVolume: controlledBgmVolume,
  onChangeBgmVolume,
  autoDuckBgm: controlledAutoDuck,
  onChangeAutoDuckBgm,
  audioElementRef,
  isAudioPlaying,
  audioCurrentTime,
  isGeneratingAudio,
  onToggleAudioPlay,
  onSeekAudio,
  onUpdateScenes,
  onResyncFromScript,
  onGenerateAudioAndSync,
  onBackToAudio,
}: VideoEditorPanelProps) {
  const [internalAspectRatio, setInternalAspectRatio] = useState<AspectRatio>('9:16');
  const aspectRatio = controlledAspectRatio ?? internalAspectRatio;
  const setAspectRatio = (next: AspectRatio) => {
    if (onChangeAspectRatio) onChangeAspectRatio(next);
    else setInternalAspectRatio(next);
  };

  const [internalTheme, setInternalTheme] = useState<SceneTheme>('clean-light');
  const theme = controlledTheme ?? internalTheme;
  const setTheme = (next: SceneTheme) => {
    if (onChangeTheme) onChangeTheme(next);
    else setInternalTheme(next);
  };

  const [internalCaptionStyle, setInternalCaptionStyle] =
    useState<CaptionStyle>('boxed');
  const captionStyle = controlledCaptionStyle ?? internalCaptionStyle;
  const setCaptionStyle = (next: CaptionStyle) => {
    if (onChangeCaptionStyle) onChangeCaptionStyle(next);
    else setInternalCaptionStyle(next);
  };

  const [internalCaptionPosition, setInternalCaptionPosition] =
    useState<CaptionPosition>('bottom');
  const captionPosition = controlledCaptionPosition ?? internalCaptionPosition;
  const setCaptionPosition = (next: CaptionPosition) => {
    if (onChangeCaptionPosition) onChangeCaptionPosition(next);
    else setInternalCaptionPosition(next);
  };

  const [internalShowCaptions, setInternalShowCaptions] = useState<boolean>(true);
  const showCaptions = controlledShowCaptions ?? internalShowCaptions;
  const setShowCaptions = (next: boolean) => {
    if (onChangeShowCaptions) onChangeShowCaptions(next);
    else setInternalShowCaptions(next);
  };

  const [internalShowHeadlines, setInternalShowHeadlines] = useState<boolean>(true);
  const showHeadlines = controlledShowHeadlines ?? internalShowHeadlines;
  const setShowHeadlines = (next: boolean) => {
    if (onChangeShowHeadlines) onChangeShowHeadlines(next);
    else setInternalShowHeadlines(next);
  };

  const [internalWatermarkPosition, setInternalWatermarkPosition] =
    useState<WatermarkPosition>('top-right');
  const watermarkPosition = controlledWatermarkPosition ?? internalWatermarkPosition;
  const setWatermarkPosition = (next: WatermarkPosition) => {
    if (onChangeWatermarkPosition) onChangeWatermarkPosition(next);
    else setInternalWatermarkPosition(next);
  };

  const [showSafeZone, setShowSafeZone] = useState<boolean>(false);

  const [internalBgmPreset, setInternalBgmPreset] = useState<BgmPresetId>('none');
  const bgmPreset = controlledBgmPreset ?? internalBgmPreset;
  const setBgmPreset = (next: BgmPresetId) => {
    if (onChangeBgmPreset) onChangeBgmPreset(next);
    else setInternalBgmPreset(next);
  };

  const [internalBgmVolume, setInternalBgmVolume] = useState<number>(0.24);
  const bgmVolume = controlledBgmVolume ?? internalBgmVolume;
  const setBgmVolume = (next: number) => {
    if (onChangeBgmVolume) onChangeBgmVolume(next);
    else setInternalBgmVolume(next);
  };

  const [internalAutoDuck, setInternalAutoDuck] = useState<boolean>(true);
  const autoDuckBgm = controlledAutoDuck ?? internalAutoDuck;
  const setAutoDuckBgm = (next: boolean) => {
    if (onChangeAutoDuckBgm) onChangeAutoDuckBgm(next);
    else setInternalAutoDuck(next);
  };

  const [customBgmName, setCustomBgmName] = useState<string | null>(null);
  const customBgmBufferRef = useRef<AudioBuffer | null>(null);

  const [voiceVolume, setVoiceVolume] = useState<number>(1);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(
    scenes[0]?.id ?? null
  );

  // Local fallback timer when no audio take is generated yet
  const [isLocalPlaying, setIsLocalPlaying] = useState<boolean>(false);
  const [localTime, setLocalTime] = useState<number>(0);

  // AI scene visual generation state
  const [generatingVisualSceneId, setGeneratingVisualSceneId] = useState<string | null>(
    null
  );
  const [isGeneratingAllVisuals, setIsGeneratingAllVisuals] = useState<boolean>(false);

  // Export state
  const [exportFormat, setExportFormat] = useState<'mp4' | 'webm'>('mp4');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportNote, setExportNote] = useState<string | null>(null);
  const [exportedVideoUrl, setExportedVideoUrl] = useState<string | null>(null);
  const [exportedFileExt, setExportedFileExt] = useState<'webm' | 'mp4'>('mp4');

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaCacheRef = useRef<Map<string, HTMLVideoElement | HTMLImageElement>>(
    new Map()
  );
  const watermarkImgRef = useRef<HTMLImageElement | null>(null);
  const objectUrlsRef = useRef<Set<string>>(new Set());
  const exportCancelRef = useRef<boolean>(false);
  const recorderRef = useRef<MediaRecorder | null>(null);

  // Live BGM preview nodes
  const bgmAudioCtxRef = useRef<AudioContext | null>(null);
  const bgmSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const bgmGainRef = useRef<GainNode | null>(null);

  const totalDuration = useMemo(() => getTotalTimelineDuration(scenes), [scenes]);
  const dimensions = useMemo(() => getCanvasDimensions(aspectRatio), [aspectRatio]);
  const fileSlug = useMemo(
    () => toFileSlug(projectName || topic, 'bravestudio-video'),
    [projectName, topic]
  );

  const assignableResources = useMemo(
    () => resources.filter((r) => !r.useAsWatermark),
    [resources]
  );

  const watermarkResource = useMemo(
    () => resources.find((r) => r.useAsWatermark && r.kind === 'image') ?? null,
    [resources]
  );

  const effectivePlaying = activeTake ? isAudioPlaying : isLocalPlaying;
  const effectiveTime = activeTake ? audioCurrentTime : localTime;

  const resolvedSelectedSceneId = useMemo(() => {
    if (scenes.length === 0) return null;
    return scenes.some((s) => s.id === selectedSceneId)
      ? selectedSceneId
      : scenes[0].id;
  }, [scenes, selectedSceneId]);

  const handleTogglePlay = useCallback(() => {
    if (activeTake) {
      onToggleAudioPlay();
    } else {
      setIsLocalPlaying((prev) => !prev);
    }
  }, [activeTake, onToggleAudioPlay]);

  // Spacebar shortcut to preview / pause timeline when not typing in a field
  useEffect(() => {
    if (scenes.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        tag === 'BUTTON' ||
        tag === 'A' ||
        target?.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      handleTogglePlay();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, scenes.length]);

  // Sync voiceover preview volume
  useEffect(() => {
    if (audioElementRef.current) {
      audioElementRef.current.volume = voiceVolume;
    }
  }, [audioElementRef, voiceVolume]);

  // Live BGM gain adjust when volume/ducking changes during playback
  useEffect(() => {
    if (bgmGainRef.current) {
      bgmGainRef.current.gain.value = computeDuckedGain(
        bgmVolume,
        Boolean(activeTake),
        autoDuckBgm
      );
    }
  }, [activeTake, autoDuckBgm, bgmVolume]);

  // Live BGM Web Audio preview synced with timeline playback
  useEffect(() => {
    const stopPreviewBgm = () => {
      if (bgmSourceRef.current) {
        try {
          bgmSourceRef.current.stop();
        } catch {
          // ignore already stopped
        }
        bgmSourceRef.current.disconnect();
        bgmSourceRef.current = null;
      }
      if (bgmGainRef.current) {
        bgmGainRef.current.disconnect();
        bgmGainRef.current = null;
      }
    };

    if (!effectivePlaying || bgmPreset === 'none') {
      stopPreviewBgm();
      return;
    }

    let cancelled = false;
    const startBgm = async () => {
      try {
        if (!bgmAudioCtxRef.current || bgmAudioCtxRef.current.state === 'closed') {
          bgmAudioCtxRef.current = new AudioContext();
        }
        const ctx = bgmAudioCtxRef.current;
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        if (cancelled) return;

        let buffer: AudioBuffer | null = null;
        if (bgmPreset === 'custom') {
          buffer = customBgmBufferRef.current;
        } else {
          buffer = synthesizeBgmBuffer(ctx, bgmPreset, Math.max(8, totalDuration));
        }

        if (!buffer || cancelled) return;

        stopPreviewBgm();
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const gain = ctx.createGain();
        gain.gain.value = computeDuckedGain(bgmVolume, Boolean(activeTake), autoDuckBgm);

        source.connect(gain);
        gain.connect(ctx.destination);
        source.start(0);

        bgmSourceRef.current = source;
        bgmGainRef.current = gain;
      } catch {
        // Ignore audio context autoplay restrictions silently
      }
    };

    void startBgm();

    return () => {
      cancelled = true;
      stopPreviewBgm();
    };
  }, [activeTake, autoDuckBgm, bgmPreset, bgmVolume, effectivePlaying, totalDuration]);

  // Cleanup uploaded media, BGM audio context & export URLs on unmount
  useEffect(() => {
    const urls = objectUrlsRef.current;
    const cache = mediaCacheRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
      cache.clear();
      if (bgmAudioCtxRef.current && bgmAudioCtxRef.current.state !== 'closed') {
        void bgmAudioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Preload/cache media elements whenever scene mediaUrls change
  useEffect(() => {
    const cache = mediaCacheRef.current;
    for (const scene of scenes) {
      if (!scene.mediaUrl || cache.has(scene.mediaUrl)) continue;
      if (scene.mediaType === 'video') {
        const video = document.createElement('video');
        video.src = scene.mediaUrl;
        video.muted = true;
        video.playsInline = true;
        video.loop = true;
        video.preload = 'auto';
        video.load();
        cache.set(scene.mediaUrl, video);
      } else if (scene.mediaType === 'image') {
        const img = new Image();
        img.src = scene.mediaUrl;
        cache.set(scene.mediaUrl, img);
      }
    }
  }, [scenes]);

  // Draw canvas frame whenever time, state, or playback updates
  const drawFrameAtTime = useCallback(
    (timeSeconds: number) => {
      const canvas = previewCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const frameState = getPlaybackFrameState(scenes, timeSeconds);
      const mediaEl = frameState.scene?.mediaUrl
        ? mediaCacheRef.current.get(frameState.scene.mediaUrl) ?? null
        : null;

      if (mediaEl instanceof HTMLVideoElement && frameState.scene) {
        const targetVideoTime =
          frameState.scene.trimStartSeconds + frameState.localTime;
        const durationSafe =
          mediaEl.duration && Number.isFinite(mediaEl.duration) && mediaEl.duration > 0
            ? targetVideoTime % mediaEl.duration
            : targetVideoTime;

        if (effectivePlaying) {
          if (mediaEl.paused) {
            void mediaEl.play().catch(() => {});
          }
          if (Math.abs(mediaEl.currentTime - durationSafe) > 0.35) {
            mediaEl.currentTime = durationSafe;
          }
        } else {
          if (!mediaEl.paused) mediaEl.pause();
          if (Math.abs(mediaEl.currentTime - durationSafe) > 0.08) {
            mediaEl.currentTime = durationSafe;
          }
        }
      }

      renderVideoFrame(ctx, frameState, {
        width: dimensions.width,
        height: dimensions.height,
        aspectRatio,
        theme,
        showCaptions,
        captionPosition,
        captionStyle,
        showHeadlines,
        totalDuration,
        currentTime: timeSeconds,
        totalScenes: scenes.length,
        mediaElement: mediaEl,
        watermarkImage: watermarkImgRef.current,
        watermarkPosition,
        showSafeZone,
      });
    },
    [
      aspectRatio,
      captionPosition,
      captionStyle,
      dimensions.height,
      dimensions.width,
      effectivePlaying,
      scenes,
      showCaptions,
      showHeadlines,
      showSafeZone,
      theme,
      totalDuration,
      watermarkPosition,
    ]
  );

  // Load watermark logo image when selected in resources
  useEffect(() => {
    if (!watermarkResource) {
      watermarkImgRef.current = null;
      drawFrameAtTime(effectiveTime);
      return;
    }

    const img = new Image();
    img.onload = () => {
      watermarkImgRef.current = img;
      drawFrameAtTime(effectiveTime);
    };
    img.src = watermarkResource.url;
  }, [drawFrameAtTime, effectiveTime, watermarkResource]);

  // Local fallback timer loop when no WAV audio is present
  useEffect(() => {
    if (activeTake || !isLocalPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      setLocalTime((prev) => {
        const next = prev + dt;
        if (next >= totalDuration) {
          setIsLocalPlaying(false);
          return 0;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeTake, isLocalPlaying, totalDuration]);

  // Smooth 60fps canvas loop while playing, or single redraw when scrubbed/edited
  useEffect(() => {
    if (!effectivePlaying) {
      drawFrameAtTime(effectiveTime);
      return;
    }

    let rafId = 0;
    const loop = () => {
      const t = activeTake
        ? audioElementRef.current?.currentTime ?? audioCurrentTime
        : localTime;
      drawFrameAtTime(t);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [
    activeTake,
    audioCurrentTime,
    audioElementRef,
    drawFrameAtTime,
    effectivePlaying,
    effectiveTime,
    localTime,
  ]);

  const handleSeek = (nextTime: number) => {
    const clamped = Math.max(0, Math.min(totalDuration, nextTime));
    if (activeTake) {
      onSeekAudio(clamped);
    } else {
      setLocalTime(clamped);
    }
    drawFrameAtTime(clamped);
  };

  const handleJumpToScene = (index: number) => {
    let start = 0;
    for (let i = 0; i < index; i++) {
      start += scenes[i]?.durationSeconds ?? 0;
    }
    setSelectedSceneId(scenes[index]?.id ?? null);
    handleSeek(start + 0.05);
  };

  const handleAddScene = () => {
    const next = addBlankScene(scenes);
    onUpdateScenes(next);
    const newest = next[next.length - 1];
    if (newest) setSelectedSceneId(newest.id);
  };

  const handleDuplicateScene = (sceneId: string) => {
    onUpdateScenes((prev) => duplicateSceneById(prev, sceneId));
  };

  const handleDeleteScene = (sceneId: string) => {
    onUpdateScenes((prev) => deleteSceneById(prev, sceneId));
  };

  const handleUploadMedia = (
    file: File | undefined,
    targetSceneId: string | 'all'
  ) => {
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      setExportError('Please upload an MP4, WebM, MOV video or JPG/PNG image file.');
      return;
    }

    setExportError(null);
    const url = URL.createObjectURL(file);
    objectUrlsRef.current.add(url);

    onUpdateScenes((prev) =>
      prev.map((scene) => {
        if (targetSceneId === 'all' || scene.id === targetSceneId) {
          return {
            ...scene,
            mediaType: isVideo ? 'video' : 'image',
            mediaUrl: url,
            mediaName: file.name,
            trimStartSeconds: 0,
            motion: scene.motion ?? 'zoom-in',
          };
        }
        return scene;
      })
    );
  };

  const handleUploadCustomBgm = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      setExportError('Please upload an MP3, WAV, M4A, or OGG audio track for BGM.');
      return;
    }
    setExportError(null);
    try {
      const arrayBuf = await file.arrayBuffer();
      const tempCtx = new AudioContext();
      const decoded = await tempCtx.decodeAudioData(arrayBuf);
      await tempCtx.close().catch(() => {});
      customBgmBufferRef.current = decoded;
      setCustomBgmName(file.name);
      setBgmPreset('custom');
    } catch {
      setExportError('Unable to decode that audio file. Try an MP3 or WAV track.');
    }
  };

  const handleGenerateAiVisualCard = async (scene: VideoScene) => {
    setExportError(null);
    setGeneratingVisualSceneId(scene.id);
    try {
      const res = await fetch('/api/scene-visual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          beatText: scene.captionText || scene.headline,
          topic,
        }),
      });
      const data = (await res.json()) as { spec?: SceneVisualSpec; error?: string };
      if (!res.ok || !data.spec) {
        throw new Error(data.error || 'Unable to generate AI visual card.');
      }

      const dataUrl = renderSceneVisualSvgDataUrl(data.spec, aspectRatio, theme);
      onUpdateScenes((prev) =>
        prev.map((item) =>
          item.id === scene.id
            ? {
                ...item,
                mediaType: 'image',
                mediaUrl: dataUrl,
                mediaName: `AI Card: ${data.spec!.statValue}`,
                motion: item.motion ?? 'zoom-in',
              }
            : item
        )
      );
    } catch (err: unknown) {
      setExportError(
        err instanceof Error ? err.message : 'Unable to generate AI visual card.'
      );
    } finally {
      setGeneratingVisualSceneId(null);
    }
  };

  const handleGenerateAllVisualCards = async () => {
    if (scenes.length === 0) return;
    setExportError(null);
    setIsGeneratingAllVisuals(true);
    try {
      for (const scene of scenes) {
        await handleGenerateAiVisualCard(scene);
      }
    } finally {
      setIsGeneratingAllVisuals(false);
    }
  };

  const handleDownloadSubtitles = (format: 'srt' | 'vtt') => {
    const content =
      format === 'srt' ? generateSrtSubtitles(scenes) : generateVttSubtitles(scenes);
    if (!content.trim()) return;
    const mime = format === 'srt' ? 'application/x-subrip' : 'text/vtt';
    const blob = new Blob([content], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileSlug}-captions.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleAssignResourceToScene = (sceneId: string, resourceId: string) => {
    if (!resourceId) return;
    const resource = assignableResources.find((r) => r.id === resourceId);
    if (!resource) return;

    onUpdateScenes((prev) =>
      prev.map((scene) =>
        scene.id === sceneId
          ? {
              ...scene,
              mediaType: resource.kind,
              mediaUrl: resource.url,
              mediaName: resource.name,
              trimStartSeconds: 0,
            }
          : scene
      )
    );
  };

  const handleAutoFillFromResources = () => {
    if (assignableResources.length === 0) return;
    onUpdateScenes((prev) => assignResourcesToScenes(prev, resources));
  };

  const handleResetSceneMedia = (sceneId: string) => {
    onUpdateScenes((prev) =>
      prev.map((scene) =>
        scene.id === sceneId
          ? {
              ...scene,
              mediaType: 'kinetic',
              mediaUrl: undefined,
              mediaName: undefined,
              trimStartSeconds: 0,
            }
          : scene
      )
    );
  };

  const handleMoveScene = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= scenes.length) return;
    onUpdateScenes((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(targetIdx, 0, item);
      return next.map((s, idx) => ({ ...s, beatIndex: idx }));
    });
  };

  const handleCancelExport = () => {
    exportCancelRef.current = true;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setIsExporting(false);
    setExportProgress(0);
  };

  const handleExportVideo = async () => {
    if (scenes.length === 0) return;
    setExportError(null);
    setExportNote(null);

    if (activeTake && isAudioPlaying) {
      onToggleAudioPlay();
    } else if (isLocalPlaying) {
      setIsLocalPlaying(false);
    }

    exportCancelRef.current = false;
    setIsExporting(true);
    setExportProgress(0);

    try {
      // 1. Decode voiceover & prepare mixed audio duration
      let voiceBuffer: AudioBuffer | null = null;
      if (activeTake) {
        const tempCtx = new AudioContext();
        const resp = await fetch(activeTake.audioUrl);
        const arrayBuf = await resp.arrayBuffer();
        voiceBuffer = await tempCtx.decodeAudioData(arrayBuf);
        await tempCtx.close().catch(() => {});
      }

      const renderDuration = voiceBuffer
        ? Math.max(totalDuration, voiceBuffer.duration)
        : totalDuration;

      const hasBgm =
        bgmPreset !== 'none' &&
        (bgmPreset !== 'custom' || Boolean(customBgmBufferRef.current));
      const hasAnyAudio = Boolean(voiceBuffer) || hasBgm;

      // 2. Try direct WebCodecs + mp4-muxer export when MP4 is selected
      if (exportFormat === 'mp4') {
        let mixedAudioBuffer: AudioBuffer | null = null;
        if (hasAnyAudio) {
          const sampleRate = 44100;
          const offlineCtx = new OfflineAudioContext(
            2,
            Math.max(1, Math.ceil(renderDuration * sampleRate)),
            sampleRate
          );

          if (voiceBuffer) {
            const voiceSrc = offlineCtx.createBufferSource();
            voiceSrc.buffer = voiceBuffer;
            const vGain = offlineCtx.createGain();
            vGain.gain.value = voiceVolume;
            voiceSrc.connect(vGain);
            vGain.connect(offlineCtx.destination);
            voiceSrc.start(0);
          }

          if (hasBgm) {
            const bgmBuf =
              bgmPreset === 'custom'
                ? customBgmBufferRef.current
                : synthesizeBgmBuffer(offlineCtx, bgmPreset, renderDuration);
            if (bgmBuf) {
              const bgmSrc = offlineCtx.createBufferSource();
              bgmSrc.buffer = bgmBuf;
              bgmSrc.loop = true;
              const bGain = offlineCtx.createGain();
              bGain.gain.value = computeDuckedGain(
                bgmVolume,
                Boolean(voiceBuffer),
                autoDuckBgm
              );
              bgmSrc.connect(bGain);
              bGain.connect(offlineCtx.destination);
              bgmSrc.start(0);
            }
          }

          mixedAudioBuffer = await offlineCtx.startRendering();
        }

        const mp4Blob = await exportCanvasToMp4Blob({
          width: dimensions.width,
          height: dimensions.height,
          fps: 30,
          durationSeconds: renderDuration,
          mixedAudioBuffer,
          isCancelled: () => exportCancelRef.current,
          onProgress: (pct) => setExportProgress(pct),
          renderFrame: (ctx, elapsedSec) => {
            const frameState = getPlaybackFrameState(scenes, elapsedSec);
            const mediaEl = frameState.scene?.mediaUrl
              ? mediaCacheRef.current.get(frameState.scene.mediaUrl) ?? null
              : null;
            renderVideoFrame(ctx, frameState, {
              width: dimensions.width,
              height: dimensions.height,
              aspectRatio,
              theme,
              showCaptions,
              captionPosition,
              captionStyle,
              showHeadlines,
              totalDuration: renderDuration,
              currentTime: elapsedSec,
              totalScenes: scenes.length,
              mediaElement: mediaEl,
              watermarkImage: watermarkImgRef.current,
              watermarkPosition,
              showSafeZone: false,
            });
          },
        });

        if (mp4Blob && !exportCancelRef.current && mp4Blob.size > 0) {
          setExportedFileExt('mp4');
          const videoUrl = URL.createObjectURL(mp4Blob);
          objectUrlsRef.current.add(videoUrl);
          setExportedVideoUrl((prev) => {
            if (prev) {
              URL.revokeObjectURL(prev);
              objectUrlsRef.current.delete(prev);
            }
            return videoUrl;
          });
          return;
        }
      }

      // 3. Fallback / WebM export via MediaRecorder + mixed Web Audio
      if (typeof MediaRecorder === 'undefined') {
        throw new Error(
          'Video export is not supported in this browser. Try Chrome, Edge, or Firefox.'
        );
      }

      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = dimensions.width;
      exportCanvas.height = dimensions.height;
      const ctx = exportCanvas.getContext('2d');
      if (!ctx) throw new Error('Unable to initialize canvas for export.');

      const canvasStream = exportCanvas.captureStream(30);
      const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

      let audioCtx: AudioContext | null = null;
      const activeSources: AudioBufferSourceNode[] = [];

      if (hasAnyAudio) {
        audioCtx = new AudioContext();
        const dest = audioCtx.createMediaStreamDestination();

        if (voiceBuffer) {
          const vGain = audioCtx.createGain();
          vGain.gain.value = voiceVolume;
          const vSrc = audioCtx.createBufferSource();
          vSrc.buffer = voiceBuffer;
          vSrc.connect(vGain);
          vGain.connect(dest);
          activeSources.push(vSrc);
        }

        if (hasBgm) {
          const bgmBuf =
            bgmPreset === 'custom'
              ? customBgmBufferRef.current
              : synthesizeBgmBuffer(audioCtx, bgmPreset, renderDuration);
          if (bgmBuf) {
            const bGain = audioCtx.createGain();
            bGain.gain.value = computeDuckedGain(
              bgmVolume,
              Boolean(voiceBuffer),
              autoDuckBgm
            );
            const bSrc = audioCtx.createBufferSource();
            bSrc.buffer = bgmBuf;
            bSrc.loop = true;
            bSrc.connect(bGain);
            bGain.connect(dest);
            activeSources.push(bSrc);
          }
        }

        tracks.push(...dest.stream.getAudioTracks());
      }

      const combinedStream = new MediaStream(tracks);
      const mimeCandidates =
        exportFormat === 'mp4'
          ? [
              'video/mp4',
              'video/webm;codecs=vp9,opus',
              'video/webm;codecs=vp8,opus',
              'video/webm',
            ]
          : [
              'video/webm;codecs=vp9,opus',
              'video/webm;codecs=vp8,opus',
              'video/webm',
              'video/mp4',
            ];
      const chosenMime =
        mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
      const isMp4 = chosenMime.includes('mp4');
      setExportedFileExt(isMp4 ? 'mp4' : 'webm');

      if (exportFormat === 'mp4' && !isMp4) {
        setExportNote(
          'Browser lacks native H.264/AAC WebCodecs support; exported cleanly as .WEBM.'
        );
      }

      const recorder = chosenMime
        ? new MediaRecorder(combinedStream, {
            mimeType: chosenMime,
            videoBitsPerSecond: 3_500_000,
          })
        : new MediaRecorder(combinedStream);
      recorderRef.current = recorder;

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      const recordingDone = new Promise<Blob>((resolve, reject) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: chosenMime || 'video/webm' }));
        };
        recorder.onerror = () => {
          reject(new Error('MediaRecorder encountered an error during export.'));
        };
      });

      recorder.start(250);
      if (audioCtx) {
        if (audioCtx.state === 'suspended') {
          await audioCtx.resume();
        }
        activeSources.forEach((src) => src.start(0));
      }

      const startMs = performance.now();
      await new Promise<void>((resolve) => {
        const step = () => {
          if (exportCancelRef.current) {
            resolve();
            return;
          }
          const elapsedSec = (performance.now() - startMs) / 1000;
          const pct = Math.min(99, Math.round((elapsedSec / renderDuration) * 100));
          setExportProgress(pct);

          const frameState = getPlaybackFrameState(scenes, elapsedSec);
          const mediaEl = frameState.scene?.mediaUrl
            ? mediaCacheRef.current.get(frameState.scene.mediaUrl) ?? null
            : null;
          if (mediaEl instanceof HTMLVideoElement && frameState.scene) {
            const targetT = frameState.scene.trimStartSeconds + frameState.localTime;
            const modT =
              mediaEl.duration && Number.isFinite(mediaEl.duration) && mediaEl.duration > 0
                ? targetT % mediaEl.duration
                : targetT;
            if (mediaEl.paused) {
              void mediaEl.play().catch(() => {});
            }
            if (Math.abs(mediaEl.currentTime - modT) > 0.35) {
              mediaEl.currentTime = modT;
            }
          }

          renderVideoFrame(ctx, frameState, {
            width: dimensions.width,
            height: dimensions.height,
            aspectRatio,
            theme,
            showCaptions,
            captionPosition,
            captionStyle,
            showHeadlines,
            totalDuration: renderDuration,
            currentTime: elapsedSec,
            totalScenes: scenes.length,
            mediaElement: mediaEl,
            watermarkImage: watermarkImgRef.current,
            watermarkPosition,
            showSafeZone: false,
          });

          if (elapsedSec >= renderDuration) {
            setExportProgress(100);
            resolve();
            return;
          }
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });

      activeSources.forEach((src) => {
        try {
          src.stop();
        } catch {
          // ignore if already stopped
        }
      });
      if (audioCtx) {
        await audioCtx.close().catch(() => {});
      }

      if (recorder.state !== 'inactive') {
        recorder.stop();
      }

      const blob = await recordingDone;
      if (!exportCancelRef.current && blob.size > 0) {
        const videoUrl = URL.createObjectURL(blob);
        objectUrlsRef.current.add(videoUrl);
        setExportedVideoUrl((prev) => {
          if (prev) {
            URL.revokeObjectURL(prev);
            objectUrlsRef.current.delete(prev);
          }
          return videoUrl;
        });
      }
    } catch (err: unknown) {
      setExportError(
        err instanceof Error ? err.message : 'Unable to export video right now.'
      );
    } finally {
      setIsExporting(false);
      recorderRef.current = null;
    }
  };

  const activeFrame = useMemo(
    () => getPlaybackFrameState(scenes, effectiveTime),
    [scenes, effectiveTime]
  );

  return (
    <section
      id="video-editor"
      aria-labelledby="video-editor-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
    >
      {/* Header & Global Sync Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="font-mono text-[11px] font-semibold text-teal-700">
            STEP 04 · NLE CANVAS COMPOSER ({dimensions.width}×{dimensions.height} · 30 fps)
          </p>
          <h2
            id="video-editor-heading"
            className="mt-1 font-display text-xl font-semibold text-slate-900"
          >
            Video Generation &amp; Scene Studio
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {activeTake ? (
              <>
                Synced to <span className="font-medium text-slate-900">{activeTake.title}</span> ·{' '}
                <span className="font-mono tabular-nums font-medium text-teal-700">
                  {formatDuration(totalDuration)}
                </span>{' '}
                · {scenes.length} scenes
                {watermarkResource ? ` · Logo: ${watermarkResource.name}` : ''}
              </>
            ) : (
              <>
                Previewing estimated timing ({scenes.length} scenes ·{' '}
                <span className="font-mono tabular-nums font-medium text-teal-700">
                  {formatDuration(totalDuration)}
                </span>
                ). Generate Hinglish audio to bake voiceover into your video.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onBackToAudio && (
            <button
              type="button"
              onClick={onBackToAudio}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Voice &amp; Audio</span>
            </button>
          )}

          {!activeTake && (
            <button
              type="button"
              onClick={onGenerateAudioAndSync}
              disabled={isGeneratingAudio}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-700 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isGeneratingAudio ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {isGeneratingAudio ? 'Synthesizing...' : 'Generate Audio & Sync'}
              </span>
            </button>
          )}

          {assignableResources.length > 0 && (
            <button
              type="button"
              onClick={handleAutoFillFromResources}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 whitespace-nowrap shrink-0"
            >
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Auto-Fill Resources</span>
            </button>
          )}

          <button
            type="button"
            disabled={isGeneratingAllVisuals || scenes.length === 0}
            onClick={handleGenerateAllVisualCards}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isGeneratingAllVisuals ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isGeneratingAllVisuals ? 'Generating Cards...' : 'AI Cards (All)'}</span>
          </button>

          <button
            type="button"
            onClick={onResyncFromScript}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-700 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Re-sync Beats</span>
          </button>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-700 whitespace-nowrap shrink-0">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clip to All</span>
            <input
              type="file"
              accept="video/*,image/*"
              className="sr-only"
              onChange={(e) => {
                handleUploadMedia(e.target.files?.[0], 'all');
                e.currentTarget.value = '';
              }}
            />
          </label>
        </div>
      </div>

      {/* Format, Theme, Caption Style & BGM Mixer Toolbar */}
      <div className="mt-5 grid grid-cols-1 gap-4 border-b border-slate-200 pb-5 md:grid-cols-12">
        <div className="md:col-span-3">
          <span className="block text-xs font-medium text-slate-600">
            Video Aspect Ratio
          </span>
          <div
            role="group"
            aria-label="Video aspect ratio"
            className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
          >
            {(
              [
                { id: '9:16', label: '9:16 Reel' },
                { id: '16:9', label: '16:9 Wide' },
                { id: '1:1', label: '1:1 Sq' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAspectRatio(opt.id)}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  aspectRatio === opt.id
                    ? 'bg-teal-600 text-white font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-3">
          <span className="block text-xs font-medium text-slate-600">
            Canvas Palette
          </span>
          <div
            role="group"
            aria-label="Video visual theme"
            className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
          >
            {(
              [
                { id: 'clean-light', label: 'Light' },
                { id: 'studio-dark', label: 'Dark' },
                { id: 'teal-brand', label: 'Teal' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  theme === opt.id
                    ? 'bg-teal-600 text-white font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-4">
          <span className="block text-xs font-medium text-slate-600">
            Synced Captions, Guides &amp; Logo
          </span>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 pt-0.5">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={showCaptions}
                onChange={(e) => setShowCaptions(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 bg-white accent-teal-600"
              />
              <span>Captions</span>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={showHeadlines}
                onChange={(e) => setShowHeadlines(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 bg-white accent-teal-600"
              />
              <span>Headlines</span>
            </label>

            <label
              title="Preview-only Reels/Shorts safe zone guide"
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700"
            >
              <input
                type="checkbox"
                checked={showSafeZone}
                onChange={(e) => setShowSafeZone(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 bg-white accent-teal-600"
              />
              <span>Safe Frame</span>
            </label>

            <select
              aria-label="Caption style"
              value={captionStyle}
              disabled={!showCaptions}
              onChange={(e) => setCaptionStyle(e.target.value as CaptionStyle)}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 disabled:opacity-50"
            >
              {CAPTION_STYLE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Caption position"
              value={captionPosition}
              disabled={!showCaptions}
              onChange={(e) => setCaptionPosition(e.target.value as CaptionPosition)}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 disabled:opacity-50"
            >
              <option value="bottom">Bottom</option>
              <option value="center">Center</option>
              <option value="top">Top</option>
            </select>

            {watermarkResource && (
              <select
                aria-label="Brand logo corner"
                value={watermarkPosition}
                onChange={(e) =>
                  setWatermarkPosition(e.target.value as WatermarkPosition)
                }
                className="rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-xs font-medium text-amber-900"
              >
                {WATERMARK_POSITIONS.map((pos) => (
                  <option key={pos.id} value={pos.id}>
                    Logo: {pos.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="md:col-span-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <label htmlFor="voice-volume-slider">Voice Mix</label>
            <span className="font-mono tabular-nums font-medium text-teal-700">
              {Math.round(voiceVolume * 100)}%
            </span>
          </div>
          <input
            id="voice-volume-slider"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={voiceVolume}
            onChange={(e) => setVoiceVolume(Number(e.target.value))}
            className="mt-3 h-1.5 w-full cursor-pointer accent-teal-600"
          />
        </div>

        {/* BGM Audio Track & Ducking Strip */}
        <div className="md:col-span-12 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-teal-700">
              <Music className="h-3.5 w-3.5" aria-hidden="true" />
              <span>BACKGROUND MUSIC</span>
            </span>

            <select
              aria-label="Background music preset"
              value={bgmPreset}
              onChange={(e) => setBgmPreset(e.target.value as BgmPresetId)}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900"
            >
              {BGM_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} — {p.description}
                </option>
              ))}
              {customBgmName && (
                <option value="custom">Custom: {customBgmName}</option>
              )}
            </select>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-700 whitespace-nowrap shrink-0">
              <Upload className="h-3 w-3" aria-hidden="true" />
              <span>{customBgmName ? 'Change BGM' : 'Upload MP3/WAV'}</span>
              <input
                type="file"
                accept="audio/*"
                className="sr-only"
                onChange={(e) => {
                  void handleUploadCustomBgm(e.target.files?.[0]);
                  e.currentTarget.value = '';
                }}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <label
                htmlFor="bgm-volume-slider"
                className="text-xs font-medium text-slate-600 whitespace-nowrap"
              >
                BGM Vol
              </label>
              <input
                id="bgm-volume-slider"
                type="range"
                min={0}
                max={0.6}
                step={0.02}
                value={bgmVolume}
                disabled={bgmPreset === 'none'}
                onChange={(e) => setBgmVolume(Number(e.target.value))}
                className="w-24 h-1.5 cursor-pointer accent-teal-600 disabled:opacity-40"
              />
              <span className="w-9 font-mono text-[11px] tabular-nums font-medium text-teal-700">
                {Math.round(bgmVolume * 100)}%
              </span>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={autoDuckBgm}
                disabled={bgmPreset === 'none'}
                onChange={(e) => setAutoDuckBgm(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 bg-white accent-teal-600 disabled:opacity-40"
              />
              <span>Auto-Duck under Voice</span>
            </label>
          </div>
        </div>
      </div>

      {/* Main 2-Column NLE Video Workspace */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Canvas Monitor Stage & Export */}
        <div className="lg:col-span-5">
          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-100 p-4">
            <canvas
              ref={previewCanvasRef}
              width={dimensions.width}
              height={dimensions.height}
              data-testid="video-preview-canvas"
              className={`max-h-[460px] w-auto rounded-lg border border-slate-300 shadow-lg ${
                aspectRatio === '9:16'
                  ? 'aspect-[9/16]'
                  : aspectRatio === '16:9'
                    ? 'aspect-[16/9] w-full'
                    : 'aspect-square'
              }`}
            />
          </div>

          {/* Video Timeline Scrubber & Transport */}
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>
                Scene{' '}
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {activeFrame.sceneIndex + 1}/{Math.max(1, scenes.length)}
                </span>
              </span>
              <span className="font-mono tabular-nums font-medium text-teal-700">
                {formatDuration(effectiveTime)} / {formatDuration(totalDuration)}
              </span>
            </div>

            <input
              type="range"
              aria-label="Video timeline scrubber"
              min={0}
              max={Math.max(0.5, totalDuration)}
              step={0.05}
              value={Math.min(effectiveTime, totalDuration)}
              onChange={(e) => handleSeek(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-teal-600"
            />

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label={effectivePlaying ? 'Pause video preview' : 'Play video preview'}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  {effectivePlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Preview</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleSeek(0)}
                  aria-label="Reset video preview to start"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Start</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label="Export video format"
                  value={exportFormat}
                  disabled={isExporting}
                  onChange={(e) => setExportFormat(e.target.value as 'mp4' | 'webm')}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-900 disabled:opacity-50"
                >
                  <option value="mp4">.MP4</option>
                  <option value="webm">.WEBM</option>
                </select>

                {isExporting ? (
                  <button
                    key="cancel-export"
                    type="button"
                    onClick={handleCancelExport}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-800 transition-colors hover:bg-rose-100 whitespace-nowrap shrink-0"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="font-mono tabular-nums">
                      Cancel ({exportProgress}%)
                    </span>
                  </button>
                ) : (
                  <button
                    key="start-export"
                    type="button"
                    onClick={handleExportVideo}
                    disabled={scenes.length === 0}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-700 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {activeTake || bgmPreset !== 'none'
                        ? `Export .${exportFormat.toUpperCase()}`
                        : `Export Silent .${exportFormat.toUpperCase()}`}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Subtitle Track Download Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <FileText className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                <span>Synced Subtitles</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={scenes.length === 0}
                  onClick={() => handleDownloadSubtitles('srt')}
                  className="rounded border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-700 disabled:opacity-40"
                >
                  Download .SRT
                </button>
                <button
                  type="button"
                  disabled={scenes.length === 0}
                  onClick={() => handleDownloadSubtitles('vtt')}
                  className="rounded border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-700 disabled:opacity-40"
                >
                  Download .VTT
                </button>
              </div>
            </div>

            {exportError && (
              <p role="alert" className="text-xs font-medium text-rose-700">
                {exportError}
              </p>
            )}

            {exportNote && (
              <p className="text-xs font-medium text-amber-800">{exportNote}</p>
            )}

            {exportedVideoUrl && !isExporting && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs">
                <span className="font-medium text-slate-900">
                  Video rendered and ready to download.
                </span>
                <a
                  href={exportedVideoUrl}
                  download={`${fileSlug}.${exportedFileExt}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-teal-800 underline underline-offset-2 hover:text-teal-950 whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download .{exportedFileExt.toUpperCase()}</span>
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Right: Proportional Visual Timeline Track + Scene Inspector */}
        <div className="lg:col-span-7">
          {/* Proportional Visual Scene Track Strip */}
          {scenes.length > 0 && (
            <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between gap-2 pb-2 font-mono text-[10px] text-slate-500">
                <span className="font-semibold">MULTI-SCENE TIMELINE TRACK</span>
                <span className="font-semibold text-teal-700 tabular-nums">
                  {formatDuration(totalDuration)} total
                </span>
              </div>
              <div className="flex w-full items-stretch gap-1 overflow-x-auto pb-1">
                {scenes.map((scene, idx) => {
                  const isActive = activeFrame.sceneIndex === idx;
                  const share = Math.max(
                    1,
                    Math.round((scene.durationSeconds / Math.max(1, totalDuration)) * 100)
                  );
                  return (
                    <button
                      key={`track-${scene.id}`}
                      type="button"
                      onClick={() => handleJumpToScene(idx)}
                      style={{ flexGrow: share }}
                      className={`min-w-[68px] rounded-md border px-2 py-1.5 text-left transition-colors ${
                        isActive
                          ? 'border-teal-600 bg-teal-50 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                        <span
                          className={
                            isActive ? 'text-teal-700 font-semibold' : 'text-slate-500'
                          }
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="tabular-nums text-slate-500">
                          {scene.durationSeconds.toFixed(1)}s
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[10px] font-medium">
                        {scene.mediaType === 'kinetic' ? scene.headline : scene.mediaName}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div className="flex items-center gap-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Scene Inspector ({scenes.length} Beats)
              </h3>
              <span className="hidden sm:inline text-xs text-slate-500">
                Edit headlines, motions, AI cards, or attach clips
              </span>
            </div>

            <button
              type="button"
              onClick={handleAddScene}
              className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Scene</span>
            </button>
          </div>

          {scenes.length === 0 ? (
            <p className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
              Write or generate a Hinglish script first, then click Re-sync Beats to populate
              scenes.
            </p>
          ) : (
            <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
              {scenes.map((scene, idx) => {
                const isSelected =
                  resolvedSelectedSceneId === scene.id || activeFrame.sceneIndex === idx;
                const isGeneratingThisCard = generatingVisualSceneId === scene.id;

                return (
                  <div
                    key={scene.id}
                    className={`rounded-lg border p-3.5 transition-colors ${
                      isSelected
                        ? 'border-teal-600 bg-teal-50/40'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleJumpToScene(idx)}
                        className="inline-flex items-center gap-2.5 text-left text-xs font-semibold text-slate-900 hover:text-teal-700"
                      >
                        <span className="relative flex h-8 w-12 shrink-0 items-center justify-center overflow-hidden rounded border border-slate-300 bg-white text-[10px] font-mono text-teal-700">
                          {scene.mediaType === 'image' && scene.mediaUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={scene.mediaUrl}
                              alt={scene.headline}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : scene.mediaType === 'video' && scene.mediaUrl ? (
                            <video
                              src={scene.mediaUrl}
                              muted
                              playsInline
                              preload="metadata"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span>{String(idx + 1).padStart(2, '0')}</span>
                          )}
                        </span>
                        <div>
                          <span className="font-mono text-teal-700 tabular-nums">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>{' '}
                          <span>Jump to Scene</span>
                          <span className="block font-normal text-slate-500">
                            {scene.mediaType === 'kinetic' ? 'Kinetic Slide' : scene.mediaName}
                          </span>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDuplicateScene(scene.id)}
                          aria-label={`Duplicate scene ${idx + 1}`}
                          title="Duplicate scene"
                          className="rounded border border-slate-200 bg-white p-1 text-slate-600 hover:border-teal-600 hover:text-teal-700"
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveScene(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move scene ${idx + 1} up`}
                          className="rounded border border-slate-200 bg-white p-1 text-slate-600 hover:border-slate-300 disabled:opacity-40"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveScene(idx, 1)}
                          disabled={idx === scenes.length - 1}
                          aria-label={`Move scene ${idx + 1} down`}
                          className="rounded border border-slate-200 bg-white p-1 text-slate-600 hover:border-slate-300 disabled:opacity-40"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteScene(scene.id)}
                          disabled={scenes.length <= 1}
                          aria-label={`Delete scene ${idx + 1}`}
                          title="Delete scene"
                          className="rounded border border-slate-200 bg-white p-1 text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <label
                          htmlFor={`headline-${scene.id}`}
                          className="block text-xs font-medium text-slate-600"
                        >
                          On-Screen Headline
                        </label>
                        <input
                          id={`headline-${scene.id}`}
                          type="text"
                          value={scene.headline}
                          onChange={(e) => {
                            const val = e.target.value;
                            onUpdateScenes((prev) =>
                              prev.map((s) =>
                                s.id === scene.id ? { ...s, headline: val } : s
                              )
                            );
                          }}
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`duration-${scene.id}`}
                          className="block text-xs font-medium text-slate-600"
                        >
                          Sec
                        </label>
                        <input
                          id={`duration-${scene.id}`}
                          type="number"
                          min={0.8}
                          max={60}
                          step={0.2}
                          value={scene.durationSeconds}
                          onChange={(e) => {
                            const num = Number(e.target.value);
                            if (Number.isFinite(num)) {
                              onUpdateScenes((prev) =>
                                rebalanceSceneDuration(prev, scene.id, num)
                              );
                            }
                          }}
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label
                          htmlFor={`transition-${scene.id}`}
                          className="block text-xs font-medium text-slate-600"
                        >
                          Transition
                        </label>
                        <select
                          id={`transition-${scene.id}`}
                          value={scene.transition}
                          onChange={(e) => {
                            const nextTrans = e.target.value as VideoTransition;
                            onUpdateScenes((prev) =>
                              prev.map((s) =>
                                s.id === scene.id ? { ...s, transition: nextTrans } : s
                              )
                            );
                          }}
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                        >
                          <option value="fade">Crossfade</option>
                          <option value="cut">Hard Cut</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor={`motion-${scene.id}`}
                          className="block text-xs font-medium text-slate-600"
                        >
                          Motion
                        </label>
                        <select
                          id={`motion-${scene.id}`}
                          value={scene.motion ?? 'zoom-in'}
                          onChange={(e) => {
                            const nextMotion = e.target.value as SceneMotion;
                            onUpdateScenes((prev) =>
                              prev.map((s) =>
                                s.id === scene.id ? { ...s, motion: nextMotion } : s
                              )
                            );
                          }}
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                        >
                          {MOTION_OPTIONS.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="mt-2.5">
                      <label
                        htmlFor={`caption-${scene.id}`}
                        className="block text-xs font-medium text-slate-600"
                      >
                        Synced Caption Text
                      </label>
                      <input
                        id={`caption-${scene.id}`}
                        type="text"
                        value={scene.captionText}
                        onChange={(e) => {
                          const val = e.target.value;
                          onUpdateScenes((prev) =>
                            prev.map((s) =>
                              s.id === scene.id ? { ...s, captionText: val } : s
                            )
                          );
                        }}
                        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </div>

                    {/* Scene Media Clip Controls */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-700 whitespace-nowrap shrink-0">
                          {scene.mediaType === 'image' ? (
                            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Film className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {scene.mediaType === 'kinetic'
                              ? 'Upload Video / Image'
                              : 'Replace Clip'}
                          </span>
                          <input
                            type="file"
                            accept="video/*,image/*"
                            className="sr-only"
                            onChange={(e) => {
                              handleUploadMedia(e.target.files?.[0], scene.id);
                              e.currentTarget.value = '';
                            }}
                          />
                        </label>

                        <button
                          type="button"
                          disabled={isGeneratingThisCard || isGeneratingAllVisuals}
                          onClick={() => handleGenerateAiVisualCard(scene)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100 disabled:opacity-50 whitespace-nowrap shrink-0"
                        >
                          {isGeneratingThisCard ? (
                            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                          ) : (
                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>{isGeneratingThisCard ? 'Creating...' : 'AI Card'}</span>
                        </button>

                        {assignableResources.length > 0 && (
                          <select
                            aria-label={`Pick resource for scene ${idx + 1}`}
                            value=""
                            onChange={(e) => {
                              handleAssignResourceToScene(scene.id, e.target.value);
                            }}
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
                          >
                            <option value="">Pick from Resources...</option>
                            {assignableResources.map((res) => (
                              <option key={res.id} value={res.id}>
                                {res.name} ({res.kind})
                              </option>
                            ))}
                          </select>
                        )}

                        {scene.mediaType !== 'kinetic' && (
                          <button
                            type="button"
                            onClick={() => handleResetSceneMedia(scene.id)}
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-rose-300 hover:text-rose-700 whitespace-nowrap shrink-0"
                          >
                            Use Kinetic Slide
                          </button>
                        )}
                      </div>

                      {scene.mediaType === 'video' && (
                        <div className="flex items-center gap-2">
                          <label
                            htmlFor={`trim-${scene.id}`}
                            className="text-xs text-slate-600 whitespace-nowrap"
                          >
                            Clip Start (s)
                          </label>
                          <input
                            id={`trim-${scene.id}`}
                            type="number"
                            min={0}
                            step={0.5}
                            value={scene.trimStartSeconds}
                            onChange={(e) => {
                              const trimVal = Math.max(0, Number(e.target.value) || 0);
                              onUpdateScenes((prev) =>
                                prev.map((s) =>
                                  s.id === scene.id
                                    ? { ...s, trimStartSeconds: trimVal }
                                    : s
                                )
                              );
                            }}
                            className="w-20 rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs tabular-nums text-slate-900"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
