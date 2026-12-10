import { NextRequest, NextResponse } from 'next/server';
import { ai } from '@/lib/gemini-tts';
import { MAX_SCRIPT_CHARS, SynthesisMode } from '@/lib/hinglish-tts';

export type ScriptRewriteAction =
  | 'shorter-15s'
  | 'stronger-hook'
  | 'mumbai-tone'
  | 'delhi-tone'
  | 'dual-speaker';

interface ScriptRewriteBody {
  script?: string;
  rewriteType?: ScriptRewriteAction;
  mode?: SynthesisMode;
}

const VALID_ACTIONS = new Set<ScriptRewriteAction>([
  'shorter-15s',
  'stronger-hook',
  'mumbai-tone',
  'delhi-tone',
  'dual-speaker',
]);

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

  let body: ScriptRewriteBody;
  try {
    body = (await req.json()) as ScriptRewriteBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const script = (body.script ?? '').trim();
  if (!script) {
    return NextResponse.json(
      { error: 'Write or generate a Hinglish script before applying an AI rewrite.' },
      { status: 400 }
    );
  }

  if (script.length > MAX_SCRIPT_CHARS) {
    return NextResponse.json(
      { error: `Script must be ${MAX_SCRIPT_CHARS} characters or fewer.` },
      { status: 400 }
    );
  }

  const rewriteType: ScriptRewriteAction = VALID_ACTIONS.has(
    body.rewriteType as ScriptRewriteAction
  )
    ? (body.rewriteType as ScriptRewriteAction)
    : 'stronger-hook';

  const currentMode: SynthesisMode = body.mode === 'multi' ? 'multi' : 'single';
  const targetMode: SynthesisMode =
    rewriteType === 'dual-speaker' ? 'multi' : currentMode;

  const actionGuide: Record<ScriptRewriteAction, string> = {
    'shorter-15s':
      'Condense this Hinglish script into a punchy ~15-second reel (~35–42 words across 3–4 short beats). Keep the core numbers/facts and CTA razor-sharp.',
    'stronger-hook':
      'Keep the core message and facts intact, but rewrite Beat 1 (the first paragraph) into an attention-grabbing scroll-stopping Indian creator hook, and tighten flow across the remaining beats.',
    'mumbai-tone':
      'Adapt the phrasing into natural Mumbai conversational Hinglish cadence (crisp D2C startup energy, effortless words like "boss", "seedha", "apna", "scene" where natural without caricature).',
    'delhi-tone':
      'Adapt the phrasing into authentic Delhi NCR creator Hinglish cadence (confident, direct, crisp conversational punch without exaggeration).',
    'dual-speaker':
      'Convert this script into an engaging 2-speaker Hinglish dialogue separated by blank lines into 4–6 beats, alternating between exactly "Rohan:" and "Meera:" on each speaker turn.',
  };

  const systemInstruction = `You are an expert Indian Hinglish creator script editor.
Output ONLY the rewritten spoken voiceover script separated into short visual beats using blank lines between paragraphs.
Do NOT include markdown headings, bullet lists, scene numbers like [Scene 1], or explanations.
Preserve real numbers, prices, and product names from the input script.
${
  targetMode === 'multi'
    ? 'Use exactly two speaker prefixes ("Rohan:" and "Meera:") on each spoken line.'
    : 'Write for a single charismatic Indian narrator without speaker name prefixes.'
}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Rewrite Goal: ${actionGuide[rewriteType]}\n\nOriginal Hinglish Script:\n${script}`,
      config: {
        systemInstruction,
      },
    });

    const rewritten = (response.text ?? '').trim();
    if (!rewritten) {
      return NextResponse.json(
        { error: 'Script rewrite returned empty text. Please try again.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      script: rewritten,
      mode: targetMode,
      model: 'gemini-4-hydrogen',
    });
  } catch (err: unknown) {
    const rawMessage =
      err instanceof Error ? err.message : 'Unexpected error while rewriting script.';
    const lower = rawMessage.toLowerCase();
    const isQuota =
      lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota');
    const isAuth =
      lower.includes('permission_denied') || lower.includes('api_key_invalid');
    const status = isAuth ? 403 : isQuota ? 429 : 500;

    const friendlyMessage = isQuota
      ? 'Script rewrite rate limit reached. Please wait ~30 seconds and try again.'
      : isAuth
        ? 'Invalid or unauthorized Gemini API key. Check your GEMINI_API_KEY configuration.'
        : rawMessage;

    return NextResponse.json({ error: friendlyMessage }, { status });
  }
}
