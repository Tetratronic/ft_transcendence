import { ConversationType, MessageType, Prisma } from '@prisma/client';

export const ChatClientEvent = {
  ConversationJoin: 'conversation.join',
  ConversationLeave: 'conversation.leave',
  MessageSend: 'message.send',
  ConversationRead: 'conversation.read',
} as const;

export const ChatServerEvent = {
  Connected: 'chat.connected',
  ConversationJoined: 'conversation.joined',
  ConversationLeft: 'conversation.left',
  MessageCreated: 'message.created',
  ConversationRead: 'conversation.read',
  PresenceSnapshot: 'presence.snapshot',
  PresenceUpdated: 'presence.updated',
} as const;

export interface ChatUserSummary {
  id: string;
  username: string;
  profile: {
    name: string | null;
    imageUrl: string | null;
  } | null;
}

export interface ChatMessagePreview {
  id: string;
  content: string | null;
  type: MessageType;
  createdAt: Date;
  senderId: string;
  sender: Pick<ChatUserSummary, 'id' | 'username'>;
}

export interface ChatConversationSummary {
  conversationId: string;
  type: ConversationType;
  title: string | null;
  lastMessageAt: Date | null;
  updatedAt: Date;
  unreadCount: number;
  lastMessage: ChatMessagePreview | null;
  participant: (ChatUserSummary & { isOnline: boolean }) | null;
}

export interface ChatConversationPage {
  conversations: ChatConversationSummary[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface ChatUnreadConversation {
  conversationId: string;
  unreadCount: number;
}

export interface ChatUnreadSummary {
  totalUnread: number;
  conversations: ChatUnreadConversation[];
}

export type ChatMessagePayload = Prisma.MessageGetPayload<{
  select: {
    id: true;
    conversationId: true;
    senderId: true;
    content: true;
    type: true;
    createdAt: true;
    updatedAt: true;
    deletedAt: true;
    replyToMessageId: true;
    clientMessageId: true;
    sender: {
      select: {
        id: true;
        username: true;
        profile: { select: { name: true; imageUrl: true } };
      };
    };
  };
}>;

export interface ChatReadStatePayload {
  conversationId: string;
  readAt: Date;
  readMessageId: string | null;
}

export interface ChatClientEventPayloads {
  [ChatClientEvent.ConversationJoin]: { conversationId: string };
  [ChatClientEvent.ConversationLeave]: { conversationId: string };
  [ChatClientEvent.MessageSend]: {
    conversationId: string;
    content?: string;
    replyToMessageId?: string;
    clientMessageId?: string;
  };
  [ChatClientEvent.ConversationRead]: {
    conversationId: string;
    lastReadMessageId?: string;
  };
}

export interface ChatServerEventPayloads {
  [ChatServerEvent.Connected]: { userId: string };
  [ChatServerEvent.ConversationJoined]: { conversationId: string };
  [ChatServerEvent.ConversationLeft]: { conversationId: string };
  [ChatServerEvent.MessageCreated]: ChatMessagePayload;
  [ChatServerEvent.ConversationRead]: ChatReadStatePayload & { userId: string };
  [ChatServerEvent.PresenceSnapshot]: { onlineUserIds: string[] };
  [ChatServerEvent.PresenceUpdated]: { userId: string; online: boolean };
}
