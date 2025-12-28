export interface User {
  id: string;
  username: string;
  preferredLanguage: string;
  socketId?: string;
  friends?: string[];
  friendRequests?: FriendRequest[];
  isOnline?: boolean;
}

export interface FriendRequest {
  from: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: Date;
}

export interface Conversation {
  id: string;
  participants: string[];
  lastMessage?: Message;
  updatedAt: Date;
  createdAt: Date;
}

export interface PopulatedConversation extends Omit<Conversation, 'participants'> {
  participants: User[];
}

export interface Message {
  id: string;
  userId: string;
  username: string;
  conversationId?: string;
  originalText: string;
  originalLanguage: string;
  translations: Record<string, string>;
  timestamp: Date;
  status: 'pending' | 'sent' | 'failed';
}

export interface SocketMessage {
  text: string;
  userId: string;
  username: string;
  language: string;
  conversationId: string;
}

export interface JoinRoomPayload {
  username: string;
  preferredLanguage: string;
  userId: string;
}

export interface JoinConversationPayload {
  conversationId: string;
  userId: string;
}

export interface SendFriendRequestPayload {
  targetUsername: string;
  fromUserId: string;
}

export interface AcceptFriendRequestPayload {
  requesterId: string;
  userId: string;
}

export interface TranslationRequest {
  text: string;
  targetLanguage: string;
  sourceLanguage?: string;
}

export interface ChatHistoryQuery {
  limit?: number;
  before?: Date;
  conversationId?: string;
}

export const SUPPORTED_LANGUAGES = ['en', 'es', 'fr', 'de', 'it', 'pt', 'ja', 'zh', 'ko'] as const;
export type SupportedLanguage = typeof SUPPORTED_LANGUAGES[number];
