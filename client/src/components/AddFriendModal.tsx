import { useState, useEffect, useCallback } from 'react';
import { Modal, Input, List, Avatar, Button, message, Empty, Typography } from 'antd';
import { UserAddOutlined, SearchOutlined } from '@ant-design/icons';
import { User } from '../types';
import { useChatStore } from '../stores/useChatStore';
import api from '../utils/api';

const { Text } = Typography;

interface AddFriendModalProps {
  open: boolean;
  onClose: () => void;
}

export const AddFriendModal: React.FC<AddFriendModalProps> = ({ open, onClose }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [sendingTo, setSendingTo] = useState<string | null>(null);
  const { currentUser } = useChatStore();

  const handleSearch = useCallback(async (value: string) => {
    if (!value.trim()) {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    try {
      const data = await api.get(`/api/users/search?query=${encodeURIComponent(value)}`);
      
      if (data.success) {
        // Filter out current user
        const filtered = data.data.filter((user: User) => user.id !== currentUser?.id);
        setSearchResults(filtered);
      }
    } catch (error) {
      message.error('Failed to search users');
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  }, [currentUser?.id]);

  // Debounced search - triggers 300ms after user stops typing
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      if (searchQuery.trim()) {
        handleSearch(searchQuery);
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [searchQuery, handleSearch]);

  const sendFriendRequest = async (username: string) => {
    setSendingTo(username);
    try {
      const data = await api.post('/api/friends/request', { targetUsername: username });

      if (data.success) {
        message.success(`Friend request sent to ${username}!`);
        // Remove from search results
        setSearchResults(prev => prev.filter(u => u.username !== username));
      } else {
        message.error(data.error || 'Failed to send friend request');
      }
    } catch (error) {
      message.error('Failed to send friend request');
      console.error('Send request error:', error);
    } finally {
      setSendingTo(null);
    }
  };

  const handleClose = () => {
    setSearchQuery('');
    setSearchResults([]);
    onClose();
  };

  return (
    <Modal
      title="Add Friend"
      open={open}
      onCancel={handleClose}
      footer={null}
      width={500}
    >
      <div style={{ marginBottom: 16 }}>
        <Input
          placeholder="Search by username..."
          prefix={<SearchOutlined />}
          size="large"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          allowClear
        />
        {loading && <Text type="secondary" style={{ fontSize: 12 }}>Searching...</Text>}
      </div>

      {searchResults.length === 0 && searchQuery && !loading && (
        <Empty
          description="No users found"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      )}

      {searchResults.length > 0 && (
        <List
          dataSource={searchResults}
          renderItem={(user) => (
            <List.Item
              actions={[
                <Button
                  type="primary"
                  icon={<UserAddOutlined />}
                  onClick={() => sendFriendRequest(user.username)}
                  loading={sendingTo === user.username}
                >
                  Add Friend
                </Button>,
              ]}
            >
              <List.Item.Meta
                avatar={
                  <Avatar style={{ backgroundColor: '#1890ff' }}>
                    {user.username.charAt(0).toUpperCase()}
                  </Avatar>
                }
                title={<Text strong>{user.username}</Text>}
                description={`Language: ${user.preferredLanguage.toUpperCase()}`}
              />
            </List.Item>
          )}
        />
      )}
    </Modal>
  );
};
