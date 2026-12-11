import { NextResponse } from 'next/server';
import { generateAssistantReply } from '@/lib/assistant';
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

  const result = await generateAssistantReply(history);

  if (!result.ok) {
    if (result.error === 'not_configured') {
      return NextResponse.json(
        { error: 'The assistant is not configured yet. Please try WhatsApp or email us.' },
        { status: 500 },
      );
    }

    if (result.error === 'exception') {
      return NextResponse.json(
        { error: 'Something went wrong. Please try again or contact us on WhatsApp.' },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { error: 'The assistant is busy right now. Please try again in a moment.' },
      { status: 502 },
    );
  }

  return NextResponse.json({ reply: result.reply });
}
