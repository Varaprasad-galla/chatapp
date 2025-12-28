import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useChatStore } from '../stores/useChatStore';
import { useFriendStore } from '../stores/useFriendStore';
import { Message, FriendRequest, User } from '../types';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

export const useSocket = () => {
  const socketRef = useRef<Socket | null>(null);
  const {
    currentUser,
    setIsConnected,
    addMessage,
    setConversationHistory,
    setUserTyping,
    activeConversationId,
    updateConversation,
  } = useChatStore();
  
  const {
    addPendingRequest,
    removePendingRequest,
    addFriend,
    updateFriendOnlineStatus,
  } = useFriendStore();

  useEffect(() => {
    if (!currentUser) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('✅ Connected to server');
      setIsConnected(true);

      socket.emit('user_online', {
        userId: currentUser.id,
        username: currentUser.username,
        preferredLanguage: currentUser.preferredLanguage,
      });
    });

    socket.on('disconnect', () => {
      console.log('❌ Disconnected from server');
      setIsConnected(false);
    });

    socket.on('conversation_history', (data: { conversationId: string; messages: Message[] } | Message[]) => {
      // Handle both formats: { conversationId, messages } or just messages array
      const messages = Array.isArray(data) ? data : (data.messages || []);
      setConversationHistory(messages);
    });

    socket.on('new_message', (data: { conversationId: string; message: Message } | Message) => {
      // Handle both formats: { conversationId, message } or just message
      const message = 'message' in data ? data.message : data;
      if (!message) return;
      
      addMessage(message);
      
      const convId = message.conversationId || ('conversationId' in data ? data.conversationId : null);
      if (convId) {
        updateConversation(convId, {
          lastMessage: message.originalText || '',
          lastMessageAt: new Date(message.timestamp),
        });
      }
    });

    socket.on('friend_request_received', (request: FriendRequest) => {
      console.log(`👤 Friend request from ${request.username}`);
      addPendingRequest(request);
    });

    socket.on('friend_request_response', (data: {
      accepted: boolean;
      user?: User;
      conversationId?: string;
    }) => {
      if (data.accepted && data.user) {
        console.log(`✅ Friend request accepted by ${data.user.username}`);
        addFriend(data.user);
      } else {
        console.log('❌ Friend request was rejected');
      }
    });

    socket.on('user_status_changed', (data: { userId: string; isOnline: boolean }) => {
      updateFriendOnlineStatus(data.userId, data.isOnline);
    });

    socket.on('user_typing', (data: { userId: string; isTyping: boolean }) => {
      if (data.userId !== currentUser.id) {
        setUserTyping(data.userId, data.isTyping);
      }
    });

    socket.on('error', (error: { message: string }) => {
      console.error('Socket error:', error.message);
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('conversation_history');
      socket.off('new_message');
      socket.off('friend_request_received');
      socket.off('friend_request_response');
      socket.off('user_status_changed');
      socket.off('user_typing');
      socket.off('error');
      socket.disconnect();
      socketRef.current = null;
    };
  }, [
    currentUser,
    setIsConnected,
    addMessage,
    setConversationHistory,
    setUserTyping,
    updateConversation,
    addPendingRequest,
    removePendingRequest,
    addFriend,
    updateFriendOnlineStatus,
  ]);

  const joinConversation = (conversationId: string) => {
    if (!socketRef.current || !currentUser) return;

    socketRef.current.emit('join_conversation', {
      conversationId,
      userId: currentUser.id,
    });
  };

  const sendMessage = (text: string, conversationId: string) => {
    if (!socketRef.current || !currentUser || !conversationId) return;

    const messagePayload = {
      text,
      userId: currentUser.id,
      username: currentUser.username,
      language: currentUser.preferredLanguage,
      conversationId,
    };

    socketRef.current.emit('send_message', messagePayload);
  };

  const sendTypingStatus = (isTyping: boolean) => {
    if (!socketRef.current || !currentUser || !activeConversationId) return;

    socketRef.current.emit('typing', {
      userId: currentUser.id,
      conversationId: activeConversationId,
      isTyping,
    });
  };

  return {
    socket: socketRef.current,
    sendMessage,
    sendTypingStatus,
    joinConversation,
  };
};
