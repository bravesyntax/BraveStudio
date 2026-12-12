'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ArrowRight,
  ArrowLeft,
  Film,
  BookmarkPlus,
  FolderOpen,
  Trash2,
  Download,
  Upload,
} from 'lucide-react';
import {
  DEFAULT_HINGLISH_SCRIPT,
  HINGLISH_STYLE_PRESETS,
  PacingMode,
  RegionalFlavor,
  SCRIPT_PRESETS,
  ScriptPreset,
  SynthesisMode,
  TopicStarterIdea,
  VOICE_PROFILES,
  VoiceName,
  analyzeHinglishScript,
  extractWavPeaks,
  validateTtsPayload,
} from '@/lib/hinglish-tts';
import type { ScriptRewriteAction } from '@/app/api/script/rewrite/route';
import { AppViewMode, HeaderBar, StudioStep } from './HeaderBar';
import { HomeOverview, StudioLaunchSeed } from './HomeOverview';
import { TopicResourcesPanel } from './TopicResourcesPanel';
import { ScriptEditorPanel } from './ScriptEditorPanel';
import { VoiceControlsPanel } from './VoiceControlsPanel';
import { AudioPlayerPanel, GeneratedTake } from './AudioPlayerPanel';
import { TakesHistoryList } from './TakesHistoryList';
import { VideoEditorPanel } from './VideoEditorPanel';
import {
  AspectRatio,
  CaptionPosition,
  CaptionStyle,
  MediaResource,
  SceneTheme,
  VideoScene,
  WatermarkPosition,
  assignResourcesToScenes,
  buildVideoScenesFromScript,
  toFileSlug,
} from '@/lib/video-editor';
import type { BgmPresetId } from '@/lib/bgm-synth';
import {
  StudioProjectSnapshot,
  deleteProjectSnapshot,
  listSavedProjects,
  loadDraftFromStorage,
  saveDraftToStorage,
  saveProjectSnapshot,
} from '@/lib/project-storage';

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

const STUDIO_STEPS: { step: StudioStep; title: string; subtitle: string }[] = [
  { step: 1, title: 'Topic & Resources', subtitle: 'Idea + clips & notes' },
  { step: 2, title: 'Edit Script', subtitle: 'Hinglish beats' },
  { step: 3, title: 'Voice & Audio', subtitle: 'Preview & render WAV' },
  { step: 4, title: 'Video Studio', subtitle: 'Edit & export reel' },
];

interface VaaniStudioClientProps {
  initialViewMode?: AppViewMode;
  initialStep?: StudioStep;
}

