import { NextResponse } from 'next/server';
import { chatbotSystemPrompt } from '@/config/chatbotKnowledge';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

const MAX_MESSAGES = 12;
const MAX_CONTENT_LENGTH = 2000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = Number(process.env.CHAT_RATE_LIMIT_MAX) || 10;

const isChatMessage = (value: unknown): value is ChatMessage => {
  if (typeof value !== 'object' || value === null) return false;
  const message = value as Record<string, unknown>;
  return (
    (message.role === 'user' || message.role === 'assistant') &&
    typeof message.content === 'string' &&
    message.content.trim().length > 0 &&
    message.content.length <= MAX_CONTENT_LENGTH
  );
};

const cleanReply = (text: string): string =>
  text
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/\u2022/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/\u2026/g, '...')
    .replace(/`{1,3}/g, '')
    .replace(/\*\*/g, '')
    .replace(/__/g, '')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s*[*+]\s+/gm, '- ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

export async function POST(request: Request) {
  const rateLimit = checkRateLimit(getClientIp(request), {
    limit: RATE_LIMIT_MAX,
    windowMs: RATE_LIMIT_WINDOW_MS,
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Too many messages. Please wait a moment and try again.' },
      {
        status: 429,
        headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) },
      },
    );
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const rawMessages = (payload as { messages?: unknown })?.messages;

  if (!Array.isArray(rawMessages)) {
    return NextResponse.json({ error: 'Messages are required.' }, { status: 400 });
  }

  const history = rawMessages.filter(isChatMessage).slice(-MAX_MESSAGES);

  if (history.length === 0 || history[history.length - 1].role !== 'user') {
    return NextResponse.json({ error: 'A user message is required.' }, { status: 400 });
  }

  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    console.error('[chat] GROQ_API_KEY is not set.');
    return NextResponse.json(
      { error: 'The assistant is not configured yet. Please try WhatsApp or email us.' },
      { status: 500 },
    );
  }

  const model = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

  try {
    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        max_tokens: 700,
        messages: [{ role: 'system', content: chatbotSystemPrompt }, ...history],
      }),
    });

    if (!groqResponse.ok) {
      const detail = await groqResponse.text();
      console.error('[chat] Groq error:', groqResponse.status, detail);
      return NextResponse.json(
        { error: 'The assistant is busy right now. Please try again in a moment.' },
        { status: 502 },
      );
    }

    const data = (await groqResponse.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const replyRaw = data.choices?.[0]?.message?.content?.trim();
    const reply = replyRaw ? cleanReply(replyRaw) : undefined;

    if (!reply) {
      return NextResponse.json(
        { error: 'The assistant could not generate a reply. Please try again.' },
        { status: 502 },
      );
    }

    return NextResponse.json({ reply });
  } catch (error) {
    console.error('[chat] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Something went wrong. Please try again or contact us on WhatsApp.' },
      { status: 500 },
    );
  }
}
