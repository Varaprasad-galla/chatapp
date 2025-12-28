import { useEffect } from 'react';
import { Layout } from 'antd';
import { ConversationsSidebar } from './ConversationsSidebar';
import { ConversationView } from './ConversationView';
import { useChatStore } from '../stores/useChatStore';
import { useFriendStore } from '../stores/useFriendStore';
import api from '../utils/api';

export const ChatRoom: React.FC = () => {
  const { currentUser } = useChatStore();

  // Fetch conversations on mount
  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const data = await api.get('/api/conversations');
        
        if (data.success) {
          useChatStore.setState({ conversations: data.data });
        }
      } catch (error) {
        console.error('Failed to fetch conversations:', error);
      }
    };

    const fetchPendingRequests = async () => {
      try {
        const data = await api.get('/api/friends/requests');
        
        if (data.success) {
          useFriendStore.setState({ pendingRequests: data.data });
        }
      } catch (error) {
        console.error('Failed to fetch pending requests:', error);
      }
    };

    if (currentUser) {
      fetchConversations();
      fetchPendingRequests();
    }
  }, [currentUser]);

  return (
    <Layout style={{ height: '100vh', flexDirection: 'row' }}>
      <ConversationsSidebar />
      <ConversationView />
    </Layout>
  );
};
