import { getStore } from '@netlify/blobs';
import type { AssistantMessage } from '@/lib/assistant';

export type ConversationMode = 'bot' | 'human';

export type ConversationState = {
  mode: ConversationMode;
  history: AssistantMessage[];
  recentMessageIds: string[];
  updatedAt: number;
  handoffRequestedAt?: number;
  takenOverAt?: number;
};

const STORE_NAME = 'whatsapp-conversations';
const MAX_HISTORY = 12;
const MAX_RECENT_IDS = 20;

const memory = new Map<string, ConversationState>();

export const createConversation = (): ConversationState => ({
  mode: 'bot',
  history: [],
  recentMessageIds: [],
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

  return {
    mode,
    history: history.slice(-MAX_HISTORY),
    recentMessageIds: recentMessageIds.slice(-MAX_RECENT_IDS),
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
      const data = await store.get(key, { type: 'json' });
      const parsed = normalize(data);
      if (parsed) {
        memory.set(key, parsed);
        return parsed;
      }
    } catch (error) {
      console.warn('[conversation] Blob read failed, using memory fallback:', error);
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
    updatedAt: Date.now(),
  };

  memory.set(key, next);

  const store = openStore();

  if (store) {
    try {
      await store.setJSON(key, next);
    } catch (error) {
      console.warn('[conversation] Blob write failed, state kept in memory:', error);
    }
  }

  return next;
};

export const isDuplicateMessage = (state: ConversationState, messageId: string): boolean =>
  state.recentMessageIds.includes(messageId);

export const rememberMessage = (state: ConversationState, messageId: string): ConversationState => ({
  ...state,
  recentMessageIds: [...state.recentMessageIds, messageId].slice(-MAX_RECENT_IDS),
});
