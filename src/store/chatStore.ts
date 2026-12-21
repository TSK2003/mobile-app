import { create } from 'zustand';
import { ChatListItem, Message } from '@/types';

interface ChatState {
  chats: ChatListItem[];
  isLoadingChats: boolean;
  activeChatId: string | null;
  messagesByChat: Record<string, Message[]>;
  pendingMessagesByChat: Record<string, Message[]>;
  setChats: (chats: ChatListItem[]) => void;
  setLoadingChats: (loading: boolean) => void;
  setActiveChatId: (chatId: string | null) => void;
  setServerMessages: (chatId: string, messages: Message[]) => void;
  upsertPendingMessage: (chatId: string, message: Message) => void;
  removePendingMessage: (chatId: string, messageId: string) => void;
  markPendingMessageFailed: (chatId: string, messageId: string, errorMessage: string) => void;
  clearAllChats: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  chats: [],
  isLoadingChats: true,
  activeChatId: null,
  messagesByChat: {},
  pendingMessagesByChat: {},
  setChats: (chats) => set({ chats }),
  setLoadingChats: (isLoadingChats) => set({ isLoadingChats }),
  setActiveChatId: (activeChatId) => set({ activeChatId }),
  setServerMessages: (chatId, messages) =>
    set((state) => {
      const existingPending = state.pendingMessagesByChat[chatId] ?? [];
      const serverIds = new Set(messages.map((m) => m.id));
      const remainingPending = existingPending.filter((p) => !serverIds.has(p.id));
      return {
        messagesByChat: {
          ...state.messagesByChat,
          [chatId]: messages,
        },
        pendingMessagesByChat: {
          ...state.pendingMessagesByChat,
          [chatId]: remainingPending,
        },
      };
    }),
  upsertPendingMessage: (chatId, message) =>
    set((state) => {
      const list = state.pendingMessagesByChat[chatId] ?? [];
      const idx = list.findIndex((m) => m.id === message.id);
      const next = idx >= 0 ? list.map((m, i) => (i === idx ? message : m)) : [...list, message];
      return {
        pendingMessagesByChat: {
          ...state.pendingMessagesByChat,
          [chatId]: next,
        },
      };
    }),
  removePendingMessage: (chatId, messageId) =>
    set((state) => ({
      pendingMessagesByChat: {
        ...state.pendingMessagesByChat,
        [chatId]: (state.pendingMessagesByChat[chatId] ?? []).filter((m) => m.id !== messageId),
      },
    })),
  markPendingMessageFailed: (chatId, messageId, errorMessage) =>
    set((state) => ({
      pendingMessagesByChat: {
        ...state.pendingMessagesByChat,
        [chatId]: (state.pendingMessagesByChat[chatId] ?? []).map((m) =>
          m.id === messageId ? { ...m, status: 'failed' as const, errorMessage } : m
        ),
      },
    })),
  clearAllChats: () =>
    set({
      chats: [],
      isLoadingChats: false,
      activeChatId: null,
      messagesByChat: {},
      pendingMessagesByChat: {},
    }),
}));
