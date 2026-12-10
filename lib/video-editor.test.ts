import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_HINGLISH_SCRIPT } from './hinglish-tts';
import { computeDuckedGain } from './bgm-synth';
import { sanitizeScenesForStorage } from './project-storage';
import {
  addBlankScene,
  assignResourcesToScenes,
  buildVideoScenesFromScript,
  deleteSceneById,
  duplicateSceneById,
  extractSceneHeadline,
  generateSrtSubtitles,
  generateVttSubtitles,
  getCanvasDimensions,
  getPlaybackFrameState,
  getTotalTimelineDuration,
  rebalanceSceneDuration,
  renderSceneVisualSvgDataUrl,
  toFileSlug,
  wrapCaptionLines,
} from './video-editor';

test('getCanvasDimensions returns expected dimensions for 9:16, 16:9, and 1:1', () => {
  assert.deepEqual(getCanvasDimensions('9:16'), { width: 540, height: 960 });
  assert.deepEqual(getCanvasDimensions('16:9'), { width: 960, height: 540 });
  assert.deepEqual(getCanvasDimensions('1:1'), { width: 720, height: 720 });
});

test('buildVideoScenesFromScript syncs beat durations to total audio seconds and preserves uploaded media', () => {
  const scenes = buildVideoScenesFromScript(DEFAULT_HINGLISH_SCRIPT, 41);
  assert.equal(scenes.length, 6);
  const total = getTotalTimelineDuration(scenes);
  assert.ok(Math.abs(total - 41) < 0.25);

  const customized = scenes.map((s, idx) =>
    idx === 0
      ? { ...s, mediaType: 'video' as const, mediaUrl: 'blob:test-clip', mediaName: 'hook.mp4', trimStartSeconds: 2 }
      : s
  );

  const resynced = buildVideoScenesFromScript(DEFAULT_HINGLISH_SCRIPT, 36, customized);
  assert.equal(resynced[0].mediaType, 'video');
  assert.equal(resynced[0].mediaUrl, 'blob:test-clip');
  assert.equal(resynced[0].trimStartSeconds, 2);
  assert.ok(Math.abs(getTotalTimelineDuration(resynced) - 36) < 0.25);
});

test('getPlaybackFrameState resolves active scene, word highlight index, and transition alpha', () => {
  const scenes = buildVideoScenesFromScript('Beat one text here.\n\nBeat two text here.', 10);
  const startState = getPlaybackFrameState(scenes, 0.1);
  assert.equal(startState.sceneIndex, 0);
  assert.equal(startState.activeWordIndex, 0);

  const secondBeatStart = scenes[0].durationSeconds + 0.1;
  const midState = getPlaybackFrameState(scenes, secondBeatStart);
  assert.equal(midState.sceneIndex, 1);
  assert.ok(midState.transitionAlpha > 0 && midState.transitionAlpha <= 1);
});

test('wrapCaptionLines and extractSceneHeadline format Hinglish text cleanly', () => {
  const lines = wrapCaptionLines('Total? Das order aur 447 ka ghata ho gaya.', 20);
  assert.ok(lines.length >= 2);
  for (const line of lines) {
    assert.ok(line.length <= 24);
  }

  assert.equal(extractSceneHeadline('Das order aaye. Khush ho gaye?'), 'Das order aaye');
});

test('rebalanceSceneDuration clamps duration cleanly', () => {
  const scenes = buildVideoScenesFromScript('Ek line.\n\nDo line.', 6);
  const updated = rebalanceSceneDuration(scenes, scenes[0].id, 0.2);
  assert.equal(updated[0].durationSeconds, 0.8);
});

test('assignResourcesToScenes distributes non-watermark resources across beats', () => {
  const scenes = buildVideoScenesFromScript('One.\n\nTwo.\n\nThree.', 9);
  const mapped = assignResourcesToScenes(scenes, [
    { id: 'logo', name: 'brand.png', kind: 'image', url: 'blob:logo', sizeBytes: 100, useAsWatermark: true },
    { id: 'clip1', name: 'intro.mp4', kind: 'video', url: 'blob:clip1', sizeBytes: 200 },
    { id: 'img2', name: 'product.jpg', kind: 'image', url: 'blob:img2', sizeBytes: 150 },
  ]);
  assert.equal(mapped[0].mediaName, 'intro.mp4');
  assert.equal(mapped[1].mediaName, 'product.jpg');
  assert.equal(mapped[2].mediaName, 'intro.mp4');
});

