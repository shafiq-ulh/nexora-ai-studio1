import { generateAssistantReply } from '@/lib/assistant';
import {
  getConversation,
  isDuplicateMessage,
  rememberMessage,
  saveConversation,
  type ConversationState,
} from '@/lib/conversationStore';
import {
  extractMessages,
  normalizePhone,
  sendWhatsAppText,
  verifyWebhookSignature,
  wantsHuman,
  type InboundMessage,
} from '@/lib/whatsapp';

const MAX_HISTORY = 12;
const AUTO_RESUME_MINUTES = Number(process.env.WHATSAPP_AUTO_RESUME_MINUTES) || 60;
const NUDGE_TYPES = new Set(['image', 'audio', 'video', 'document', 'sticker', 'location']);

const maskPhone = (value: string): string =>
  value.length <= 4 ? value : `${value.slice(0, 3)}***${value.slice(-2)}`;

const autoResume = (state: ConversationState): ConversationState => {
  if (
    state.mode === 'human' &&
    state.takenOverAt &&
    Date.now() - state.takenOverAt > AUTO_RESUME_MINUTES * 60_000
  ) {
    return { ...state, mode: 'bot', takenOverAt: undefined, handoffRequestedAt: undefined };
  }

  return state;
};

const notifyOwner = async (message: string): Promise<void> => {
  const owner = normalizePhone(process.env.WHATSAPP_OWNER_NUMBER || '');
  if (!owner) return;
  await sendWhatsAppText(owner, message);
};

const handleOwnerCommand = async (msg: InboundMessage, owner: string): Promise<void> => {
  const parts = msg.text.trim().split(/\s+/);
  const command = (parts[0] || '').toLowerCase();
  const target = normalizePhone(parts[1] || '');

  if ((command === 'takeover' || command === 'release' || command === 'status') && !target) {
    await sendWhatsAppText(owner, `Usage: ${command} <phone-number-in-digits>`);
    return;
  }

  if (command === 'takeover') {
    const state = await getConversation(target);
    await saveConversation(target, {
      ...state,
      mode: 'human',
      takenOverAt: Date.now(),
      handoffRequestedAt: state.handoffRequestedAt ?? Date.now(),
    });
    await sendWhatsAppText(
      owner,
      `Bot paused for ${maskPhone(target)}. Reply to them in your inbox. Send "release ${target}" to resume the bot.`,
    );
    return;
  }

  if (command === 'release') {
    const state = await getConversation(target);
    await saveConversation(target, {
      ...state,
      mode: 'bot',
      takenOverAt: undefined,
      handoffRequestedAt: undefined,
    });
    await sendWhatsAppText(owner, `Bot resumed for ${maskPhone(target)}.`);
    return;
  }

  if (command === 'status') {
    const state = await getConversation(target);
    await sendWhatsAppText(
      owner,
      `${maskPhone(target)} is in ${state.mode} mode. ${state.history.length} messages stored.`,
    );
    return;
  }

  await sendWhatsAppText(
    owner,
    'Commands: takeover <number>, release <number>, status <number>.',
  );
};

const handleCustomerMessage = async (msg: InboundMessage): Promise<void> => {
  console.log('[wa-debug] 1. handleCustomerMessage started for:', maskPhone(msg.from));
  const key = normalizePhone(msg.from);

  console.log('[wa-debug] 2. fetching conversation state...');
  let state = await getConversation(key);
  console.log('[wa-debug] 3. state fetched successfully, mode:', state.mode);

  if (isDuplicateMessage(state, msg.id)) {
    console.log('[wa-debug] duplicate message, skipping');
    return;
  }

  state = rememberMessage(state, msg.id);
  state = autoResume(state);

  const hasText = msg.type === 'text' && msg.text.length > 0;

  if (hasText) {
    state = {
      ...state,
      history: [...state.history, { role: 'user' as const, content: msg.text }].slice(
        -MAX_HISTORY,
      ),
    };
  }

  if (state.mode === 'human') {
    console.log('[wa-debug] in human mode, skipping bot reply');
    await saveConversation(key, state);
    return;
  }

  if (!hasText) {
    console.log('[wa-debug] non-text message received');
    if (NUDGE_TYPES.has(msg.type)) {
      await sendWhatsAppText(
        msg.from,
        'I can only read text messages right now. Could you type your question?',
      );
    }
    await saveConversation(key, state);
    return;
  }

  if (wantsHuman(msg.text)) {
    console.log('[wa-debug] human handoff requested');
    state = { ...state, mode: 'human', handoffRequestedAt: Date.now(), takenOverAt: Date.now() };
    await saveConversation(key, state);
    await sendWhatsAppText(
      msg.from,
      "Sure, I'm connecting you with a teammate. They'll reply here shortly.",
    );
    await notifyOwner(
      `Handoff requested by ${maskPhone(key)}. Reply to them in your inbox, then send "release ${key}".`,
    );
    return;
  }

  console.log('[wa-debug] 4. calling Groq assistant reply...');
  const result = await generateAssistantReply(state.history);
  console.log('[wa-debug] 5. Groq response received, ok:', result.ok);

  if (!result.ok) {
    console.error('[wa-debug] Groq reply failed with error:', result.error);
    await saveConversation(key, state);
    await sendWhatsAppText(
      msg.from,
      "Sorry, I couldn't reply just now. Please try again in a moment.",
    );
    return;
  }

  const latest = await getConversation(key);

  if (latest.mode === 'human') {
    console.log('[wa-debug] switched to human mode mid-flight');
    await saveConversation(key, {
      ...state,
      mode: 'human',
      takenOverAt: latest.takenOverAt,
      handoffRequestedAt: latest.handoffRequestedAt,
    });
    return;
  }

  console.log('[wa-debug] 6. sending WhatsApp reply back to user...');
  const sent = await sendWhatsAppText(msg.from, result.reply);
  console.log('[wa-debug] 7. send result:', sent);

  if (sent) {
    state = {
      ...state,
      history: [...state.history, { role: 'assistant' as const, content: result.reply }].slice(
        -MAX_HISTORY,
      ),
    };
  }

  await saveConversation(key, state);
  console.log('[wa-debug] 8. message handled successfully');
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(challenge ?? '', { status: 200 });
  }

  return new Response('Forbidden', { status: 403 });
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get('x-hub-signature-256');

  if (!verifyWebhookSignature(rawBody, signature)) {
    console.error('[wa-debug] Signature verification failed');
    return new Response('Invalid signature', { status: 401 });
  }

  let payload: unknown;

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new Response('Invalid JSON', { status: 400 });
  }

  const owner = normalizePhone(process.env.WHATSAPP_OWNER_NUMBER || '');
  const messages = extractMessages(payload);
  console.log('[wa-debug] POST received messages count:', messages.length);

  for (const msg of messages) {
    try {
      if (owner && normalizePhone(msg.from) === owner) {
        await handleOwnerCommand(msg, owner);
      } else {
        await handleCustomerMessage(msg);
      }
    } catch (error) {
      console.error('[whatsapp] CRITICAL_ERROR_IN_HANDLER:', error);
    }
  }

  return new Response('ok', { status: 200 });
}
