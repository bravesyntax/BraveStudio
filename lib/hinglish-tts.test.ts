import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_HINGLISH_SCRIPT,
  MAX_SCRIPT_CHARS,
  analyzeHinglishScript,
  buildStyleInstruction,
  extractWavPeaks,
  formatDuration,
  parseDualSpeakerLines,
  validateTtsPayload,
} from './hinglish-tts';

test('analyzeHinglishScript counts words, beats, and validates empty/oversized text', () => {
  const defaultStats = analyzeHinglishScript(DEFAULT_HINGLISH_SCRIPT, 'natural');
  assert.equal(defaultStats.isValid, true);
  assert.equal(defaultStats.beatCount, 6);
  assert.ok(defaultStats.wordCount > 70);
  assert.ok(defaultStats.estimatedSeconds >= 25);

  const emptyStats = analyzeHinglishScript('   ');
  assert.equal(emptyStats.isValid, false);
  assert.ok(emptyStats.validationError);

  const oversized = analyzeHinglishScript('a'.repeat(MAX_SCRIPT_CHARS + 1));
  assert.equal(oversized.isValid, false);
  assert.ok(oversized.validationError?.includes('exceeds'));
});

test('buildStyleInstruction combines preset, regional flavor, pacing, and custom note', () => {
  const instruction = buildStyleInstruction({
    styleId: 'd2c-hook',
    regionalFlavor: 'mumbai',
    pacing: 'punchy',
    customStyleNote: 'Pause after Ruko.',
  });
  assert.ok(instruction.includes('Hinglish'));
  assert.ok(instruction.includes('Mumbai'));
  assert.ok(instruction.includes('brisk'));
  assert.ok(instruction.includes('Pause after Ruko.'));
});

test('parseDualSpeakerLines and validateTtsPayload enforce 2 speakers in multi mode', () => {
  const validMulti = validateTtsPayload({
    text: 'Rohan: Namaste!\nMeera: Welcome back to the show.',
    mode: 'multi',
    voiceName: 'Puck',
    secondaryVoiceName: 'Kore',
  });
  assert.equal(validMulti.ok, true);
  if (validMulti.ok) {
    assert.deepEqual(validMulti.speakers, ['Rohan', 'Meera']);
    assert.equal(validMulti.turns?.length, 2);
  }

  const invalidMulti = validateTtsPayload({
    text: 'Sirf ek speaker bol raha hai yahan.',
    mode: 'multi',
    voiceName: 'Puck',
  });
  assert.equal(invalidMulti.ok, false);

  const parsed = parseDualSpeakerLines('Aarav: Line one.\nContinued line.\nDiya: Reply.');
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].text, 'Aarav: Line one. Continued line.');
});

test('extractWavPeaks parses RIFF WAV header, duration, and normalized peaks', () => {
  const sampleRate = 24000;
  const numSamples = 24000; // 1.0 second
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  // RIFF header
  view.setUint32(0, 0x52494646, false); // "RIFF"
  view.setUint32(4, 36 + numSamples * 2, true);
  view.setUint32(8, 0x57415645, false); // "WAVE"
  view.setUint32(12, 0x666d7420, false); // "fmt "
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(36, 0x64617461, false); // "data"
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i++) {
    const amp = i < numSamples / 2 ? 16000 : 4000;
    view.setInt16(44 + i * 2, i % 2 === 0 ? amp : -amp, true);
  }

  const result = extractWavPeaks(new Uint8Array(buffer), 32);
  assert.equal(result.sampleRate, 24000);
  assert.equal(Math.round(result.durationSeconds * 10), 10);
  assert.equal(result.peaks.length, 32);
  assert.ok(result.peaks[0] > result.peaks[24]);
});

test('formatDuration formats seconds cleanly', () => {
  assert.equal(formatDuration(0), '0:00');
  assert.equal(formatDuration(65), '1:05');
  assert.equal(formatDuration(-3), '0:00');
});
