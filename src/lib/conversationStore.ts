import { getStore } from '@netlify/blobs';
import type { AssistantMessage } from '@/lib/assistant';

export type ConversationMode = 'bot' | 'human';

export type ConversationState = {
  mode: ConversationMode;
  history: AssistantMessage[];
  recentMessageIds: string[];
  pendingMessageIds: string[];
  updatedAt: number;
  handoffRequestedAt?: number;
  takenOverAt?: number;
};

const STORE_NAME = 'whatsapp-conversations';
const MAX_HISTORY = 12;
const MAX_RECENT_IDS = 20;
const MAX_PENDING_IDS = 5;
const CLAIM_WRITE_TIMEOUT_MS = 1500;

const memory = new Map<string, ConversationState>();

export const createConversation = (): ConversationState => ({
  mode: 'bot',
  history: [],
  recentMessageIds: [],
  pendingMessageIds: [],
  updatedAt: Date.now(),
});

const isAssistantMessage = (value: unknown): value is AssistantMessage => {
  if (typeof value !== 'object' || value === null) return false;
  const message = value as Record<string, unknown>;
  return (
    (message.role === 'user' || message.role === 'assistant') &&
    typeof message.content === 'string'
  );
};

const normalize = (value: unknown): ConversationState | null => {
  if (typeof value !== 'object' || value === null) return null;
  const raw = value as Record<string, unknown>;

  const mode: ConversationMode = raw.mode === 'human' ? 'human' : 'bot';
  const history = Array.isArray(raw.history) ? raw.history.filter(isAssistantMessage) : [];
  const recentMessageIds = Array.isArray(raw.recentMessageIds)
    ? raw.recentMessageIds.filter((id): id is string => typeof id === 'string')
    : [];
  const pendingMessageIds = Array.isArray(raw.pendingMessageIds)
    ? raw.pendingMessageIds.filter((id): id is string => typeof id === 'string')
    : [];

  return {
    mode,
    history: history.slice(-MAX_HISTORY),
    recentMessageIds: recentMessageIds.slice(-MAX_RECENT_IDS),
    pendingMessageIds: pendingMessageIds.slice(-MAX_PENDING_IDS),
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    handoffRequestedAt:
      typeof raw.handoffRequestedAt === 'number' ? raw.handoffRequestedAt : undefined,
    takenOverAt: typeof raw.takenOverAt === 'number' ? raw.takenOverAt : undefined,
  };
};

const openStore = () => {
  try {
    return getStore(STORE_NAME);
  } catch {
    return null;
  }
};

export const getConversation = async (key: string): Promise<ConversationState> => {
  const store = openStore();

  if (store) {
    try {
      // Race the blob read against a strict 1.5s timeout so it never hangs
      const readPromise = store.get(key, { type: 'json' });
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Blob read timeout')), 1500));

      const data = await Promise.race([readPromise, timeoutPromise]);
      const parsed = normalize(data);
      if (parsed) {
        memory.set(key, parsed);
        return parsed;
      }
    } catch (error) {
      console.warn('[conversation] Blob read skipped/timed out, using memory fallback:', error);
    }
  }

  return memory.get(key) ?? createConversation();
};

export const saveConversation = async (
  key: string,
  state: ConversationState,
): Promise<ConversationState> => {
  const next: ConversationState = {
    ...state,
    history: state.history.slice(-MAX_HISTORY),
    recentMessageIds: state.recentMessageIds.slice(-MAX_RECENT_IDS),
    pendingMessageIds: state.pendingMessageIds.slice(-MAX_PENDING_IDS),
    updatedAt: Date.now(),
  };

  memory.set(key, next);

  const store = openStore();

  if (store) {
    // Save asynchronously without blocking the reply response
    store.setJSON(key, next).catch((error) => {
      console.warn('[conversation] Background blob write failed:', error);
    });
  }

  return next;
};

export const isDuplicateMessage = (state: ConversationState, messageId: string): boolean =>
  state.recentMessageIds.includes(messageId) || state.pendingMessageIds.includes(messageId);

export const rememberMessage = (
  state: ConversationState,
  messageId: string,
): ConversationState => ({
  ...state,
  recentMessageIds: [...state.recentMessageIds, messageId].slice(-MAX_RECENT_IDS),
  pendingMessageIds: state.pendingMessageIds.filter((id) => id !== messageId),
});

/**
 * Reserve a message id before any async work happens, and persist that
 * reservation. Returns claimed: false when the id is already known (recently
 * handled or claimed by another in-flight handler), so the caller must skip
 * it. When Blob writes fail or time out we fall back to an in-memory claim,
 * which still protects against retries within the same instance.
 */
export const claimMessage = async (
  key: string,
  messageId: string,
): Promise<{ state: ConversationState; claimed: boolean }> => {
  const state = await getConversation(key);

  if (isDuplicateMessage(state, messageId)) {
    return { state, claimed: false };
  }

  const next: ConversationState = {
    ...state,
    pendingMessageIds: [...state.pendingMessageIds, messageId].slice(-MAX_PENDING_IDS),
    updatedAt: Date.now(),
  };

  const store = openStore();

  if (store) {
    try {
      const writePromise = store.setJSON(key, next);
      const timeout = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Blob write timeout')), CLAIM_WRITE_TIMEOUT_MS),
      );
      await Promise.race([writePromise, timeout]);
    } catch (error) {
      console.warn('[conversation] Blob claim write failed, using memory fallback:', error);
    }
  }

  memory.set(key, next);
  return { state: next, claimed: true };
};
