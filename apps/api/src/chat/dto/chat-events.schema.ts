import { z } from 'zod';

export const conversationRoomSchema = z.strictObject({
  conversationId: z.string().trim().min(1).max(100),
});

export const sendChatMessageEventSchema = z.strictObject({
  conversationId: z.string().trim().min(1).max(100),
  content: z.string().trim().min(1).max(5000),
  replyToMessageId: z.string().trim().min(1).max(100).optional(),
  clientMessageId: z.string().trim().min(1).max(100).optional(),
});

export const readChatConversationEventSchema = z.strictObject({
  conversationId: z.string().trim().min(1).max(100),
  lastReadMessageId: z.string().trim().min(1).max(100).optional(),
});
