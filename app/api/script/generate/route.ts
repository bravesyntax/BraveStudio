import { NextRequest, NextResponse } from 'next/server';
import { ai } from '@/lib/gemini-tts';
import {
  HINGLISH_STYLE_PRESETS,
  MAX_TOPIC_CHARS,
  SynthesisMode,
} from '@/lib/hinglish-tts';

interface ScriptGenerateBody {
  topic?: string;
  durationSeconds?: number;
  mode?: SynthesisMode;
  styleId?: string;
  resourceNotes?: string;
  resourceAssetNames?: string[];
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

  let body: ScriptGenerateBody;
  try {
    body = (await req.json()) as ScriptGenerateBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const topic = (body.topic ?? '').trim();
  if (!topic) {
    return NextResponse.json(
      { error: 'Please enter a video topic or idea before generating a script.' },
      { status: 400 }
    );
  }

  if (topic.length > MAX_TOPIC_CHARS) {
    return NextResponse.json(
      { error: `Topic must be ${MAX_TOPIC_CHARS} characters or fewer.` },
      { status: 400 }
    );
  }

  const durationSeconds = [15, 30, 45, 60].includes(Number(body.durationSeconds))
    ? Number(body.durationSeconds)
    : 30;
  const targetWords = Math.round((durationSeconds / 60) * 138);
  const mode: SynthesisMode = body.mode === 'multi' ? 'multi' : 'single';
  const stylePreset =
    HINGLISH_STYLE_PRESETS.find((s) => s.id === body.styleId) ??
    HINGLISH_STYLE_PRESETS[0];

  const resourceNotes = (body.resourceNotes ?? '').trim().slice(0, 2000);
  const assetNames = Array.isArray(body.resourceAssetNames)
    ? body.resourceAssetNames.filter((n) => typeof n === 'string' && n.trim()).slice(0, 12)
    : [];

  const systemInstruction = `You are a sharp Indian D2C & creator video scriptwriter who writes natural Romanized Hinglish voiceover scripts (Hindi written in English script mixed with everyday English business/creator words like order, shipping, app, video, price, offer, link).
Output ONLY the spoken voiceover script separated into 4 to 6 short visual beats using blank lines between beats.
Do NOT include markdown headings, bullet numbers, stage directions like [Scene 1], or intro/outro chatter.
Keep numbers crisp and speakable (e.g., "499", "8 tareeke").
${
  mode === 'multi'
    ? 'Format as a crisp 2-speaker conversation using exactly two speaker names ("Rohan:" and "Meera:") on each line.'
    : 'Write as a single charismatic Indian narrator.'
}`;

  const promptParts = [
    `Topic / Video Idea: ${topic}`,
    `Target Video Length: ~${durationSeconds} seconds (approximately ${targetWords} words total).`,
    `Delivery Style: ${stylePreset.label} — ${stylePreset.description}`,
  ];

  if (resourceNotes) {
    promptParts.push(
      `User Reference Facts / Product Details to include accurately:\n${resourceNotes}`
    );
  }

  if (assetNames.length > 0) {
    promptParts.push(
      `Visual Assets Uploaded by User (align script beats naturally so these visuals fit): ${assetNames.join(', ')}`
    );
  }

  promptParts.push(
    'Write the complete Hinglish script now with a strong opening hook in Beat 1 and a clear CTA in the final beat.'
  );

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: promptParts.join('\n\n'),
      config: {
        systemInstruction,
      },
    });

    const scriptText = (response.text ?? '').trim();
    if (!scriptText) {
      return NextResponse.json(
        { error: 'Script generation returned empty text. Please try again.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      script: scriptText,
      model: 'gemini-4-hydrogen',
    });
  } catch (err: unknown) {
    const rawMessage =
      err instanceof Error ? err.message : 'Unexpected error while generating script.';
    const lower = rawMessage.toLowerCase();
    const isQuota = lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota');
    const isAuth = lower.includes('permission_denied') || lower.includes('api_key_invalid');
    const status = isAuth ? 403 : isQuota ? 429 : 500;

    const friendlyMessage = isQuota
      ? 'Script generation rate limit reached. Please wait ~30 seconds and try again.'
      : isAuth
        ? 'Invalid or unauthorized Gemini API key. Check your GEMINI_API_KEY configuration.'
        : rawMessage;

    return NextResponse.json({ error: friendlyMessage }, { status });
  }
}
