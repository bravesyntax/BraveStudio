import { NextRequest, NextResponse } from 'next/server';
import { ttsAi } from '@/lib/gemini-tts';
import {
  PacingMode,
  RegionalFlavor,
  SynthesisMode,
  buildStyleInstruction,
  validateTtsPayload,
} from '@/lib/hinglish-tts';

interface TtsRequestBody {
  text?: string;
  mode?: SynthesisMode;
  voiceName?: string;
  secondaryVoiceName?: string;
  styleId?: string;
  regionalFlavor?: RegionalFlavor;
  pacing?: PacingMode;
  customStyleNote?: string;
  expressive?: boolean;
}

export async function POST(req: NextRequest) {
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      {
        error:
          'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
      },
      { status: 500 }
    );
  }

  let body: TtsRequestBody;
  try {
    body = (await req.json()) as TtsRequestBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const validation = validateTtsPayload({
    text: body.text ?? '',
    mode: body.mode === 'multi' ? 'multi' : 'single',
    voiceName: body.voiceName ?? 'Fenrir',
    secondaryVoiceName: body.secondaryVoiceName ?? 'Kore',
  });

  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const style = buildStyleInstruction({
    styleId: body.styleId ?? 'd2c-hook',
    regionalFlavor: body.regionalFlavor ?? 'pan-india',
    pacing: body.pacing ?? 'natural',
    customStyleNote: body.customStyleNote,
  });

  const isMulti = validation.mode === 'multi' && validation.turns && validation.speakers;
  const model = isMulti || body.expressive ? 'gemini-3.8-flash-tts' : 'gemini-3.8-flash-lite-tts';

  try {
    const response = isMulti
      ? await ttsAi.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: validation.turns!.map((turn) => ({
                text: turn.text,
                speechMetadata: {
                  speaker: turn.speaker,
                  style,
                },
              })),
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              multiSpeakerVoiceConfig: {
                speakerVoiceConfigs: [
                  {
                    speaker: validation.speakers![0],
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: validation.voiceName },
                    },
                  },
                  {
                    speaker: validation.speakers![1],
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: validation.secondaryVoiceName },
                    },
                  },
                ],
              },
            },
          },
        })
      : await ttsAi.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: validation.text,
                  speechMetadata: {
                    style,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: validation.voiceName },
              },
            },
          },
        });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const audioPart = parts.find((part) => part.inlineData?.data);
    const audioBase64 = audioPart?.inlineData?.data;

    if (!audioBase64) {
      return NextResponse.json(
        { error: 'Speech generation returned no audio data. Please try again.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      audioBase64,
      mimeType: audioPart?.inlineData?.mimeType || 'audio/wav',
      model,
      styleUsed: style,
    });
  } catch (err: unknown) {
    const rawMessage =
      err instanceof Error ? err.message : 'Unexpected error while generating speech.';
    const lower = rawMessage.toLowerCase();
    const isQuota = lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota');
    const isAuth = lower.includes('permission_denied') || lower.includes('api_key_invalid');
    const status = isAuth ? 403 : isQuota ? 429 : lower.includes('invalid_argument') || lower.includes('400') ? 400 : 500;

    const friendlyMessage = isQuota
      ? 'Voice synthesis rate limit reached. Please wait ~30 seconds and try again.'
      : isAuth
        ? 'Invalid or unauthorized Gemini API key. Check your GEMINI_API_KEY configuration.'
        : rawMessage;

    return NextResponse.json({ error: friendlyMessage }, { status });
  }
}
