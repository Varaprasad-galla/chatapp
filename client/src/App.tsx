import { ConfigProvider } from 'antd';
import { UserEntry } from './components/UserEntry';
import { ChatRoom } from './components/ChatRoom';
import { useChatStore } from './stores/useChatStore';

function App() {
  const { currentUser } = useChatStore();

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#667eea',
          borderRadius: 8,
        },
      }}
    >
      {!currentUser ? (
        <UserEntry onJoin={() => {}} />
      ) : (
        <ChatRoom />
      )}
    </ConfigProvider>
  );
}

export default App;
