import { useChatStore } from '@/store/chatStore';
import { useToastStore } from '@/store/toastStore';
import { Message } from '@/types';

describe('useChatStore', () => {
  beforeEach(() => {
    useChatStore.getState().clearAllChats();
  });

  test('deduplicates pending message once server snapshot contains same ID', () => {
    const store = useChatStore.getState();
    const pending: Message = {
      id: 'm_1',
      chatId: 'c_1',
      senderId: 'u_1',
      text: 'Hello',
      messageType: 'text',
      createdAt: 1000,
      status: 'sending',
      clientPending: true,
    };

    store.upsertPendingMessage('c_1', pending);
    expect(useChatStore.getState().pendingMessagesByChat.c_1).toHaveLength(1);

    store.setServerMessages('c_1', [
      { ...pending, status: 'sent', clientPending: false },
    ]);

    expect(useChatStore.getState().messagesByChat.c_1).toHaveLength(1);
    expect(useChatStore.getState().pendingMessagesByChat.c_1).toHaveLength(0);
  });

  test('marks pending message failed with error message for retry', () => {
    const store = useChatStore.getState();
    store.upsertPendingMessage('c_1', {
      id: 'm_fail',
      chatId: 'c_1',
      senderId: 'u_1',
      text: 'Retry me',
      messageType: 'text',
      createdAt: 2000,
      status: 'sending',
      clientPending: true,
    });

    store.markPendingMessageFailed('c_1', 'm_fail', 'Offline');
    const failed = useChatStore.getState().pendingMessagesByChat.c_1?.[0];
    expect(failed?.status).toBe('failed');
    expect(failed?.errorMessage).toBe('Offline');
  });
});

describe('useToastStore', () => {
  test('shows and dismisses in-app notification toast', () => {
    useToastStore.getState().showToast({
      title: 'Alice',
      body: 'Hey!',
      type: 'message',
      chatId: 'a__b',
    });
    expect(useToastStore.getState().currentToast?.title).toBe('Alice');

    useToastStore.getState().dismissToast();
    expect(useToastStore.getState().currentToast).toBeNull();
  });
});
