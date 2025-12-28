export interface User {
  id: string;
  username: string;
  preferredLanguage: string;
  isOnline?: boolean;
}

export interface FriendRequest {
  id: string;
  username: string;
  preferredLanguage: string;
  isOnline: boolean;
  requestedAt: Date;
}

export interface Conversation {
  id: string;
  participant: User;
  lastMessage: string | null;
  lastMessageAt: Date | null;
  updatedAt: Date;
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

export interface ChatState {
  currentUser: User | null;
  messages: Message[];
  isConnected: boolean;
  typingUsers: Set<string>;
  activeConversationId: string | null;
  conversations: Conversation[];
}

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'ja', name: 'Japanese' },
  { code: 'zh', name: 'Chinese' },
  { code: 'ko', name: 'Korean' },
] as const;
