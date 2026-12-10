import { NextRequest, NextResponse } from 'next/server';
import { Type } from '@google/genai';
import { ai } from '@/lib/gemini-tts';
import type { SceneVisualSpec } from '@/lib/video-editor';

interface SceneVisualBody {
  beatText?: string;
  topic?: string;
}

export async function POST(req: NextRequest) {
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      {
        error:
          'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets or .env.local.',
      },
      { status: 500 }
    );
  }

  let body: SceneVisualBody;
  try {
    body = (await req.json()) as SceneVisualBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const beatText = (body.beatText ?? '').trim();
  if (!beatText) {
    return NextResponse.json(
      { error: 'Scene beat text is required to generate an AI visual card.' },
      { status: 400 }
    );
  }

  const topic = (body.topic ?? '').trim().slice(0, 400);

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Create a high-impact visual infographic card spec for this Hinglish video scene beat.
Keep text ultra-concise so it reads cleanly inside a 9:16 mobile reel or 16:9 slide.

${topic ? `Overall Video Topic: ${topic}\n` : ''}Scene Beat Script:
${beatText.slice(0, 600)}`,
      config: {
        systemInstruction:
          'You design concise Hinglish creator infographic cards for short-form video beats. Extract real numbers or key takeaways cleanly.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            motif: {
              type: Type.STRING,
              description:
                'Visual layout style: one of metric-card, comparison, steps, or spotlight.',
            },
            kicker: {
              type: Type.STRING,
              description: 'Short uppercase eyebrow label, max 26 chars (e.g., COD RTO MATH).',
            },
            statValue: {
              type: Type.STRING,
              description:
                'Hero metric or focal phrase, max 14 chars (e.g., -₹447 LOSS or 24 kHz WAV).',
            },
            statLabel: {
              type: Type.STRING,
              description: 'Supporting subtitle under statValue, max 40 chars.',
            },
            bulletLines: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Exactly 2 or 3 crisp scannable lines (max 38 chars each).',
            },
          },
          required: ['motif', 'kicker', 'statValue', 'statLabel', 'bulletLines'],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return NextResponse.json(
        { error: 'Scene visual generation returned empty data. Please try again.' },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText) as Partial<SceneVisualSpec>;
    const validMotifs = new Set(['metric-card', 'comparison', 'steps', 'spotlight']);
    const spec: SceneVisualSpec = {
      motif: validMotifs.has(String(parsed.motif))
        ? (parsed.motif as SceneVisualSpec['motif'])
        : 'metric-card',
      kicker: String(parsed.kicker || 'BRAVESTUDIO BEAT').slice(0, 34),
      statValue: String(parsed.statValue || 'KEY POINT').slice(0, 20),
      statLabel: String(parsed.statLabel || 'Hinglish Visual Card').slice(0, 46),
      bulletLines: Array.isArray(parsed.bulletLines)
        ? parsed.bulletLines
            .filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
            .slice(0, 3)
            .map((b) => b.trim().slice(0, 44))
        : [],
    };

    return NextResponse.json({
      spec,
      model: 'gemini-4-hydrogen',
    });
  } catch (err: unknown) {
    const rawMessage =
      err instanceof Error ? err.message : 'Unexpected error while generating scene visual.';
    const lower = rawMessage.toLowerCase();
    const isQuota =
      lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota');
    const isAuth =
      lower.includes('permission_denied') || lower.includes('api_key_invalid');
    const status = isAuth ? 403 : isQuota ? 429 : 500;

    const friendlyMessage = isQuota
      ? 'Visual card rate limit reached. Please wait ~30 seconds and try again.'
      : isAuth
        ? 'Invalid or unauthorized Gemini API key. Check your GEMINI_API_KEY configuration.'
        : rawMessage;

    return NextResponse.json({ error: friendlyMessage }, { status });
  }
}