test('generateSrtSubtitles and generateVttSubtitles produce timed cue blocks', () => {
  const scenes = buildVideoScenesFromScript('Das order aaye.\n\nAsli hisaab dekho.', 8);
  const srt = generateSrtSubtitles(scenes);
  assert.ok(srt.includes('1\n00:00:00,000 --> 00:00:04,000\nDas order aaye.'));
  assert.ok(srt.includes('2\n00:00:04,000 --> 00:00:08,000\nAsli hisaab dekho.'));

  const vtt = generateVttSubtitles(scenes);
  assert.ok(vtt.startsWith('WEBVTT\n\n00:00:00.000 --> 00:00:04.000'));
});

test('renderSceneVisualSvgDataUrl encodes valid SVG graphic card data URL', () => {
  const dataUrl = renderSceneVisualSvgDataUrl(
    {
      motif: 'metric-card',
      kicker: 'RTO MATH',
      statValue: '-447 INR',
      statLabel: 'Net Loss on 10 COD Orders',
      bulletLines: ['30% COD return rate', 'Ads cost 150 per order'],
    },
    '9:16',
    'studio-dark'
  );
  assert.ok(dataUrl.startsWith('data:image/svg+xml;charset=utf-8,'));
  const decoded = decodeURIComponent(dataUrl.replace('data:image/svg+xml;charset=utf-8,', ''));
  assert.ok(decoded.includes('-447 INR'));
  assert.ok(decoded.includes('width="540" height="960"'));
});

test('computeDuckedGain reduces BGM gain when voiceover is active and autoDuck enabled', () => {
  assert.equal(computeDuckedGain(0.5, true, true), 0.14);
  assert.equal(computeDuckedGain(0.5, true, false), 0.5);
  assert.equal(computeDuckedGain(0.5, false, true), 0.5);
});

test('sanitizeScenesForStorage strips blob URLs while keeping persistent SVG data URLs', () => {
  const scenes = buildVideoScenesFromScript('One.\n\nTwo.', 6);
  const withMixed = [
    { ...scenes[0], mediaType: 'video' as const, mediaUrl: 'blob:ephemeral', mediaName: 'temp.mp4' },
    { ...scenes[1], mediaType: 'image' as const, mediaUrl: 'data:image/svg+xml;charset=utf-8,test', mediaName: 'ai-card.svg' },
  ];
  const cleaned = sanitizeScenesForStorage(withMixed);
  assert.equal(cleaned[0].mediaType, 'kinetic');
  assert.equal(cleaned[0].mediaUrl, undefined);
  assert.equal(cleaned[1].mediaType, 'image');
  assert.ok(cleaned[1].mediaUrl?.startsWith('data:image/svg+xml'));
});

test('addBlankScene, duplicateSceneById, deleteSceneById, and toFileSlug handle scene CRUD safely', () => {
  const base = buildVideoScenesFromScript('Beat one.\n\nBeat two.', 6);
  const added = addBlankScene(base);
  assert.equal(added.length, 3);
  assert.equal(added[2].beatIndex, 2);

  const duped = duplicateSceneById(added, added[0].id);
  assert.equal(duped.length, 4);
  assert.ok(duped[1].headline.includes('(Copy)'));

  const deleted = deleteSceneById(duped, duped[1].id);
  assert.equal(deleted.length, 3);

  // Deleting below 1 scene is prevented
  const single = buildVideoScenesFromScript('Only beat.', 3);
  assert.equal(deleteSceneById(single, single[0].id).length, 1);

  assert.equal(toFileSlug('D2C RTO & Profit Reel!!'), 'd2c-rto-profit-reel');
  assert.equal(toFileSlug('   '), 'bravestudio-project');
});
