import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { Message, User, Conversation } from '../types';

interface ChatStore {
  currentUser: User | null;
  messages: Message[];
  isConnected: boolean;
  typingUsers: Set<string>;
  activeConversationId: string | null;
  conversations: Conversation[];
  
  setCurrentUser: (user: User | null) => void;
  setIsConnected: (connected: boolean) => void;
  
  setActiveConversation: (conversationId: string | null) => void;
  
  setConversations: (conversations: Conversation[]) => void;
  updateConversation: (conversationId: string, updates: Partial<Conversation>) => void;
  
  addMessage: (message: Message) => void;
  updateMessage: (id: string, updates: Partial<Message>) => void;
  
  addOptimisticMessage: (message: Omit<Message, 'id'>) => string;
  
  setConversationHistory: (messages: Message[]) => void;
  
  setUserTyping: (userId: string, isTyping: boolean) => void;
  
  clearMessages: () => void;
  logout: () => void;
}

export const useChatStore = create<ChatStore>()(
  devtools(
    persist(
      (set) => ({
      currentUser: null,
      messages: [],
      isConnected: false,
      typingUsers: new Set(),
      activeConversationId: null,
      conversations: [],

      setCurrentUser: (user) => set({ currentUser: user }),

      setIsConnected: (connected) => set({ isConnected: connected }),

      setActiveConversation: (conversationId) => 
        set({ activeConversationId: conversationId, messages: [] }),

      setConversations: (conversations) => set({ conversations: Array.isArray(conversations) ? conversations : [] }),

      updateConversation: (conversationId, updates) =>
        set((state) => ({
          conversations: state.conversations.map((conv) =>
            conv.id === conversationId ? { ...conv, ...updates } : conv
          ),
        })),

      addMessage: (message) =>
        set((state) => {
          if (message.conversationId !== state.activeConversationId) {
            return state;
          }

          const existingIndex = state.messages.findIndex((m) => m.id === message.id);
          
          if (existingIndex !== -1) {
            const updatedMessages = [...state.messages];
            updatedMessages[existingIndex] = message;
            return { messages: updatedMessages };
          }
          
          return { messages: [...state.messages, message] };
        }),

      updateMessage: (id, updates) =>
        set((state) => ({
          messages: state.messages.map((m) =>
            m.id === id ? { ...m, ...updates } : m
          ),
        })),

      addOptimisticMessage: (messageData) => {
        const optimisticId = `temp-${Date.now()}`;
        const optimisticMessage: Message = {
          ...messageData,
          id: optimisticId,
          status: 'pending',
        };

        set((state) => ({
          messages: [...state.messages, optimisticMessage],
        }));

        return optimisticId;
      },

      setConversationHistory: (messages) => set({ messages: Array.isArray(messages) ? messages : [] }),

      setUserTyping: (userId, isTyping) =>
        set((state) => {
          const newTypingUsers = new Set(state.typingUsers);
          if (isTyping) {
            newTypingUsers.add(userId);
          } else {
            newTypingUsers.delete(userId);
          }
          return { typingUsers: newTypingUsers };
        }),

      clearMessages: () => set({ messages: [] }),

      logout: () => set({
        currentUser: null,
        messages: [],
        conversations: [],
        activeConversationId: null,
        isConnected: false,
        typingUsers: new Set(),
      }),
    }),
    {
      name: 'polyglot-chat-storage',
      partialize: (state) => ({
        currentUser: state.currentUser,
      }),
    }
  ),
  { name: 'ChatStore' }
  )
);
