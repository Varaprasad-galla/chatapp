import { useEffect, useState } from 'react';
import { Modal, List, Avatar, Button, message, Empty, Typography, Space } from 'antd';
import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { useFriendStore } from '../stores/useFriendStore';
import { useChatStore } from '../stores/useChatStore';
import api from '../utils/api';

const { Text } = Typography;

interface FriendRequestPanelProps {
  open: boolean;
  onClose: () => void;
}

export const FriendRequestPanel: React.FC<FriendRequestPanelProps> = ({ open, onClose }) => {
  const { pendingRequests, removePendingRequest, addFriend } = useFriendStore();
  const { setActiveConversation } = useChatStore();
  const [respondingTo, setRespondingTo] = useState<string | null>(null);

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

  useEffect(() => {
    if (open) {
      fetchPendingRequests();
    }
  }, [open]);

  const respondToRequest = async (requestId: string, action: 'accept' | 'reject', senderUsername: string) => {
    setRespondingTo(requestId);
    try {
      const data = await api.put(`/api/friends/request/${requestId}?action=${action}`);

      if (data.success) {
        removePendingRequest(requestId);
        
        if (action === 'accept') {
          message.success(`You are now friends with ${senderUsername}!`);
          
          // Add friend to store
          if (data.data?.friend) {
            addFriend(data.data.friend);
          }
          
          // Open conversation if available
          if (data.data?.conversationId) {
            setActiveConversation(data.data.conversationId);
            onClose();
          }
        } else {
          message.info(`Friend request from ${senderUsername} rejected`);
        }
      } else {
        message.error(data.error || 'Failed to respond to request');
      }
    } catch (error) {
      message.error('Failed to respond to friend request');
      console.error('Respond error:', error);
    } finally {
      setRespondingTo(null);
    }
  };

  return (
    <Modal
      title={`Friend Requests (${pendingRequests.length})`}
      open={open}
      onCancel={onClose}
      footer={null}
      width={500}
    >
      {pendingRequests.length === 0 ? (
        <Empty
          description="No pending friend requests"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      ) : (
        <List
          dataSource={pendingRequests}
          renderItem={(request) => (
            <List.Item
              actions={[
                <Button
                  type="primary"
                  icon={<CheckOutlined />}
                  onClick={() => respondToRequest(request.id, 'accept', request.username)}
                  loading={respondingTo === request.id}
                  style={{ background: '#52c41a', borderColor: '#52c41a' }}
                >
                  Accept
                </Button>,
                <Button
                  danger
                  icon={<CloseOutlined />}
                  onClick={() => respondToRequest(request.id, 'reject', request.username)}
                  loading={respondingTo === request.id}
                >
                  Reject
                </Button>,
              ]}
            >
              <List.Item.Meta
                avatar={
                  <Avatar style={{ backgroundColor: '#1890ff' }}>
                    {request.username.charAt(0).toUpperCase()}
                  </Avatar>
                }
                title={
                  <Space>
                    <Text strong>{request.username}</Text>
                    {request.isOnline && (
                      <Text type="success" style={{ fontSize: 12 }}>● Online</Text>
                    )}
                  </Space>
                }
                description={
                  <Text type="secondary">
                    Sent {new Date(request.requestedAt).toLocaleDateString()}
                  </Text>
                }
              />
            </List.Item>
          )}
        />
      )}
    </Modal>
  );
};