export function VaaniStudioClient({
  initialViewMode = 'home',
  initialStep = 1,
}: VaaniStudioClientProps) {
  const [viewMode, setViewMode] = useState<AppViewMode>(initialViewMode);
  const [activeStep, setActiveStep] = useState<StudioStep>(initialStep);

  // Project identity & Step 1 state
  const [projectName, setProjectName] = useState<string>('COD RTO Reel — Online Dukaan');
  const [topic, setTopic] = useState<string>(
    'Explain why 10 COD orders at 499 still lose money when 3 orders return (RTO), and pitch the Online Dukaan ebook.'
  );
  const [targetDuration, setTargetDuration] = useState<15 | 30 | 45 | 60>(45);
  const [resourceNotes, setResourceNotes] = useState<string>(
    'Product cost: 180 INR, Shipping: 70 INR, Packing: 20 INR, Gateway: 10 INR, Ads: 150 INR, 3/10 COD RTO = -447 INR loss.'
  );
  const [resources, setResources] = useState<MediaResource[]>([]);
  const [isGeneratingScript, setIsGeneratingScript] = useState<boolean>(false);
  const [scriptError, setScriptError] = useState<string | null>(null);

  // Step 2 & 3: Script & Hinglish Audio
  const [script, setScript] = useState<string>(DEFAULT_HINGLISH_SCRIPT);
  const [activePresetId, setActivePresetId] = useState<string>('online-dukaan');
  const [mode, setMode] = useState<SynthesisMode>('single');
  const [voiceName, setVoiceName] = useState<VoiceName>('Fenrir');
  const [secondaryVoiceName, setSecondaryVoiceName] = useState<VoiceName>('Kore');
  const [styleId, setStyleId] = useState<string>('d2c-hook');
  const [regionalFlavor, setRegionalFlavor] = useState<RegionalFlavor>('pan-india');
  const [pacing, setPacing] = useState<PacingMode>('natural');
  const [expressive, setExpressive] = useState<boolean>(false);
  const [customStyleNote, setCustomStyleNote] = useState<string>('');

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatingLabel, setGeneratingLabel] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isRewriting, setIsRewriting] = useState<boolean>(false);
  const [rewritingAction, setRewritingAction] = useState<ScriptRewriteAction | null>(null);
  const [rewriteError, setRewriteError] = useState<string | null>(null);

  const [takes, setTakes] = useState<GeneratedTake[]>([]);
  const [activeTakeId, setActiveTakeId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);

  // Step 4: Script-Synced Video Scenes, Styling & BGM Mixer (Light Theme primary!)
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [theme, setTheme] = useState<SceneTheme>('clean-light');
  const [captionStyle, setCaptionStyle] = useState<CaptionStyle>('boxed');
  const [captionPosition, setCaptionPosition] = useState<CaptionPosition>('bottom');
  const [showCaptions, setShowCaptions] = useState<boolean>(true);
  const [showHeadlines, setShowHeadlines] = useState<boolean>(true);
  const [watermarkPosition, setWatermarkPosition] =
    useState<WatermarkPosition>('top-right');
  const [bgmPreset, setBgmPreset] = useState<BgmPresetId>('none');
  const [bgmVolume, setBgmVolume] = useState<number>(0.24);
  const [autoDuckBgm, setAutoDuckBgm] = useState<boolean>(true);
  const [scenes, setScenes] = useState<VideoScene[]>(() =>
    buildVideoScenesFromScript(DEFAULT_HINGLISH_SCRIPT, 41)
  );

  // Saved project snapshots & auto-save state
  const [savedProjects, setSavedProjects] = useState<StudioProjectSnapshot[]>([]);
  const [isProjectsDrawerOpen, setIsProjectsDrawerOpen] = useState<boolean>(false);
  const [draftStatusText, setDraftStatusText] = useState<string | null>(null);
  const hasHydratedDraftRef = useRef<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const takeCounterRef = useRef<number>(1);
  const resourceCounterRef = useRef<number>(1);
  const urlsToRevokeRef = useRef<Set<string>>(new Set());

  const analysis = useMemo(() => analyzeHinglishScript(script, pacing), [script, pacing]);

  const activeTake = useMemo(
    () => takes.find((t) => t.id === activeTakeId) ?? null,
    [takes, activeTakeId]
  );

  // Sync audio element playback rate & source
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = playbackRate;
  }, [playbackRate, activeTakeId]);

  const hasMountedScrollRef = useRef<boolean>(false);

  useEffect(() => {
    const urls = urlsToRevokeRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  // Load saved snapshots & last auto-saved draft on mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSavedProjects(listSavedProjects());
      const draft = loadDraftFromStorage();
      if (draft) {
        if (draft.name && draft.name !== 'Auto-Saved Draft') setProjectName(draft.name);
        if (draft.topic) setTopic(draft.topic);
        if (draft.targetDuration) setTargetDuration(draft.targetDuration);
        if (typeof draft.resourceNotes === 'string') setResourceNotes(draft.resourceNotes);
        if (draft.script) setScript(draft.script);
        if (draft.activePresetId) setActivePresetId(draft.activePresetId);
        if (draft.mode) setMode(draft.mode);
        if (draft.voiceName) setVoiceName(draft.voiceName);
        if (draft.secondaryVoiceName) setSecondaryVoiceName(draft.secondaryVoiceName);
        if (draft.styleId) setStyleId(draft.styleId);
        if (draft.regionalFlavor) setRegionalFlavor(draft.regionalFlavor);
        if (draft.pacing) setPacing(draft.pacing);
        if (typeof draft.expressive === 'boolean') setExpressive(draft.expressive);
        if (typeof draft.customStyleNote === 'string') setCustomStyleNote(draft.customStyleNote);
        if (draft.aspectRatio) setAspectRatio(draft.aspectRatio);
        if (draft.theme) setTheme(draft.theme);
        if (draft.captionStyle) setCaptionStyle(draft.captionStyle);
        if (draft.captionPosition) setCaptionPosition(draft.captionPosition);
        if (typeof draft.showCaptions === 'boolean') setShowCaptions(draft.showCaptions);
        if (typeof draft.showHeadlines === 'boolean') setShowHeadlines(draft.showHeadlines);
        if (draft.watermarkPosition) setWatermarkPosition(draft.watermarkPosition);
        if (draft.bgmPreset) setBgmPreset(draft.bgmPreset);
        if (typeof draft.bgmVolume === 'number') setBgmVolume(draft.bgmVolume);
        if (typeof draft.autoDuckBgm === 'boolean') setAutoDuckBgm(draft.autoDuckBgm);
        if (Array.isArray(draft.scenes) && draft.scenes.length > 0) {
          setScenes(draft.scenes);
        }
      }
      hasHydratedDraftRef.current = true;
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const buildCurrentSnapshot = useCallback(
    (nameOverride?: string): StudioProjectSnapshot => ({
      id: `proj-${Date.now()}`,
      name:
        nameOverride ||
        projectName.trim() ||
        (topic.trim() ? topic.trim().slice(0, 42) : 'Untitled Hinglish Reel'),
      updatedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      topic,
      targetDuration,
      resourceNotes,
      script,
      activePresetId,
      mode,
      voiceName,
      secondaryVoiceName,
      styleId,
      regionalFlavor,
      pacing,
      expressive,
      customStyleNote,
      aspectRatio,
      theme,
      captionStyle,
      captionPosition,
      showCaptions,
      showHeadlines,
      watermarkPosition,
      bgmPreset,
      bgmVolume,
      autoDuckBgm,
      scenes,
    }),
    [
      activePresetId,
      aspectRatio,
      autoDuckBgm,
      bgmPreset,
      bgmVolume,
      captionPosition,
      captionStyle,
      customStyleNote,
      expressive,
      mode,
      pacing,
      projectName,
      regionalFlavor,
      resourceNotes,
      scenes,
      script,
      secondaryVoiceName,
      showCaptions,
      showHeadlines,
      styleId,
      targetDuration,
      theme,
      topic,
      voiceName,
      watermarkPosition,
    ]
  );

  // Debounced auto-save draft to localStorage
  useEffect(() => {
    if (!hasHydratedDraftRef.current) return;
    const timer = window.setTimeout(() => {
      saveDraftToStorage(buildCurrentSnapshot());
    }, 500);
    return () => window.clearTimeout(timer);
  }, [buildCurrentSnapshot]);

  useEffect(() => {
    if (!hasMountedScrollRef.current) {
      hasMountedScrollRef.current = true;
      return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [viewMode, activeStep]);

  const handleSelectStarterIdea = (idea: TopicStarterIdea) => {
    setProjectName(idea.title);
    setTopic(idea.topic);
    setResourceNotes(idea.resourceNotes);
    setTargetDuration(idea.durationSeconds);
    setMode(idea.mode);
    setStyleId(idea.styleId);
    setScriptError(null);
  };

  const handleUploadResources = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;

    const added: MediaResource[] = [];
    for (const file of Array.from(files)) {
      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');
      if (!isVideo && !isImage) continue;

      const url = URL.createObjectURL(file);
      urlsToRevokeRef.current.add(url);
      added.push({
        id: `res-${Date.now()}-${resourceCounterRef.current++}`,
        name: file.name,
        kind: isVideo ? 'video' : 'image',
        url,
        sizeBytes: file.size,
        useAsWatermark: false,
      });
    }

    if (added.length === 0) {
      setScriptError('Please select MP4, WebM, MOV video or JPG/PNG image files.');
      return;
    }

    setScriptError(null);
    setResources((prev) => [...prev, ...added]);
  }, []);

  const handleToggleWatermark = useCallback((resourceId: string) => {
    setResources((prev) =>
      prev.map((r) => {
        if (r.id === resourceId) {
          return { ...r, useAsWatermark: !r.useAsWatermark };
        }
        return r.useAsWatermark ? { ...r, useAsWatermark: false } : r;
      })
    );
  }, []);

  const handleRemoveResource = useCallback((resourceId: string) => {
    setResources((prev) => {
      const target = prev.find((r) => r.id === resourceId);
      if (target) {
        URL.revokeObjectURL(target.url);
        urlsToRevokeRef.current.delete(target.url);
      }
      return prev.filter((r) => r.id !== resourceId);
    });
  }, []);

  const handleGenerateScript = useCallback(async () => {
    setScriptError(null);
    const trimmedTopic = topic.trim();
    if (!trimmedTopic) {
      setScriptError('Please enter a video topic or choose one of the starter ideas.');
      return;
    }

    setIsGeneratingScript(true);
    try {
      const res = await fetch('/api/script/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: trimmedTopic,
          durationSeconds: targetDuration,
          mode,
          styleId,
          resourceNotes: resourceNotes.trim(),
          resourceAssetNames: resources.map((r) => `${r.name} (${r.kind})`),
        }),
      });

      const data = (await res.json()) as {
        script?: string;
        error?: string;
      };

      if (!res.ok || !data.script) {
        throw new Error(data.error || 'Unable to generate Hinglish script right now.');
      }

      const generated = data.script.trim();
      setScript(generated);
      setActivePresetId('custom');
      setErrorMessage(null);

      const estDuration = analyzeHinglishScript(generated, pacing).estimatedSeconds;
      const syncedScenes = buildVideoScenesFromScript(generated, estDuration);
      setScenes(
        resources.some((r) => !r.useAsWatermark)
          ? assignResourcesToScenes(syncedScenes, resources)
          : syncedScenes
      );
      setActiveStep(2);
    } catch (err: unknown) {
      setScriptError(
        err instanceof Error ? err.message : 'Unable to generate Hinglish script.'
      );
    } finally {
      setIsGeneratingScript(false);
    }
  }, [mode, pacing, resourceNotes, resources, styleId, targetDuration, topic]);

  const playTakeAudio = useCallback(
    async (take: GeneratedTake) => {
      const el = audioRef.current;
      if (!el) return;

      if (el.src !== take.audioUrl) {
        el.src = take.audioUrl;
        el.load();
      }
      el.playbackRate = playbackRate;
      setCurrentTime(0);

      try {
        await el.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    },
    [playbackRate]
  );

  const synthesize = useCallback(
    async (targetText: string, label: string) => {
      setErrorMessage(null);

      const check = validateTtsPayload({
        text: targetText,
        mode: label.startsWith('Beat') ? 'single' : mode,
        voiceName,
        secondaryVoiceName,
      });

      if (!check.ok) {
        setErrorMessage(check.error);
        return;
      }

      setIsGenerating(true);
      setGeneratingLabel(label);

      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: check.text,
            mode: check.mode,
            voiceName: check.voiceName,
            secondaryVoiceName: check.secondaryVoiceName,
            styleId,
            regionalFlavor,
            pacing,
            customStyleNote,
            expressive,
          }),
        });

        const data = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
          model?: string;
          error?: string;
        };

        if (!res.ok || !data.audioBase64) {
          throw new Error(data.error || 'Failed to synthesize Hinglish audio.');
        }

        const wavBytes = base64ToUint8Array(data.audioBase64);
        const blob = new Blob([wavBytes.buffer as ArrayBuffer], {
          type: data.mimeType || 'audio/wav',
        });
        const audioUrl = URL.createObjectURL(blob);
        urlsToRevokeRef.current.add(audioUrl);

        const { peaks, durationSeconds, sampleRate } = extractWavPeaks(wavBytes, 64);

        const primaryVoice =
          VOICE_PROFILES.find((v) => v.id === check.voiceName)?.label ?? check.voiceName;
        const secondaryVoice =
          VOICE_PROFILES.find((v) => v.id === check.secondaryVoiceName)?.label ??
          check.secondaryVoiceName;
        const styleLabel =
          HINGLISH_STYLE_PRESETS.find((s) => s.id === styleId)?.label ?? 'D2C Reel Hook';
        const regionalLabel =
          regionalFlavor === 'mumbai'
            ? 'Mumbai'
            : regionalFlavor === 'delhi'
              ? 'Delhi'
              : 'Pan-India';

        const takeNum = takeCounterRef.current++;
        const preview =
          check.text.length > 90 ? `${check.text.slice(0, 87).trim()}...` : check.text;

        const slug = toFileSlug(projectName || topic, 'bravestudio-hinglish');

        const newTake: GeneratedTake = {
          id: `take-${Date.now()}-${takeNum}`,
          title: `Take ${takeNum} — ${label}`,
          textPreview: preview,
          voiceLabel:
            check.mode === 'multi'
              ? `${primaryVoice} & ${secondaryVoice}`
              : `${primaryVoice} (${check.voiceName})`,
          styleLabel,
          regionalLabel,
          model: data.model || 'gemini-3.8-flash-lite-tts',
          audioUrl,
          fileName: `${slug}-take-${takeNum}.wav`,
          peaks,
          durationSeconds,
          sampleRate,
          sizeBytes: wavBytes.byteLength,
          createdAt: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        };

        setTakes((prev) => [newTake, ...prev]);
        setActiveTakeId(newTake.id);
        setScenes((prev) =>
          buildVideoScenesFromScript(check.text, durationSeconds, prev)
        );
        await playTakeAudio(newTake);
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Unable to generate speech right now.';
        setErrorMessage(message);
      } finally {
        setIsGenerating(false);
        setGeneratingLabel(null);
      }
    },
    [
      customStyleNote,
      expressive,
      mode,
      pacing,
      playTakeAudio,
      projectName,
      regionalFlavor,
      secondaryVoiceName,
      styleId,
      topic,
      voiceName,
    ]
  );

  const handleGenerateFull = useCallback(() => {
    const presetTitle =
      SCRIPT_PRESETS.find((p) => p.id === activePresetId)?.title ?? 'Custom Hinglish Script';
    const label =
      activePresetId === 'custom' ? 'Custom Script' : presetTitle.split('—')[0].trim();
    if (activeStep < 3) {
      setActiveStep(3);
    }
    void synthesize(script, label);
  }, [activePresetId, activeStep, script, synthesize]);

  const handleAuditionBeat = useCallback(
    (beatText: string, beatIndex: number) => {
      void synthesize(beatText, `Beat ${beatIndex + 1}`);
    },
    [synthesize]
  );

  const handleSelectPreset = (preset: ScriptPreset) => {
    setActivePresetId(preset.id);
    setProjectName(preset.title);
    setScript(preset.text);
    setMode(preset.mode);
    setVoiceName(preset.recommendedVoice);
    if (preset.recommendedSecondaryVoice) {
      setSecondaryVoiceName(preset.recommendedSecondaryVoice);
    }
    setStyleId(preset.recommendedStyleId);
    setErrorMessage(null);
    const est = analyzeHinglishScript(preset.text, pacing).estimatedSeconds;
    setScenes((prev) => buildVideoScenesFromScript(preset.text, est, prev));
  };

  const handleChangeScript = (value: string) => {
    setScript(value);
    const matchingPreset = SCRIPT_PRESETS.find((p) => p.text === value);
    setActivePresetId(matchingPreset ? matchingPreset.id : 'custom');
    if (errorMessage) setErrorMessage(null);
  };

  const handleResetDefault = () => {
    const defaultPreset = SCRIPT_PRESETS[0];
    handleSelectPreset(defaultPreset);
  };

  const handleClearScript = () => {
    setScript('');
    setActivePresetId('custom');
    setErrorMessage(null);
  };

  const handleInsertCue = (cue: string) => {
    setScript((prev) => `${prev.trimEnd()}${cue}`);
    setExpressive(true);
  };

  const handleRewriteScript = useCallback(
    async (action: ScriptRewriteAction) => {
      setRewriteError(null);
      setIsRewriting(true);
      setRewritingAction(action);
      try {
        const res = await fetch('/api/script/rewrite', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            script,
            rewriteType: action,
            mode,
          }),
        });
        const data = (await res.json()) as {
          script?: string;
          mode?: SynthesisMode;
          error?: string;
        };
        if (!res.ok || !data.script) {
          throw new Error(data.error || 'Unable to rewrite script right now.');
        }

        const rewritten = data.script.trim();
        const nextMode = data.mode ?? mode;
        setScript(rewritten);
        setMode(nextMode);
        setActivePresetId('custom');
        const est = analyzeHinglishScript(rewritten, pacing).estimatedSeconds;
        setScenes((prev) => buildVideoScenesFromScript(rewritten, est, prev));
      } catch (err: unknown) {
        setRewriteError(
          err instanceof Error ? err.message : 'Unable to rewrite script.'
        );
      } finally {
        setIsRewriting(false);
        setRewritingAction(null);
      }
    },
    [mode, pacing, script]
  );

  const handleSaveSnapshot = useCallback(() => {
    const snap = buildCurrentSnapshot();
    const updated = saveProjectSnapshot(snap);
    setSavedProjects(updated);
    setDraftStatusText(`Saved "${snap.name}"`);
    window.setTimeout(() => setDraftStatusText(null), 2600);
  }, [buildCurrentSnapshot]);

  const handleLoadSnapshot = useCallback((snap: StudioProjectSnapshot) => {
    if (snap.name) setProjectName(snap.name);
    setTopic(snap.topic);
    setTargetDuration(snap.targetDuration);
    setResourceNotes(snap.resourceNotes);
    setScript(snap.script);
    setActivePresetId(snap.activePresetId);
    setMode(snap.mode);
    setVoiceName(snap.voiceName);
    setSecondaryVoiceName(snap.secondaryVoiceName);
    setStyleId(snap.styleId);
    setRegionalFlavor(snap.regionalFlavor);
    setPacing(snap.pacing);
    setExpressive(snap.expressive);
    setCustomStyleNote(snap.customStyleNote);
    setAspectRatio(snap.aspectRatio);
    setTheme(snap.theme);
    setCaptionStyle(snap.captionStyle);
    setCaptionPosition(snap.captionPosition);
    setShowCaptions(snap.showCaptions);
    setShowHeadlines(snap.showHeadlines);
    if (snap.watermarkPosition) setWatermarkPosition(snap.watermarkPosition);
    setBgmPreset(snap.bgmPreset);
    setBgmVolume(snap.bgmVolume);
    setAutoDuckBgm(snap.autoDuckBgm);
    if (Array.isArray(snap.scenes) && snap.scenes.length > 0) {
      setScenes(snap.scenes);
    } else {
      const est = analyzeHinglishScript(snap.script, snap.pacing).estimatedSeconds;
      setScenes(buildVideoScenesFromScript(snap.script, est));
    }
    setIsProjectsDrawerOpen(false);
    setDraftStatusText(`Loaded "${snap.name}"`);
    window.setTimeout(() => setDraftStatusText(null), 2600);
  }, []);

  const handleDeleteSnapshot = useCallback((id: string) => {
    setSavedProjects(deleteProjectSnapshot(id));
  }, []);

  const handleExportProjectJson = useCallback(() => {
    const snap = buildCurrentSnapshot();
    const blob = new Blob([JSON.stringify(snap, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${toFileSlug(snap.name, 'bravestudio-project')}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [buildCurrentSnapshot]);

  const handleImportProjectJson = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as Partial<StudioProjectSnapshot>;
        if (!parsed || typeof parsed.script !== 'string') {
          setDraftStatusText('Invalid project JSON file');
          return;
        }
        const hydrated: StudioProjectSnapshot = {
          ...buildCurrentSnapshot(parsed.name || file.name.replace(/\.json$/i, '')),
          ...parsed,
          id: `proj-${Date.now()}`,
          updatedAt: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        };
        const updated = saveProjectSnapshot(hydrated);
        setSavedProjects(updated);
        handleLoadSnapshot(hydrated);
      } catch {
        setDraftStatusText('Could not read project JSON');
      }
    },
    [buildCurrentSnapshot, handleLoadSnapshot]
  );

  const handleTogglePlay = useCallback(() => {
    const el = audioRef.current;
    if (!el || !activeTake) return;

    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
    } else {
      if (el.src !== activeTake.audioUrl) {
        el.src = activeTake.audioUrl;
        el.load();
      }
      el.playbackRate = playbackRate;
      void el.play().then(
        () => setIsPlaying(true),
        () => setIsPlaying(false)
      );
    }
  }, [activeTake, isPlaying, playbackRate]);

  const handleSeek = useCallback((timeSeconds: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = timeSeconds;
    setCurrentTime(timeSeconds);
  }, []);

  const handleResyncVideo = useCallback(() => {
    const dur = activeTake?.durationSeconds ?? analysis.estimatedSeconds;
    setScenes((prev) => buildVideoScenesFromScript(script, dur, prev));
  }, [activeTake?.durationSeconds, analysis.estimatedSeconds, script]);

  const handleOpenStep = useCallback(
    (step: StudioStep) => {
      if (step === 4) {
        const dur = activeTake?.durationSeconds ?? analysis.estimatedSeconds;
        setScenes((prev) => buildVideoScenesFromScript(script, dur, prev));
      }
      setViewMode('studio');
      setActiveStep(step);
    },
    [activeTake?.durationSeconds, analysis.estimatedSeconds, script]
  );

  const handleLaunchStudio = useCallback(
    (step: StudioStep, seed?: StudioLaunchSeed) => {
      if (seed?.topic) {
        setTopic(seed.topic);
        setProjectName(seed.topic.slice(0, 42));
      }
      if (seed?.durationSeconds) {
        setTargetDuration(seed.durationSeconds);
      }
      if (seed?.aspectRatio) {
        setAspectRatio(seed.aspectRatio);
      }
      handleOpenStep(step);
    },
    [handleOpenStep]
  );

  const handleGoHome = useCallback(() => {
    setViewMode('home');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, []);

  const handleSelectTakeFromHistory = useCallback(
    (take: GeneratedTake) => {
      if (take.id === activeTakeId) {
        handleTogglePlay();
      } else {
        setActiveTakeId(take.id);
        setScenes((prev) =>
          buildVideoScenesFromScript(script, take.durationSeconds, prev)
        );
        void playTakeAudio(take);
      }
    },
    [activeTakeId, handleTogglePlay, playTakeAudio, script]
  );

  const handleDeleteTake = useCallback(
    (takeId: string) => {
      setTakes((prev) => {
        const target = prev.find((t) => t.id === takeId);
        if (target) {
          URL.revokeObjectURL(target.audioUrl);
          urlsToRevokeRef.current.delete(target.audioUrl);
        }
        const remaining = prev.filter((t) => t.id !== takeId);
        if (activeTakeId === takeId) {
          const el = audioRef.current;
          if (el) {
            el.pause();
            el.removeAttribute('src');
          }
          setIsPlaying(false);
          setCurrentTime(0);
          setActiveTakeId(remaining[0]?.id ?? null);
        }
        return remaining;
      });
    },
    [activeTakeId]
  );

  return (
    <div id="top" className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <HeaderBar
        viewMode={viewMode}
        activeStep={activeStep}
        isGeneratingAudio={isGenerating}
        onGoHome={handleGoHome}
        onSelectStep={handleLaunchStudio}
        onQuickGenerateAudio={handleGenerateFull}
      />

      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        className="hidden"
      />

      {viewMode === 'home' ? (
        <main>
          <HomeOverview onLaunchStudio={handleLaunchStudio} />
        </main>
      ) : (
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {/* Sleek 1-Row Project Bar & 4-Step Progress Navigation */}
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="mb-6 border-b border-slate-200 pb-5"
          >
            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
                <div className="flex min-w-[220px] flex-1 max-w-md items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 shadow-xs focus-within:border-teal-600">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-teal-700 shrink-0">
                    Project
                  </span>
                  <input
                    type="text"
                    aria-label="Project title"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="Untitled Hinglish Reel"
                    className="w-full min-w-0 bg-transparent text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-mono tabular-nums">
                  <span>
                    {analysis.wordCount} words · {analysis.beatCount} beats · {takes.length}{' '}
                    takes
                  </span>
                  <span className="text-teal-700 font-medium">
                    {draftStatusText || 'Auto-saved locally'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleSaveSnapshot}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 whitespace-nowrap shrink-0"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save Snapshot</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsProjectsDrawerOpen((prev) => !prev)}
                  aria-expanded={isProjectsDrawerOpen}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
                >
                  <FolderOpen className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                  <span>Projects ({savedProjects.length})</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportProjectJson}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Export JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleGoHome}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Overview</span>
                </button>
              </div>
            </div>

            {isProjectsDrawerOpen && (
              <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                  <span className="font-mono text-xs font-semibold text-teal-700">
                    SAVED STUDIO SNAPSHOTS ({savedProjects.length})
                  </span>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-teal-600 hover:text-teal-700">
                      <Upload className="h-3 w-3 text-teal-600" aria-hidden="true" />
                      <span>Import JSON</span>
                      <input
                        type="file"
                        accept="application/json,.json"
                        className="sr-only"
                        onChange={(e) => {
                          void handleImportProjectJson(e.target.files?.[0]);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsProjectsDrawerOpen(false)}
                      className="text-xs font-medium text-slate-500 hover:text-slate-900"
                    >
                      Close
                    </button>
                  </div>
                </div>
                {savedProjects.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-600">
                    No snapshots saved yet. Click Save Snapshot above to store your current topic,
                    script, voice settings, and scenes locally.
                  </p>
                ) : (
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {savedProjects.map((proj) => (
                      <div
                        key={proj.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                      >
                        <button
                          type="button"
                          onClick={() => handleLoadSnapshot(proj)}
                          className="min-w-0 flex-1 text-left hover:text-teal-700"
                        >
                          <span className="block truncate text-xs font-semibold text-slate-900">
                            {proj.name}
                          </span>
                          <span className="block font-mono text-[10px] text-slate-500">
                            {proj.aspectRatio} · {proj.updatedAt}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSnapshot(proj.id)}
                          aria-label={`Delete snapshot ${proj.name}`}
                          className="rounded p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-700 shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Interactive 4-Step Workflow Bar */}
            <nav
              aria-label="BraveStudio creation steps"
              className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4"
            >
              {STUDIO_STEPS.map((item) => {
                const isActive = activeStep === item.step;
                const isCompleted =
                  (item.step === 1 && topic.trim().length > 0 && activeStep > 1) ||
                  (item.step === 2 && analysis.isValid && activeStep > 2) ||
                  (item.step === 3 && Boolean(activeTake) && activeStep > 3);

                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => handleOpenStep(item.step)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 ${
                      isActive
                        ? 'border-teal-600 bg-teal-50/70 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold tabular-nums ${
                        isActive
                          ? 'bg-teal-600 text-white'
                          : isCompleted
                            ? 'bg-teal-50 text-teal-700 border border-teal-200'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        item.step
                      )}
                    </span>
                    <div className="min-w-0">
                      <span
                        className={`block truncate text-xs font-semibold ${
                          isActive ? 'text-teal-800' : 'text-slate-900'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span className="block truncate text-[11px] text-slate-500">
                        {item.subtitle}
                      </span>
                    </div>
                  </button>
                );
              })}
            </nav>

            {/* Animated Step Progress Track */}
            <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-slate-200">
              <motion.div
                className="h-full origin-left bg-teal-600"
                initial={false}
                animate={{ scaleX: activeStep / 4 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </motion.section>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeStep}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* STEP 1: Topic Idea & Video Resources */}
              {activeStep === 1 && (
                <TopicResourcesPanel
                  topic={topic}
                  targetDuration={targetDuration}
                  mode={mode}
                  styleId={styleId}
                  resourceNotes={resourceNotes}
                  resources={resources}
                  isGeneratingScript={isGeneratingScript}
                  scriptError={scriptError}
                  onChangeTopic={setTopic}
                  onChangeDuration={setTargetDuration}
                  onChangeMode={setMode}
                  onChangeStyleId={setStyleId}
                  onChangeResourceNotes={setResourceNotes}
                  onSelectStarterIdea={handleSelectStarterIdea}
                  onUploadResources={handleUploadResources}
                  onToggleWatermark={handleToggleWatermark}
                  onRemoveResource={handleRemoveResource}
                  onGenerateScript={handleGenerateScript}
                  onSkipToScript={() => handleOpenStep(2)}
                />
              )}

              {/* STEP 2: Hinglish Script Editor + Live Synced Storyboard Beats */}
              {activeStep === 2 && (
                <ScriptEditorPanel
                  script={script}
                  activePresetId={activePresetId}
                  mode={mode}
                  analysis={analysis}
                  isGenerating={isGenerating}
                  generatingLabel={generatingLabel}
                  isRewriting={isRewriting}
                  rewritingAction={rewritingAction}
                  rewriteError={rewriteError}
                  onRewriteScript={handleRewriteScript}
                  onChangeScript={handleChangeScript}
                  onSelectPreset={handleSelectPreset}
                  onResetDefault={handleResetDefault}
                  onClearScript={handleClearScript}
                  onAuditionBeat={handleAuditionBeat}
                  onInsertCue={handleInsertCue}
                  onBackToTopic={() => handleOpenStep(1)}
                  onNextToVoice={() => handleOpenStep(3)}
                />
              )}

              {/* STEP 3: Voice Preview & Full Script Audio Generation */}
              {activeStep === 3 && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                  <div className="lg:col-span-5">
                    <VoiceControlsPanel
                      mode={mode}
                      voiceName={voiceName}
                      secondaryVoiceName={secondaryVoiceName}
                      styleId={styleId}
                      regionalFlavor={regionalFlavor}
                      pacing={pacing}
                      expressive={expressive}
                      customStyleNote={customStyleNote}
                      isGenerating={isGenerating}
                      errorMessage={errorMessage}
                      hasAudioTake={Boolean(activeTake)}
                      onChangeMode={setMode}
                      onChangeVoice={setVoiceName}
                      onChangeSecondaryVoice={setSecondaryVoiceName}
                      onChangeStyleId={setStyleId}
                      onChangeRegionalFlavor={setRegionalFlavor}
                      onChangePacing={setPacing}
                      onToggleExpressive={setExpressive}
                      onChangeCustomStyleNote={setCustomStyleNote}
                      onGenerateFull={handleGenerateFull}
                      onBackToScript={() => handleOpenStep(2)}
                      onContinueToVideo={() => handleOpenStep(4)}
                    />
                  </div>

                  <div className="space-y-6 lg:col-span-7">
                    <AudioPlayerPanel
                      activeTake={activeTake}
                      isGenerating={isGenerating}
                      isPlaying={isPlaying}
                      currentTime={currentTime}
                      playbackRate={playbackRate}
                      onTogglePlay={handleTogglePlay}
                      onSeek={handleSeek}
                      onChangePlaybackRate={setPlaybackRate}
                    />

                    {activeTake && (
                      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-teal-200 bg-teal-50 px-5 py-4">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            Hinglish voiceover ready for video sync
                          </p>
                          <p className="mt-0.5 text-xs text-teal-800">
                            Your scenes, timing, and captions are automatically matched to this WAV
                            take.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenStep(4)}
                          className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-700 whitespace-nowrap shrink-0"
                        >
                          <Film className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Next: Generate Video</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}

                    <TakesHistoryList
                      takes={takes}
                      activeTakeId={activeTakeId}
                      isPlaying={isPlaying}
                      onSelectTake={handleSelectTakeFromHistory}
                      onDeleteTake={handleDeleteTake}
                    />
                  </div>
                </div>
              )}

              {/* STEP 4: Script-Synced Video Editor & Export */}
              {activeStep === 4 && (
                <VideoEditorPanel
                  projectName={projectName}
                  topic={topic}
                  scenes={scenes}
                  resources={resources}
                  activeTake={activeTake}
                  aspectRatio={aspectRatio}
                  onChangeAspectRatio={setAspectRatio}
                  theme={theme}
                  onChangeTheme={setTheme}
                  captionStyle={captionStyle}
                  onChangeCaptionStyle={setCaptionStyle}
                  captionPosition={captionPosition}
                  onChangeCaptionPosition={setCaptionPosition}
                  showCaptions={showCaptions}
                  onChangeShowCaptions={setShowCaptions}
                  showHeadlines={showHeadlines}
                  onChangeShowHeadlines={setShowHeadlines}
                  watermarkPosition={watermarkPosition}
                  onChangeWatermarkPosition={setWatermarkPosition}
                  bgmPreset={bgmPreset}
                  onChangeBgmPreset={setBgmPreset}
                  bgmVolume={bgmVolume}
                  onChangeBgmVolume={setBgmVolume}
                  autoDuckBgm={autoDuckBgm}
                  onChangeAutoDuckBgm={setAutoDuckBgm}
                  audioElementRef={audioRef}
                  isAudioPlaying={isPlaying}
                  audioCurrentTime={currentTime}
                  isGeneratingAudio={isGenerating}
                  onToggleAudioPlay={handleTogglePlay}
                  onSeekAudio={handleSeek}
                  onUpdateScenes={setScenes}
                  onResyncFromScript={handleResyncVideo}
                  onGenerateAudioAndSync={handleGenerateFull}
                  onBackToAudio={() => handleOpenStep(3)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      )}

      {viewMode === 'home' ? (
        <footer className="mt-12 border-t border-slate-200 bg-white pt-12 pb-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 pb-10 sm:grid-cols-2 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <button
                  type="button"
                  onClick={handleGoHome}
                  className="font-display text-lg font-bold tracking-tight text-slate-900 transition-colors hover:text-teal-700"
                >
                  BraveStudio
                </button>
                <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-600">
                  Open-source Hinglish AI script, voice audition, and synced video creation studio
                  built for Indian creators, D2C brands, and educators.
                </p>
                <p className="mt-4 font-mono text-xs font-medium text-teal-700">
                  Open source · MIT License
                </p>
              </div>

              <div className="lg:col-span-2">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-900">
                  Explore
                </h2>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                  <li>
                    <a href="#features" className="transition-colors hover:text-teal-700">
                      Capabilities
                    </a>
                  </li>
                  <li>
                    <a href="#workflow" className="transition-colors hover:text-teal-700">
                      4-Step Studio
                    </a>
                  </li>
                  <li>
                    <a href="#voices-and-specs" className="transition-colors hover:text-teal-700">
                      Indian Voices
                    </a>
                  </li>
                  <li>
                    <a href="#faq" className="transition-colors hover:text-teal-700">
                      FAQ
                    </a>
                  </li>
                </ul>
              </div>

              <div className="lg:col-span-3">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-900">
                  Studio Modules
                </h2>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                  <li>
                    <button
                      type="button"
                      onClick={() => handleLaunchStudio(1)}
                      className="text-left transition-colors hover:text-teal-700"
                    >
                      01 · Topic &amp; Media Vault
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleLaunchStudio(2)}
                      className="text-left transition-colors hover:text-teal-700"
                    >
                      02 · Hinglish Script Editor
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleLaunchStudio(3)}
                      className="text-left transition-colors hover:text-teal-700"
                    >
                      03 · Voice Audition &amp; WAV Lab
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => handleLaunchStudio(4)}
                      className="text-left transition-colors hover:text-teal-700"
                    >
                      04 · Synced Video Composer
                    </button>
                  </li>
                </ul>
              </div>

              <div className="lg:col-span-3">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-900">
                  Specs &amp; Export
                </h2>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                  <li>Audio: 24 kHz 16-bit Mono WAV</li>
                  <li>Video: 9:16, 16:9 &amp; 1:1 .MP4 / .WEBM</li>
                  <li>Captions: Synced .SRT &amp; .VTT</li>
                  <li>
                    Source code:{' '}
                    <a
                      href="https://github.com/bravesyntax/BraveStudio"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-teal-700 underline underline-offset-2 hover:text-teal-900"
                    >
                      GitHub
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500">
              <span>© BraveStudio · Open-Source Hinglish Video Studio</span>
              <span>Next.js App Router · Framer Motion · Local Browser Canvas</span>
            </div>
          </div>
        </footer>
      ) : (
        <footer className="mt-12 border-t border-slate-200 bg-white py-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6 lg:px-8">
            <span>BraveStudio · Open-Source Hinglish Video Studio</span>
            <span>MIT Open Source · 24 kHz WAV + .MP4/.WEBM Export</span>
          </div>
        </footer>
      )}
    </div>
  );
}
