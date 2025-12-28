import { useState } from 'react';
import { Card, Input, Button, Select, Typography, Space, message, Tabs } from 'antd';
import { UserOutlined, GlobalOutlined, LockOutlined } from '@ant-design/icons';
import { useChatStore } from '../stores/useChatStore';
import { SUPPORTED_LANGUAGES } from '../types';

const { Title, Text } = Typography;
const { Option } = Select;

interface UserEntryProps {
  onJoin: () => void;
}

export const UserEntry: React.FC<UserEntryProps> = ({ onJoin }) => {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [language, setLanguage] = useState('en');
  const [loading, setLoading] = useState(false);
  const { setCurrentUser } = useChatStore();

  const handleLogin = async () => {
    if (!username.trim() || !password) {
      message.error('Please enter username and password');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('http://localhost:3001/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setCurrentUser({
          id: data.data.user.id,
          username: data.data.user.username,
          preferredLanguage: data.data.user.preferredLanguage,
          isOnline: true,
        });
        onJoin();
      } else {
        message.error(data.error || 'Invalid username or password');
      }
    } catch (error) {
      console.error('Login error:', error);
      message.error('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!username.trim() || !password || !confirmPassword) {
      message.error('Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      message.error('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      message.error('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('http://localhost:3001/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: username.trim(),
          password,
          preferredLanguage: language,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setCurrentUser({
          id: data.data.user.id,
          username: data.data.user.username,
          preferredLanguage: data.data.user.preferredLanguage,
          isOnline: true,
        });
        message.success('Account created successfully!');
        onJoin();
      } else {
        message.error(data.error || 'Failed to register');
      }
    } catch (error) {
      console.error('Register error:', error);
      message.error('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (activeTab === 'login') {
        handleLogin();
      } else {
        handleRegister();
      }
    }
  };

  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    }}>
      <Card 
        style={{ 
          width: 420, 
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
          borderRadius: 16
        }}
      >
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div style={{ textAlign: 'center' }}>
            <Title level={2} style={{ marginBottom: 8 }}>
              🌍 PolyglotChat
            </Title>
            <Text type="secondary">
              Connect with the world in your language
            </Text>
          </div>

          <Tabs
            activeKey={activeTab}
            onChange={(key) => setActiveTab(key as 'login' | 'register')}
            centered
            items={[
              {
                key: 'login',
                label: 'Login',
                children: (
                  <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                    <div>
                      <Text strong>Username</Text>
                      <Input
                        size="large"
                        prefix={<UserOutlined />}
                        placeholder="Enter your username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        onKeyPress={handleKeyPress}
                        maxLength={20}
                        style={{ marginTop: 8 }}
                      />
                    </div>

                    <div>
                      <Text strong>Password</Text>
                      <Input.Password
                        size="large"
                        prefix={<LockOutlined />}
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onKeyPress={handleKeyPress}
                        style={{ marginTop: 8 }}
                      />
                    </div>

                    <Button
                      type="primary"
                      size="large"
                      block
                      onClick={handleLogin}
                      loading={loading}
                      disabled={!username.trim() || !password}
                      style={{ marginTop: 8 }}
                    >
                      Login
                    </Button>
                  </Space>
                ),
              },
              {
                key: 'register',
                label: 'Register',
                children: (
                  <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                    <div>
                      <Text strong>Username</Text>
                      <Input
                        size="large"
                        prefix={<UserOutlined />}
                        placeholder="Choose a username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        onKeyPress={handleKeyPress}
                        maxLength={20}
                        style={{ marginTop: 8 }}
                      />
                    </div>

                    <div>
                      <Text strong>Password</Text>
                      <Input.Password
                        size="large"
                        prefix={<LockOutlined />}
                        placeholder="Create a password (min 6 chars)"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onKeyPress={handleKeyPress}
                        style={{ marginTop: 8 }}
                      />
                    </div>

                    <div>
                      <Text strong>Confirm Password</Text>
                      <Input.Password
                        size="large"
                        prefix={<LockOutlined />}
                        placeholder="Confirm your password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        onKeyPress={handleKeyPress}
                        style={{ marginTop: 8 }}
                      />
                    </div>

                    <div>
                      <Text strong>Preferred Language</Text>
                      <Select
                        size="large"
                        value={language}
                        onChange={setLanguage}
                        style={{ width: '100%', marginTop: 8 }}
                        suffixIcon={<GlobalOutlined />}
                      >
                        {SUPPORTED_LANGUAGES.map((lang) => (
                          <Option key={lang.code} value={lang.code}>
                            {lang.name}
                          </Option>
                        ))}
                      </Select>
                    </div>

                    <Button
                      type="primary"
                      size="large"
                      block
                      onClick={handleRegister}
                      loading={loading}
                      disabled={!username.trim() || !password || !confirmPassword}
                      style={{ marginTop: 8 }}
                    >
                      Create Account
                    </Button>
                  </Space>
                ),
              },
            ]}
          />
        </Space>
      </Card>
    </div>
  );
};
