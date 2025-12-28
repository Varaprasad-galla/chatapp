# Frontend Implementation Guide

## ✅ COMPLETED (Backend)

All backend refactoring is complete:

1. ✅ **Database Schemas**
   - User model simplified
   - FriendRequest model created
   - Conversation model updated (lastMessage as string)
   - Message model enhanced

2. ✅ **API Endpoints**
   - `POST /api/friends/request` - Send friend request
   - `PUT /api/friends/request/:requestId?action=accept|reject` - Respond to request
   - `GET /api/friends/requests` - Get pending requests
   - `GET /api/conversations` - Get all conversations

3. ✅ **Socket.io**
   - Private room-based messaging
   - User-specific notification rooms
   - Conversation rooms
   - Real-time friend request notifications

4. ✅ **DeepL Translation**
   - Replaced Google Gemini with DeepL API
   - Language code mapping
   - Error handling and fallbacks

5. ✅ **Client Stores**
   - `useChatStore` refactored for conversations
   - `useFriendStore` created
   - `useSocket` hook updated

---

## 🎨 FRONTEND COMPONENTS TO BUILD

### 1. **Friend Request Management**

#### `<FriendRequestPanel>` Component

**Location:** `/client/src/components/FriendRequestPanel.tsx`

**Features:**
- Display incoming friend requests with sender info
- Accept/Reject buttons
- Real-time updates when new request arrives
- Show online status badge

**API Integration:**
```typescript
// Fetch pending requests
const fetchRequests = async () => {
  const response = await fetch('/api/friends/requests');
  const { data } = await response.json();
  setPendingRequests(data);
};

// Accept request
const acceptRequest = async (requestId: string) => {
  await fetch(`/api/friends/request/${requestId}?action=accept`, {
    method: 'PUT'
  });
  // Socket will emit friend_request_response event
};

// Reject request
const rejectRequest = async (requestId: string) => {
  await fetch(`/api/friends/request/${requestId}?action=reject`, {
    method: 'PUT'
  });
};
```

**Socket Listener:**
```typescript
useEffect(() => {
  socket.on('friend_request_received', (request) => {
    addPendingRequest(request);
    toast.info(`${request.sender.username} sent you a friend request!`);
  });
}, [socket]);
```

---

### 2. **Add Friend Modal**

#### `<AddFriendModal>` Component

**Location:** `/client/src/components/AddFriendModal.tsx`

**Features:**
- Search input for username
- Search results with user cards
- "Add Friend" button for each result
- Disable button if already friends or request pending
- Loading states

**API Integration:**
```typescript
// Search users
const searchUsers = async (query: string) => {
  const response = await fetch(`/api/users/search?query=${query}`);
  const { data } = await response.json();
  setSearchResults(data);
};

// Send friend request
const sendFriendRequest = async (username: string) => {
  const response = await fetch('/api/friends/request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetUsername: username })
  });
  
  if (response.ok) {
    toast.success('Friend request sent!');
    // Socket will notify receiver
  }
};
```

**UI Design:**
```tsx
<Modal open={isOpen} onClose={onClose}>
  <Input
    placeholder="Search by username..."
    onChange={(e) => debounceSearch(e.target.value)}
  />
  
  <div className="search-results">
    {results.map(user => (
      <UserCard
        key={user.id}
        user={user}
        onAddFriend={() => sendFriendRequest(user.username)}
        disabled={isAlreadyFriend(user.id) || hasPendingRequest(user.id)}
      />
    ))}
  </div>
</Modal>
```

---

### 3. **Conversations Sidebar**

#### `<ConversationsSidebar>` Component

**Location:** `/client/src/components/ConversationsSidebar.tsx`

**Features:**
- List of conversations sorted by recent activity
- Friend name, online status badge
- Last message preview (truncated)
- Timestamp (e.g., "2 min ago", "Yesterday")
- Highlight active conversation
- Unread message indicator (optional)

**API Integration:**
```typescript
const fetchConversations = async () => {
  const response = await fetch('/api/conversations');
  const { data } = await response.json();
  setConversations(data);
};
```

