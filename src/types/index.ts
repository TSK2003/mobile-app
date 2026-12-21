export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export type MessageType = 'text';

export interface UserProfile {
  uid: string;
  displayName: string;
  displayNameLower?: string;
  phoneNumber: string;
  photoURL: string | null;
  about?: string;
  createdAt: number | null;
  lastActiveAt: number | null;
  privacy?: {
    showLastSeen: boolean;
    showNotificationPreview: boolean;
  };
}

export interface PublicUserSummary {
  uid: string;
  displayName: string;
  phoneNumber: string;
  photoURL: string | null;
  lastActiveAt?: number | null;
  showLastSeen?: boolean;
}

export interface Chat {
  id: string;
  participants: string[];
  participantSummaries?: Record<
    string,
    {
      displayName: string;
      photoURL: string | null;
      phoneNumber: string;
    }
  >;
  createdAt: number | null;
  lastMessage: string;
  lastMessageAt: number | null;
  lastMessageSenderId: string | null;
  lastMessageId?: string | null;
}

export interface ChatMemberData {
  uid: string;
  unreadCount: number;
  lastReadAt: number | null;
  lastDeliveredAt: number | null;
  notificationEnabled: boolean;
}

export interface ChatListItem {
  chat: Chat;
  otherUser: PublicUserSummary;
  unreadCount: number;
  notificationEnabled: boolean;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  messageType: MessageType;
  createdAt: number;
  serverCreatedAt?: number | null;
  status: MessageStatus;
  clientPending?: boolean;
  errorMessage?: string;
}

export interface CountryCode {
  name: string;
  code: string;
  dialCode: string;
  flag: string;
  minLength: number;
  maxLength: number;
}

export interface AppNotificationPayload {
  chatId?: string;
  senderId?: string;
  senderName?: string;
  messageId?: string;
  preview?: string;
}

export interface InAppToast {
  id: string;
  title: string;
  body: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'message';
  chatId?: string;
}
