import { ConversationType, MessageType, Prisma } from '@prisma/client';

export const ChatClientEvent = {
  ConversationJoin: 'conversation.join',
  ConversationLeave: 'conversation.leave',
  MessageSend: 'message.send',
  MessageEdit: 'message.edit',
  MessageDelete: 'message.delete',
  TypingStarted: 'typing.started',
  TypingStopped: 'typing.stopped',
  ConversationRead: 'conversation.read',
} as const;

export const ChatServerEvent = {
  Connected: 'chat.connected',
  ConversationJoined: 'conversation.joined',
  ConversationLeft: 'conversation.left',
  MessageCreated: 'message.created',
  MessageUpdated: 'message.updated',
  MessageDeleted: 'message.deleted',
  TypingStarted: 'typing.started',
  TypingStopped: 'typing.stopped',
  ConversationRead: 'conversation.read',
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
  participant: ChatUserSummary | null;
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
  include: {
    sender: {
      select: {
        id: true;
        username: true;
        profile: { select: { name: true; imageUrl: true } };
      };
    };
  };
}>;

export interface DeletedChatMessagePayload {
  id: string;
  conversationId: string;
  senderId: string;
  deletedAt: Date;
}

export interface ChatReadStatePayload {
  conversationId: string;
  readAt: Date;
  readMessageId: string | null;
}

export interface ChatTypingPayload {
  conversationId: string;
  userId: string;
}

export interface ChatClientEventPayloads {
  [ChatClientEvent.ConversationJoin]: { conversationId: string };
  [ChatClientEvent.ConversationLeave]: { conversationId: string };
  [ChatClientEvent.MessageSend]: {
    conversationId: string;
    content?: string;
    type?: MessageType;
    replyToMessageId?: string;
    metadata?: Record<string, unknown>;
  };
  [ChatClientEvent.MessageEdit]: { messageId: string; content: string };
  [ChatClientEvent.MessageDelete]: { messageId: string };
  [ChatClientEvent.TypingStarted]: { conversationId: string };
  [ChatClientEvent.TypingStopped]: { conversationId: string };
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
  [ChatServerEvent.MessageUpdated]: ChatMessagePayload;
  [ChatServerEvent.MessageDeleted]: DeletedChatMessagePayload;
  [ChatServerEvent.TypingStarted]: ChatTypingPayload;
  [ChatServerEvent.TypingStopped]: ChatTypingPayload;
  [ChatServerEvent.ConversationRead]: ChatReadStatePayload & { userId: string };
}