**Socket Listener:**
```typescript
socket.on('conversation_updated', ({ conversationId, lastMessage }) => {
  updateConversation(conversationId, {
    lastMessage: lastMessage.originalText,
    lastMessageAt: lastMessage.timestamp
  });
  // Re-sort conversations
});
```

**UI Design:**
```tsx
<div className="sidebar">
  <header>
    <h2>Messages</h2>
    <Button onClick={() => setShowAddFriend(true)}>
      <UserAddIcon /> Add Friend
    </Button>
  </header>
  
  <div className="conversations-list">
    {conversations.map(conv => (
      <ConversationItem
        key={conv.id}
        conversation={conv}
        active={conv.id === activeConversationId}
        onClick={() => setActiveConversation(conv.id)}
      />
    ))}
  </div>
</div>
```

**ConversationItem Structure:**
```tsx
<div className={`conversation-item ${active ? 'active' : ''}`}>
  <Avatar src={participant.avatar}>
    {participant.isOnline && <OnlineBadge />}
  </Avatar>
  
  <div className="info">
    <div className="header">
      <span className="name">{participant.username}</span>
      <span className="time">{formatTime(lastMessageAt)}</span>
    </div>
    
    <div className="preview">
      {lastMessage || 'No messages yet'}
    </div>
  </div>
</div>
```

---

### 4. **Conversation View**

#### `<ConversationView>` Component

**Location:** `/client/src/components/ConversationView.tsx`

