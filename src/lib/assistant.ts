import { chatbotSystemPrompt, whatsappSystemPrompt } from '@/config/chatbotKnowledge';

export type AssistantMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export type AssistantResult =
  | { ok: true; reply: string }
  | { ok: false; error: 'not_configured' | 'upstream' | 'empty' | 'exception' };

const DEFAULT_MODEL = 'openai/gpt-oss-120b';

export const cleanReply = (text: string): string =>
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

export async function generateAssistantReply(
  messages: AssistantMessage[],
  channel: 'web' | 'whatsapp' = 'web',
): Promise<AssistantResult> {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    console.error('[assistant] GROQ_API_KEY is not set.');
    return { ok: false, error: 'not_configured' };
  }

  const model = process.env.GROQ_MODEL || DEFAULT_MODEL;
  const systemPrompt = channel === 'whatsapp' ? whatsappSystemPrompt : chatbotSystemPrompt;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        max_tokens: 700,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error('[assistant] Groq error:', response.status, detail);
      return { ok: false, error: 'upstream' };
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const raw = data.choices?.[0]?.message?.content?.trim();
    const reply = raw ? cleanReply(raw) : '';

    if (!reply) {
      return { ok: false, error: 'empty' };
    }

    return { ok: true, reply };
  } catch (error) {
    console.error('[assistant] Unexpected error:', error);
    return { ok: false, error: 'exception' };
  }
}
