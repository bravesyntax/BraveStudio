import {
  AspectRatio,
  CaptionPosition,
  CaptionStyle,
  PlaybackFrameState,
  SceneMotion,
  SceneTheme,
  WatermarkPosition,
  wrapCaptionLines,
} from './video-editor';

export interface RenderFrameOptions {
  width: number;
  height: number;
  aspectRatio: AspectRatio;
  theme: SceneTheme;
  showCaptions: boolean;
  captionPosition: CaptionPosition;
  captionStyle?: CaptionStyle;
  showHeadlines: boolean;
  totalDuration: number;
  currentTime: number;
  totalScenes: number;
  mediaElement?: HTMLVideoElement | HTMLImageElement | null;
  watermarkImage?: HTMLImageElement | null;
  watermarkPosition?: WatermarkPosition;
  showSafeZone?: boolean;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverMedia(
  ctx: CanvasRenderingContext2D,
  media: HTMLVideoElement | HTMLImageElement,
  canvasWidth: number,
  canvasHeight: number,
  zoomScale = 1,
  panOffsetX = 0
) {
  const mediaWidth =
    media instanceof HTMLVideoElement ? media.videoWidth : media.naturalWidth;
  const mediaHeight =
    media instanceof HTMLVideoElement ? media.videoHeight : media.naturalHeight;

  if (!mediaWidth || !mediaHeight) return false;

  const canvasRatio = canvasWidth / canvasHeight;
  const mediaRatio = mediaWidth / mediaHeight;

  let drawW = canvasWidth;
  let drawH = canvasHeight;

  if (mediaRatio > canvasRatio) {
    drawH = canvasHeight * zoomScale;
    drawW = drawH * mediaRatio;
  } else {
    drawW = canvasWidth * zoomScale;
    drawH = drawW / mediaRatio;
  }

  const dx = (canvasWidth - drawW) / 2 + panOffsetX;
  const dy = (canvasHeight - drawH) / 2;

  ctx.drawImage(media, dx, dy, drawW, drawH);
  return true;
}

function resolveMotionTransform(
  motion: SceneMotion | undefined,
  progress: number,
  width: number
): { zoom: number; panX: number } {
  switch (motion) {
    case 'zoom-out':
      return { zoom: 1.1 - progress * 0.09, panX: 0 };
    case 'pan-left':
      return { zoom: 1.09, panX: Math.round((0.5 - progress) * width * 0.06) };
    case 'static':
      return { zoom: 1, panX: 0 };
    case 'zoom-in':
    default:
      return { zoom: 1 + progress * 0.08, panX: 0 };
  }
}

export function renderVideoFrame(
  ctx: CanvasRenderingContext2D,
  frameState: PlaybackFrameState,
  options: RenderFrameOptions
) {
  const {
    width,
    height,
    aspectRatio,
    theme,
    showCaptions,
    captionPosition,
    captionStyle = 'boxed',
    showHeadlines,
    totalDuration,
    currentTime,
    totalScenes,
    mediaElement,
    watermarkImage,
    watermarkPosition = 'top-right',
    showSafeZone = false,
  } = options;

  const palette =
    theme === 'clean-light'
      ? {
          bg: '#F8FAFC',
          grid: 'rgba(15, 23, 42, 0.05)',
          text: '#0F172A',
          muted: '#475569',
          accent: '#0F766E',
          captionBg: 'rgba(255, 255, 255, 0.90)',
          captionText: '#0F172A',
          highlight: '#0F766E',
        }
      : theme === 'teal-brand'
        ? {
            bg: '#042F2E',
            grid: 'rgba(255, 255, 255, 0.05)',
            text: '#F8FAFC',
            muted: '#99F6E4',
            accent: '#F59E0B',
            captionBg: 'rgba(2, 44, 34, 0.86)',
            captionText: '#F8FAFC',
            highlight: '#FCD34D',
          }
        : {
            bg: '#0F172A',
            grid: 'rgba(255, 255, 255, 0.04)',
            text: '#F8FAFC',
            muted: '#94A3B8',
            accent: '#14B8A6',
            captionBg: 'rgba(15, 23, 42, 0.84)',
            captionText: '#F8FAFC',
            highlight: '#2DD4BF',
          };

  ctx.save();
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  const scene = frameState.scene;
  ctx.globalAlpha = frameState.transitionAlpha;

  let hasRenderedMedia = false;
  if (scene && scene.mediaType !== 'kinetic' && mediaElement) {
    const { zoom, panX } =
      scene.mediaType === 'image'
        ? resolveMotionTransform(scene.motion, frameState.sceneProgress, width)
        : { zoom: 1, panX: 0 };
    hasRenderedMedia = drawCoverMedia(ctx, mediaElement, width, height, zoom, panX);
    if (hasRenderedMedia) {
      // Measured contrast scrim so headlines and Hinglish captions stay crisp over footage
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
      grad.addColorStop(0.45, 'rgba(15, 23, 42, 0.25)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0.72)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }
  }

  if (!hasRenderedMedia) {
    // Architectural subtle grid background for kinetic slides
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    const step = aspectRatio === '16:9' ? 48 : 44;
    for (let x = step; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = step; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  if (!scene) {
    ctx.fillStyle = palette.muted;
    ctx.font = '600 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Add a Hinglish script to preview video', width / 2, height / 2);
    ctx.restore();
    return;
  }

  const paddingX = aspectRatio === '16:9' ? 64 : 40;
  const maxTextWidth = width - paddingX * 2;
  const textPrimary = hasRenderedMedia ? '#F8FAFC' : palette.text;
  const textMuted = hasRenderedMedia ? '#CBD5E1' : palette.muted;
  const accentColor = hasRenderedMedia ? '#2DD4BF' : palette.accent;

  // Top Beat Counter + Headline
  if (showHeadlines) {
    const indexLabel = `${String(frameState.sceneIndex + 1).padStart(2, '0')} / ${String(
      Math.max(1, totalScenes)
    ).padStart(2, '0')}`;
    const topMargin = aspectRatio === '9:16' ? 76 : 48;

    ctx.textAlign = 'left';
    ctx.fillStyle = accentColor;
    ctx.font = '600 15px monospace';
    ctx.fillText(indexLabel, paddingX, topMargin);

    ctx.fillStyle = textMuted;
    ctx.fillText('HINGLISH REEL CUT', paddingX + 76, topMargin);

    // Accent rule
    ctx.fillStyle = accentColor;
    ctx.fillRect(paddingX, topMargin + 14, 42, 3);

    // Scene Headline centered/upper-middle when kinetic, or compact upper-left over video
    const headlineSize =
      aspectRatio === '9:16'
        ? hasRenderedMedia
          ? 28
          : 38
        : hasRenderedMedia
          ? 26
          : 34;
    ctx.font = `700 ${headlineSize}px sans-serif`;
    ctx.fillStyle = textPrimary;

    const headlineLines = wrapCaptionLines(
      scene.headline,
      aspectRatio === '16:9' ? 32 : 20
    ).slice(0, 3);

    const headlineStartY = hasRenderedMedia
      ? topMargin + 56
      : showCaptions && captionPosition === 'center'
        ? topMargin + 68
        : Math.round(height * 0.34);

    headlineLines.forEach((line, idx) => {
      ctx.fillText(line, paddingX, headlineStartY + idx * (headlineSize * 1.24), maxTextWidth);
    });
  }

  // Synced Hinglish Captions with Word-by-Word Highlight
  if (showCaptions && scene.captionText) {
    const maxChars = aspectRatio === '16:9' ? 46 : aspectRatio === '1:1' ? 34 : 28;
    const captionLines = wrapCaptionLines(scene.captionText, maxChars);

    // Show a rolling window of up to 3 lines around the active word so long beats stay crisp
    const lineWordCounts = captionLines.map((l) => l.split(/\s+/).filter(Boolean).length);
    let activeLineIdx = 0;
    let runningWords = 0;
    for (let li = 0; li < lineWordCounts.length; li++) {
      if (frameState.activeWordIndex < runningWords + lineWordCounts[li]) {
        activeLineIdx = li;
        break;
      }
      runningWords += lineWordCounts[li];
      activeLineIdx = li;
    }

    const windowStart = Math.max(0, Math.min(captionLines.length - 3, activeLineIdx - 1));
    const visibleLines = captionLines.slice(windowStart, windowStart + 3);
    const wordsBeforeWindow = lineWordCounts
      .slice(0, windowStart)
      .reduce((sum, c) => sum + c, 0);

    const isCreatorPop = captionStyle === 'creator-pop';
    const isKaraoke = captionStyle === 'karaoke';
    const isMinimal = captionStyle === 'minimal';

    const fontSize =
      aspectRatio === '9:16'
        ? isCreatorPop
          ? 27
          : 24
        : isCreatorPop
          ? 25
          : 22;
    const lineHeight = Math.round(fontSize * 1.46);
    const boxPadY = isMinimal || isCreatorPop ? 10 : 14;
    const boxHeight = visibleLines.length * lineHeight + boxPadY * 2;
    const boxWidth = width - paddingX * 2;

    const boxY =
      captionPosition === 'top'
        ? aspectRatio === '9:16'
          ? 148
          : 92
        : captionPosition === 'center'
          ? Math.round((height - boxHeight) / 2)
          : height - boxHeight - (aspectRatio === '9:16' ? 74 : 40);

    if (captionStyle === 'boxed') {
      ctx.fillStyle = hasRenderedMedia ? 'rgba(15, 23, 42, 0.84)' : palette.captionBg;
      drawRoundedRect(ctx, paddingX, boxY, boxWidth, boxHeight, 12);
      ctx.fill();
    } else if (isKaraoke) {
      ctx.fillStyle = 'rgba(7, 11, 18, 0.62)';
      drawRoundedRect(ctx, paddingX, boxY, boxWidth, boxHeight, 14);
      ctx.fill();
    }

    ctx.font = `${isCreatorPop ? 800 : 600} ${fontSize}px sans-serif`;
    ctx.textBaseline = 'middle';

    let wordCursor = wordsBeforeWindow;
    visibleLines.forEach((line, lIdx) => {
      const lineWords = line.split(/\s+/).filter(Boolean);
      const totalLineWidth = ctx.measureText(isCreatorPop ? line.toUpperCase() : line).width;
      let cursorX = width / 2 - totalLineWidth / 2;
      const lineY = boxY + boxPadY + lIdx * lineHeight + lineHeight / 2;

      ctx.textAlign = 'left';
      lineWords.forEach((word, wIdx) => {
        const isActive = wordCursor === frameState.activeWordIndex;
        const isSpoken = wordCursor < frameState.activeWordIndex;
        const displayWord = isCreatorPop ? word.toUpperCase() : word;
        const textToDraw = wIdx < lineWords.length - 1 ? `${displayWord} ` : displayWord;
        const wordOnlyWidth = ctx.measureText(displayWord).width;

        if (isKaraoke && isActive) {
          ctx.save();
          ctx.fillStyle = hasRenderedMedia ? '#14B8A6' : palette.highlight;
          drawRoundedRect(
            ctx,
            cursorX - 6,
            lineY - fontSize * 0.66,
            wordOnlyWidth + 12,
            fontSize * 1.32,
            8
          );
          ctx.fill();
          ctx.restore();
        }

        if (isCreatorPop) {
          ctx.save();
          ctx.lineJoin = 'round';
          ctx.lineWidth = 5;
          ctx.strokeStyle = 'rgba(2, 6, 23, 0.92)';
          ctx.strokeText(displayWord, cursorX, lineY);
          ctx.fillStyle = isActive
            ? '#FACC15'
            : isSpoken
              ? '#FFFFFF'
              : '#E2E8F0';
          ctx.fillText(displayWord, cursorX, lineY);
          ctx.restore();
        } else if (isMinimal) {
          ctx.save();
          ctx.shadowColor = 'rgba(2, 6, 23, 0.78)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetY = 2;
          ctx.fillStyle = isActive
            ? hasRenderedMedia
              ? '#2DD4BF'
              : palette.highlight
            : hasRenderedMedia || theme !== 'clean-light'
              ? isSpoken
                ? '#F8FAFC'
                : '#CBD5E1'
              : isSpoken
                ? '#0F172A'
                : '#475569';
          ctx.fillText(displayWord, cursorX, lineY);
          ctx.restore();
        } else if (isKaraoke) {
          ctx.fillStyle = isActive
            ? '#042F2E'
            : isSpoken
              ? '#FFFFFF'
              : '#CBD5E1';
          ctx.fillText(displayWord, cursorX, lineY);
        } else {
          ctx.fillStyle = isActive
            ? hasRenderedMedia
              ? '#2DD4BF'
              : palette.highlight
            : hasRenderedMedia
              ? isSpoken
                ? '#FFFFFF'
                : '#CBD5E1'
              : isSpoken
                ? palette.captionText
                : palette.muted;
          ctx.fillText(displayWord, cursorX, lineY);
        }

        cursorX += ctx.measureText(textToDraw).width;
        wordCursor += 1;
      });
    });
    ctx.textBaseline = 'alphabetic';
  }

  // Optional Brand Watermark Logo in chosen corner
  if (watermarkImage && watermarkImage.naturalWidth > 0 && watermarkImage.naturalHeight > 0) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    const maxLogoSize = aspectRatio === '16:9' ? 68 : 56;
    const ratio = watermarkImage.naturalWidth / watermarkImage.naturalHeight;
    const logoW = ratio >= 1 ? maxLogoSize : maxLogoSize * ratio;
    const logoH = ratio >= 1 ? maxLogoSize / ratio : maxLogoSize;
    const isLeft = watermarkPosition.endsWith('left');
    const isBottom = watermarkPosition.startsWith('bottom');
    const logoX = isLeft ? paddingX : width - paddingX - logoW;
    const verticalPad = aspectRatio === '9:16' ? 54 : 30;
    const logoY = isBottom ? height - verticalPad - logoH : verticalPad;
    ctx.drawImage(watermarkImage, logoX, logoY, logoW, logoH);
    ctx.restore();
  }

  // Optional Preview-only Reels/Shorts Safe-Zone Overlay
  if (showSafeZone) {
    ctx.save();
    ctx.strokeStyle =
      theme === 'clean-light' && !hasRenderedMedia
        ? 'rgba(15, 118, 110, 0.35)'
        : 'rgba(45, 212, 191, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    const marginX = aspectRatio === '9:16' ? 32 : 44;
    const marginTop = aspectRatio === '9:16' ? 64 : 32;
    const marginBottom = aspectRatio === '9:16' ? 140 : 44;
    ctx.strokeRect(
      marginX,
      marginTop,
      width - marginX * 2,
      height - marginTop - marginBottom
    );
    ctx.restore();
  }

  // Bottom Reel Progress Bar
  ctx.globalAlpha = 1;
  const overallProgress =
    totalDuration > 0 ? Math.min(1, Math.max(0, currentTime / totalDuration)) : 0;
  ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.fillRect(0, height - 5, width, 5);
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, height - 5, Math.round(width * overallProgress), 5);

  ctx.restore();
}
