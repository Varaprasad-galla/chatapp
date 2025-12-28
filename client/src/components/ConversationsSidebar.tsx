import { useState } from 'react';
import { List, Avatar, Typography, Badge, Button, Space, Empty } from 'antd';
import { UserAddOutlined, BellOutlined, LogoutOutlined } from '@ant-design/icons';
import { useChatStore } from '../stores/useChatStore';
import { useFriendStore } from '../stores/useFriendStore';
import { AddFriendModal } from './AddFriendModal';
import { FriendRequestPanel } from './FriendRequestPanel';

const { Text } = Typography;

export const ConversationsSidebar: React.FC = () => {
  const { conversations, activeConversationId, setActiveConversation, currentUser, logout } = useChatStore();
  const { pendingRequests } = useFriendStore();
  const [showAddFriend, setShowAddFriend] = useState(false);
  const [showRequests, setShowRequests] = useState(false);

  const formatTime = (date: Date | null) => {
    if (!date) return '';
    
    const now = new Date();
    const messageDate = new Date(date);
    const diffMs = now.getTime() - messageDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return messageDate.toLocaleDateString();
  };

  return (
    <div
      style={{
        width: 320,
        height: '100vh',
        background: '#fff',
        borderRight: '1px solid #e8e8e8',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '16px',
          borderBottom: '1px solid #e8e8e8',
          background: '#fafafa',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Avatar style={{ backgroundColor: '#667eea' }}>
              {currentUser?.username?.charAt(0).toUpperCase() || '?'}
            </Avatar>
            <Text strong>{currentUser?.username || 'User'}</Text>
          </div>
          <Button
            type="text"
            icon={<LogoutOutlined />}
            onClick={logout}
            danger
            size="small"
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text strong style={{ fontSize: 18 }}>Messages</Text>
          <Space>
            <Badge count={pendingRequests.length} size="small">
              <Button
                type="text"
                icon={<BellOutlined />}
                onClick={() => setShowRequests(true)}
              />
            </Badge>
            <Button
              type="primary"
              icon={<UserAddOutlined />}
              onClick={() => setShowAddFriend(true)}
              size="small"
            >
              Add Friend
            </Button>
          </Space>
        </div>
      </div>

      {/* Conversations List */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        {(!Array.isArray(conversations) || conversations.length === 0) ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="No conversations yet"
            style={{ marginTop: 60 }}
          >
            <Button type="primary" onClick={() => setShowAddFriend(true)}>
              Add a Friend to Start Chatting
            </Button>
          </Empty>
        ) : (
          <List
            dataSource={conversations.filter(conv => conv && conv.participant)}
            renderItem={(conv) => (
              <List.Item
                onClick={() => setActiveConversation(conv.id)}
                style={{
                  padding: '12px 16px',
                  cursor: 'pointer',
                  background: conv.id === activeConversationId ? '#e6f7ff' : 'transparent',
                  borderLeft: conv.id === activeConversationId ? '3px solid #1890ff' : '3px solid transparent',
                }}
                className="conversation-item"
              >
                <List.Item.Meta
                  avatar={
                    <Badge dot status={conv.participant?.isOnline ? 'success' : 'default'}>
                      <Avatar
                        style={{
                          backgroundColor: conv.participant?.isOnline ? '#52c41a' : '#8c8c8c',
                        }}
                      >
                        {conv.participant?.username?.charAt(0).toUpperCase() || '?'}
                      </Avatar>
                    </Badge>
                  }
                  title={
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Text strong>{conv.participant?.username || 'Unknown'}</Text>
                      <Text type="secondary" style={{ fontSize: 11 }}>
                        {formatTime(conv.lastMessageAt)}
                      </Text>
                    </div>
                  }
                  description={
                    <Text
                      type="secondary"
                      ellipsis
                      style={{ fontSize: 13 }}
                    >
                      {conv.lastMessage || 'No messages yet'}
                    </Text>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </div>

      {/* Modals */}
      <AddFriendModal
        open={showAddFriend}
        onClose={() => setShowAddFriend(false)}
      />

      <FriendRequestPanel
        open={showRequests}
        onClose={() => setShowRequests(false)}
      />

      <style>{`
        .conversation-item:hover {
          background: #f5f5f5 !important;
        }
      `}</style>
    </div>
  );
};
