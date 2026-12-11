import { createHmac, timingSafeEqual } from 'crypto';

export type InboundMessage = {
  id: string;
  from: string;
  type: string;
  text: string;
};

const GRAPH_VERSION = process.env.WHATSAPP_GRAPH_VERSION || 'v21.0';

const HANDOFF_PATTERNS = [
  /\b(human|agent|real person|representative|support team|someone)\b/i,
  /\b(talk|speak|chat) (to|with) (a |an )?(human|person|agent|someone|team)\b/i,
  /\bcall me\b/i,
];

export const normalizePhone = (value: string): string => value.replace(/[^\d]/g, '');

export const wantsHuman = (text: string): boolean =>
  HANDOFF_PATTERNS.some((pattern) => pattern.test(text));

export const verifyWebhookSignature = (rawBody: string, signature: string | null): boolean => {
  const secret = process.env.META_APP_SECRET;

  if (!secret) {
    console.error('[whatsapp] META_APP_SECRET is not set; rejecting webhook.');
    return false;
  }

  if (!signature) {
    return false;
  }

  const expected = `sha256=${createHmac('sha256', secret).update(rawBody).digest('hex')}`;
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(signature);

  if (expectedBuffer.length !== providedBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, providedBuffer);
};

export const sendWhatsAppText = async (to: string, body: string): Promise<boolean> => {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    console.error('[whatsapp] WHATSAPP_TOKEN or WHATSAPP_PHONE_NUMBER_ID is not set.');
    return false;
  }

  try {
    const response = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          type: 'text',
          text: { preview_url: false, body },
        }),
      },
    );

    if (!response.ok) {
      const detail = await response.text();
      console.error('[whatsapp] Send failed:', response.status, detail);
      return false;
    }

    return true;
  } catch (error) {
    console.error('[whatsapp] Send error:', error);
    return false;
  }
};

type WebhookMessage = {
  id?: unknown;
  from?: unknown;
  type?: unknown;
  text?: { body?: unknown };
};

type WebhookChange = { value?: { messages?: WebhookMessage[] } };
type WebhookEntry = { changes?: WebhookChange[] };
type WebhookPayload = { entry?: WebhookEntry[] };

export const extractMessages = (payload: unknown): InboundMessage[] => {
  const result: InboundMessage[] = [];

  if (typeof payload !== 'object' || payload === null) {
    return result;
  }

  const entries = (payload as WebhookPayload).entry;
  if (!Array.isArray(entries)) {
    return result;
  }

  for (const entry of entries) {
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];
    for (const change of changes) {
      const messages = Array.isArray(change?.value?.messages) ? change.value!.messages! : [];
      for (const message of messages) {
        if (typeof message?.id !== 'string' || typeof message?.from !== 'string') {
          continue;
        }

        const type = typeof message.type === 'string' ? message.type : 'unknown';
        const text =
          typeof message.text?.body === 'string' ? message.text.body.trim() : '';

        result.push({ id: message.id, from: message.from, type, text });
      }
    }
  }

  return result;
};
