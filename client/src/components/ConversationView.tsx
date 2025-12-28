import { useState, useEffect, useRef } from 'react';
import { Layout, Input, List, Avatar, Typography, Badge, Space, Empty, Button } from 'antd';
import { SendOutlined, UserOutlined } from '@ant-design/icons';
import { useChatStore } from '../stores/useChatStore';
import { useSocket } from '../hooks/useSocket';
import { Message } from '../types';

const { Header, Content, Footer } = Layout;
const { Title, Text } = Typography;
const { TextArea } = Input;

export const ConversationView: React.FC = () => {
  const [messageText, setMessageText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    currentUser,
    messages,
    isConnected,
    typingUsers,
    activeConversationId,
    conversations,
  } = useChatStore();
  
  const { sendMessage, sendTypingStatus, joinConversation } = useSocket();

  const activeConversation = conversations.find(c => c.id === activeConversationId);

  // Join conversation when selected
  useEffect(() => {
    if (activeConversationId && currentUser) {
      joinConversation(activeConversationId);
    }
  }, [activeConversationId, currentUser?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = () => {
    if (!messageText.trim() || !activeConversationId) return;

    sendMessage(messageText.trim(), activeConversationId);
    setMessageText('');
    setIsTyping(false);
    sendTypingStatus(false);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessageText(e.target.value);

    if (!isTyping && activeConversationId) {
      setIsTyping(true);
      sendTypingStatus(true);
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      sendTypingStatus(false);
    }, 2000);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const renderMessage = (message: Message) => {
    if (!message) return null;
    
    const isOwnMessage = message.userId === currentUser?.id;
    const translations = message.translations || {};
    const displayText = currentUser?.preferredLanguage
      ? translations[currentUser.preferredLanguage] || message.originalText || ''
      : message.originalText || '';

    const showTranslation = message.originalLanguage !== currentUser?.preferredLanguage &&
                           displayText !== message.originalText;

    return (
      <List.Item
        key={message.id}
        style={{
          justifyContent: isOwnMessage ? 'flex-end' : 'flex-start',
          padding: '12px 16px',
          border: 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: isOwnMessage ? 'row-reverse' : 'row',
            maxWidth: '70%',
            gap: 12,
          }}
        >
          <Avatar
            style={{
              backgroundColor: isOwnMessage ? '#1890ff' : '#52c41a',
              flexShrink: 0,
            }}
            icon={<UserOutlined />}
          >
            {message.username.charAt(0).toUpperCase()}
          </Avatar>

          <div style={{ flex: 1 }}>
            <div
              style={{
                background: isOwnMessage ? '#1890ff' : '#f0f0f0',
                color: isOwnMessage ? '#fff' : '#000',
                padding: '10px 14px',
                borderRadius: 12,
                wordWrap: 'break-word',
              }}
            >
              <Text style={{ color: 'inherit', display: 'block' }}>
                {displayText}
              </Text>
              
              {showTranslation && (
                <Text
                  type="secondary"
                  style={{
                    color: isOwnMessage ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.45)',
                    fontSize: 12,
                    fontStyle: 'italic',
                    display: 'block',
                    marginTop: 4,
                  }}
                >
                  Original: {message.originalText}
                </Text>
              )}
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 4, alignItems: 'center' }}>
              <Text type="secondary" style={{ fontSize: 11 }}>
                {new Date(message.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
              
              {message.status === 'pending' && (
                <Text type="secondary" style={{ fontSize: 11 }}>● Sending...</Text>
              )}
              {message.status === 'failed' && (
                <Text type="danger" style={{ fontSize: 11 }}>● Failed</Text>
              )}
            </div>
          </div>
        </div>
      </List.Item>
    );
  };

  if (!activeConversationId || !activeConversation || !activeConversation.participant) {
    return (
      <Layout style={{ height: '100vh', background: '#f5f5f5' }}>
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="Select a conversation to start chatting"
          style={{ marginTop: '20%' }}
        />
      </Layout>
    );
  }

  const typingUsersArray = Array.from(typingUsers);
  const participant = activeConversation.participant;

  return (
    <Layout style={{ height: '100vh' }}>
      <Header
        style={{
          background: '#fff',
          padding: '0 24px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Space>
          <Avatar
            style={{
              backgroundColor: participant.isOnline ? '#52c41a' : '#8c8c8c',
            }}
          >
            {participant.username.charAt(0).toUpperCase()}
          </Avatar>
          <div>
            <Title level={4} style={{ margin: 0 }}>
              {participant.username}
            </Title>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {participant.isOnline ? (
                <><Badge status="success" /> Active now</>
              ) : (
                <><Badge status="default" /> Offline</>
              )}
            </Text>
          </div>
        </Space>
        
        <Space>
          <Text type="secondary">
            Language: {participant.preferredLanguage?.toUpperCase() || 'N/A'}
          </Text>
        </Space>
      </Header>

      <Content
        style={{
          padding: 16,
          overflow: 'auto',
          background: '#f5f5f5',
        }}
      >
        <List
          dataSource={Array.isArray(messages) ? messages : []}
          renderItem={renderMessage}
          style={{ background: 'transparent' }}
        />
        <div ref={messagesEndRef} />

        {typingUsersArray.length > 0 && (
          <div style={{ padding: '8px 16px' }}>
            <Text type="secondary" italic style={{ fontSize: 13 }}>
              {participant.username} is typing...
            </Text>
          </div>
        )}
      </Content>

      <Footer
        style={{
          background: '#fff',
          padding: 16,
          boxShadow: '0 -2px 8px rgba(0,0,0,0.1)',
        }}
      >
        <div style={{ display: 'flex', gap: 12 }}>
          <TextArea
            value={messageText}
            onChange={handleInputChange}
            onKeyDown={handleKeyPress}
            placeholder="Type a message..."
            autoSize={{ minRows: 1, maxRows: 4 }}
            style={{ flex: 1 }}
          />
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={handleSendMessage}
            disabled={!messageText.trim() || !isConnected}
            size="large"
          >
            Send
          </Button>
        </div>
      </Footer>
    </Layout>
  );
};