**Features:**
- Header with friend info and online status
- Message list (scoped to active conversation)
- Auto-scroll to bottom on new message
- Typing indicator
- Message input
- Translation display (show in user's preferred language)

**Socket Integration:**
```typescript
// Join conversation when selected
useEffect(() => {
  if (activeConversationId) {
    socket.emit('join_conversation', {
      conversationId: activeConversationId,
      userId: currentUser.id
    });
    
    return () => {
      socket.emit('leave_conversation', { 
        conversationId: activeConversationId 
      });
    };
  }
}, [activeConversationId]);

// Listen for conversation history
socket.on('conversation_history', ({ messages }) => {
  setConversationHistory(messages);
});

// Listen for new messages
socket.on('new_message', ({ message }) => {
  addMessage(message);
  scrollToBottom();
});

// Listen for typing indicator
socket.on('user_typing', ({ userId, isTyping }) => {
  setUserTyping(userId, isTyping);
});
```

**Send Message:**
```typescript
const sendMessage = (text: string) => {
  socket.emit('send_message', {
    text,
    userId: currentUser.id,
    username: currentUser.username,
    language: currentUser.preferredLanguage,
    conversationId: activeConversationId
  });
};
```

**UI Design:**
```tsx
<div className="conversation-view">
  {/* Header */}
  <header>
    <Avatar>{friend.username[0]}</Avatar>
    <div>
      <h3>{friend.username}</h3>
      <span className={friend.isOnline ? 'online' : 'offline'}>
        {friend.isOnline ? 'Active now' : 'Offline'}
      </span>
    </div>
  </header>

  {/* Messages */}
  <div className="messages-container">
    {messages.map(message => (
      <MessageBubble
        key={message.id}
        message={message}
        isMine={message.userId === currentUser.id}
        translation={message.translations[currentUser.preferredLanguage]}
      />
    ))}
    
    {typingUsers.size > 0 && <TypingIndicator />}
  </div>

  {/* Input */}
  <div className="message-input">
    <Input
      value={inputText}
      onChange={(e) => setInputText(e.target.value)}
      onFocus={() => sendTypingStatus(true)}
      onBlur={() => sendTypingStatus(false)}
      placeholder="Type a message..."
    />
    <Button onClick={() => sendMessage(inputText)}>
      Send
    </Button>
  </div>
</div>
```

---

### 5. **Message Bubble**

#### `<MessageBubble>` Component

**Features:**
- Different styles for sent vs received messages
- Show original text
- Show translated text (in user's language)
- Timestamp
- Status indicator (pending/sent/failed)

**UI Design:**
```tsx
<div className={`message ${isMine ? 'mine' : 'theirs'}`}>
  <div className="bubble">
    <p className="original-text">{message.originalText}</p>
    
    {translation && translation !== message.originalText && (
      <p className="translation">
        <TranslateIcon size={14} />
        {translation}
      </p>
    )}
    
    <div className="metadata">
      <span className="time">
        {formatTime(message.timestamp)}
      </span>
      
      {isMine && (
        <StatusIcon status={message.status} />
      )}
    </div>
  </div>
</div>
```

---

## 🎨 DESIGN SYSTEM RECOMMENDATIONS

### **Colors**
```css
--primary: #0084ff;
--background: #f0f2f5;
--sidebar-bg: #ffffff;
--message-mine: #0084ff;
--message-theirs: #e4e6eb;
--online-green: #31a24c;
--offline-gray: #90949c;
```

### **Layout**
```
┌─────────────────────────────────────────────┐
│  Header (App Title, Profile, Settings)     │
├──────────────┬──────────────────────────────┤
│              │  Conversation Header          │
│ Conversations│  (Friend name, status)        │
│   Sidebar    ├──────────────────────────────┤
│              │                               │
│ [Conv 1]     │    Message List              │
│ [Conv 2]*    │    (Auto-scroll)             │
│ [Conv 3]     │                               │
│              │                               │
│ [Add Friend] ├──────────────────────────────┤
│              │  [Input Box] [Send]          │
└──────────────┴──────────────────────────────┘
```

---

## 📦 ADDITIONAL FEATURES (OPTIONAL)

### **1. Unread Message Counter**
Track unread count per conversation in sidebar.

**Implementation:**
- Add `unreadCount` to Conversation state
- Increment on `new_message` if not active conversation
- Reset to 0 when conversation is opened

### **2. Message Pagination**
Load older messages on scroll-up.

**Implementation:**
```typescript
const loadOlderMessages = async () => {
  const oldestMessage = messages[0];
  const response = await fetch(
    `/api/messages?conversationId=${activeConversationId}&before=${oldestMessage.timestamp}`
  );
  const { data } = await response.json();
  prependMessages(data);
};
```

### **3. Read Receipts**
Show when friend has seen your message.

**Socket Events:**
```typescript
// Send when message is viewed
socket.emit('message_read', { messageId, conversationId });

// Listen for read status
socket.on('message_read', ({ messageId }) => {
  updateMessage(messageId, { read: true });
});
```

### **4. Image/File Sharing**
Upload and share media in conversations.

**Implementation:**
- Add file upload to message input
- Use Cloudinary/S3 for storage
- Send image URL in message

---

## 🚀 DEPLOYMENT STEPS

### **1. Get DeepL API Key**
1. Go to https://www.deepl.com/pro-api
2. Sign up (free tier available)
3. Copy API key from dashboard
4. Add to `.env`:
   ```bash
   DEEPL_API_KEY=your_api_key_here
   ```

### **2. Start Server**
```bash
cd server
npm install
npm run dev
```

### **3. Start Client**
```bash
cd client
npm install
npm run dev
```

### **4. Test Flow**
1. Create two users
2. User A searches for User B
3. User A sends friend request
4. User B sees notification
5. User B accepts request
6. Conversation created automatically
7. Both can now chat with real-time translation!

---

## 📚 RESOURCES

### **DeepL API Docs**
- https://www.deepl.com/docs-api

### **Socket.IO Client**
- https://socket.io/docs/v4/client-api/

### **Ant Design Components**
- https://ant.design/components/overview/

---

## ✅ CHECKLIST

- [ ] Build `<FriendRequestPanel>` component
- [ ] Build `<AddFriendModal>` component
- [ ] Build `<ConversationsSidebar>` component
- [ ] Build `<ConversationView>` component
- [ ] Build `<MessageBubble>` component
- [ ] Add real-time socket listeners
- [ ] Test friend request flow
- [ ] Test conversation switching
- [ ] Test message translation
- [ ] Test online status updates
- [ ] Add loading states
- [ ] Add error handling
- [ ] Mobile responsive design
- [ ] Get DeepL API key
- [ ] Deploy to production

---

**Need Help?** Reference the `REFACTOR_DOCUMENTATION.md` for complete API details.
