import { ArrayBufferTarget, Muxer } from 'mp4-muxer';

export interface Mp4WebCodecsOptions {
  width: number;
  height: number;
  fps?: number;
  durationSeconds: number;
  mixedAudioBuffer: AudioBuffer | null;
  renderFrame: (ctx: CanvasRenderingContext2D, timeSeconds: number) => void;
  onProgress?: (percent: number) => void;
  isCancelled?: () => boolean;
}

export async function isWebCodecsMp4Supported(
  width: number,
  height: number,
  hasAudio: boolean
): Promise<boolean> {
  if (
    typeof VideoEncoder === 'undefined' ||
    typeof VideoFrame === 'undefined' ||
    (hasAudio && (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined'))
  ) {
    return false;
  }

  try {
    const videoSupport = await VideoEncoder.isConfigSupported({
      codec: 'avc1.42001f',
      width,
      height,
      bitrate: 3_500_000,
      framerate: 30,
    });
    if (!videoSupport.supported) return false;

    if (hasAudio) {
      const audioSupport = await AudioEncoder.isConfigSupported({
        codec: 'mp4a.40.2',
        numberOfChannels: 2,
        sampleRate: 44100,
        bitrate: 128_000,
      });
      if (!audioSupport.supported) return false;
    }

    return true;
  } catch {
    return false;
  }
}

export async function exportCanvasToMp4Blob(
  options: Mp4WebCodecsOptions
): Promise<Blob | null> {
  const {
    width,
    height,
    fps = 30,
    durationSeconds,
    mixedAudioBuffer,
    renderFrame,
    onProgress,
    isCancelled,
  } = options;

  const hasAudio = Boolean(mixedAudioBuffer);
  const supported = await isWebCodecsMp4Supported(width, height, hasAudio);
  if (!supported) {
    return null;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize export canvas.');
  }

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
      frameRate: fps,
    },
    audio: hasAudio
      ? {
          codec: 'aac',
          numberOfChannels: mixedAudioBuffer!.numberOfChannels,
          sampleRate: mixedAudioBuffer!.sampleRate,
        }
      : undefined,
    fastStart: 'in-memory',
  });

  let encodeError: Error | null = null;

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error('VideoEncoder error');
    },
  });

  videoEncoder.configure({
    codec: 'avc1.42001f',
    width,
    height,
    bitrate: 3_500_000,
    framerate: fps,
  });

  let audioEncoder: AudioEncoder | null = null;
  if (hasAudio && mixedAudioBuffer) {
    audioEncoder = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: (err) => {
        encodeError = err instanceof Error ? err : new Error('AudioEncoder error');
      },
    });
    audioEncoder.configure({
      codec: 'mp4a.40.2',
      numberOfChannels: mixedAudioBuffer.numberOfChannels,
      sampleRate: mixedAudioBuffer.sampleRate,
      bitrate: 128_000,
    });
  }

  try {
    const totalFrames = Math.max(1, Math.ceil(durationSeconds * fps));
    const frameDurationUs = Math.round(1_000_000 / fps);

    for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
      if (isCancelled?.()) {
        return null;
      }
      if (encodeError) throw encodeError;

      const t = frameIdx / fps;
      renderFrame(ctx, t);

      const frame = new VideoFrame(canvas, {
        timestamp: frameIdx * frameDurationUs,
        duration: frameDurationUs,
      });

      videoEncoder.encode(frame, { keyFrame: frameIdx % fps === 0 });
      frame.close();

      if (frameIdx % 4 === 0) {
        onProgress?.(Math.min(92, Math.round((frameIdx / totalFrames) * 92)));
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    if (audioEncoder && mixedAudioBuffer) {
      const channels = mixedAudioBuffer.numberOfChannels;
      const sampleRate = mixedAudioBuffer.sampleRate;
      const totalSamples = mixedAudioBuffer.length;
      const chunkFrames = 4096;

      for (let offset = 0; offset < totalSamples; offset += chunkFrames) {
        if (isCancelled?.()) return null;
        if (encodeError) throw encodeError;

        const numFrames = Math.min(chunkFrames, totalSamples - offset);
        const planar = new Float32Array(numFrames * channels);
        for (let ch = 0; ch < channels; ch++) {
          const channelSlice = mixedAudioBuffer
            .getChannelData(ch)
            .subarray(offset, offset + numFrames);
          planar.set(channelSlice, ch * numFrames);
        }

        const audioData = new AudioData({
          format: 'f32-planar',
          sampleRate,
          numberOfFrames: numFrames,
          numberOfChannels: channels,
          timestamp: Math.round((offset / sampleRate) * 1_000_000),
          data: planar,
        });
        audioEncoder.encode(audioData);
        audioData.close();
      }
    }

    await videoEncoder.flush();
    if (audioEncoder) {
      await audioEncoder.flush();
    }
    if (encodeError) throw encodeError;

    onProgress?.(100);
    muxer.finalize();
    return new Blob([target.buffer], { type: 'video/mp4' });
  } finally {
    if (videoEncoder.state !== 'closed') videoEncoder.close();
    if (audioEncoder && audioEncoder.state !== 'closed') audioEncoder.close();
  }
}
