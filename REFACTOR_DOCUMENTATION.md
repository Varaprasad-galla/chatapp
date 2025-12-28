# PolyglotChat Private Messaging Refactor

## Overview
Successfully refactored from global chat to private 1-on-1 messaging system with friend requests and DeepL translation.

---

## 📦 1. DATABASE SCHEMA CHANGES

### **User Model** (`/server/src/models/User.ts`)
```typescript
interface UserDocument {
  username: string;
  preferredLanguage: string;
  friends: ObjectId[];  // Array of friend UserIDs
  isOnline: boolean;
  socketId?: string;
}
```

**Changes:**
- ✅ Removed embedded `friendRequests` array (moved to separate collection)
- ✅ Kept `friends` array as references to User IDs
- ✅ Added text index for username search

---

### **FriendRequest Model** (NEW: `/server/src/models/FriendRequest.ts`)
```typescript
interface FriendRequestDocument {
  sender: ObjectId;     // User who sent request
  receiver: ObjectId;   // User who receives request
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  createdAt: Date;
  updatedAt: Date;
}
```

**Indexes:**
- Compound unique index on `(sender, receiver)` - prevents duplicate requests
- Index on `(receiver, status)` - efficient query for pending requests
- Index on `(sender, status)` - track sent requests

---

### **Conversation Model** (`/server/src/models/Conversation.ts`)
```typescript
interface ConversationDocument {
  participants: ObjectId[];    // Always exactly 2 users
  lastMessage: string | null;  // Text preview for sidebar (max 500 chars)
  lastMessageAt: Date | null;  // For sorting sidebar
  createdAt: Date;
  updatedAt: Date;
}
```

**Changes:**
- ✅ Changed `lastMessage` from ObjectId reference to string (for preview)
- ✅ Added `lastMessageAt` timestamp
- ✅ Added index on `lastMessageAt` for efficient sorting

**Indexes:**
- Unique compound index on `participants` - one conversation per pair
- Index on `lastMessageAt` - sort by activity

---

### **Message Model** (`/server/src/models/Message.ts`)
```typescript
interface MessageDocument {
  userId: string;
  username: string;
  conversationId: ObjectId;  // REQUIRED - links to conversation
  originalText: string;
  originalLanguage: string;
  translations: Map<string, string>;
  timestamp: Date;
  status: 'pending' | 'sent' | 'failed';
}
```

**Changes:**
- ✅ `conversationId` now required and indexed
- ✅ Compound index on `(conversationId, timestamp)`

---

## 🛠 2. API ENDPOINTS

### **Friend Request Management**

#### `POST /api/friends/request`
Send a friend request by username.

**Request Body:**
```json
{
  "targetUsername": "john_doe"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Friend request sent successfully",
  "data": {
    "requestId": "64abc...",
    "targetUser": {
      "id": "64def...",
      "username": "john_doe",
      "preferredLanguage": "en"
    }
  }
}
```

**Validations:**
- ✅ User exists
- ✅ Not sending to yourself
- ✅ Not already friends
- ✅ No pending request exists

---

#### `PUT /api/friends/request/:requestId?action=accept|reject`
Accept or reject a friend request.

**Query Params:** `action=accept` or `action=reject`

**Accept Response:**
```json
{
  "success": true,
  "message": "Friend request accepted",
  "data": {
    "friend": {
      "id": "64abc...",
      "username": "alice",
      "preferredLanguage": "es",
      "isOnline": true
    },
    "conversationId": "64xyz..."  // Created immediately!
  }
}
```

**Transaction Logic (Accept):**
1. Update request status to `ACCEPTED`
2. Add each user to other's `friends` array
3. Create Conversation document atomically
4. All in MongoDB transaction (ACID)

**Reject Response:**
```json
{
  "success": true,
  "message": "Friend request rejected"
}
```

---

#### `GET /api/friends/requests`
Get all pending incoming friend requests.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "64abc...",
      "sender": {
        "id": "64def...",
        "username": "bob",
        "preferredLanguage": "fr",
        "isOnline": false
      },
      "createdAt": "2025-12-28T10:00:00Z"
    }
  ]
}
```

---

### **Conversation Management**

#### `GET /api/conversations`
Get all conversations for current user, sorted by recent activity.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "64xyz...",
      "participant": {
        "id": "64abc...",
        "username": "alice",
        "preferredLanguage": "es",
        "isOnline": true
      },
      "lastMessage": "Hey! How are you?",
      "lastMessageAt": "2025-12-28T12:30:00Z",
      "updatedAt": "2025-12-28T12:30:00Z"
    }
  ]
}
```

---

### **User Search**

#### `GET /api/users/search?query=john`
Search users by username.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "64abc...",
      "username": "john_doe",
      "preferredLanguage": "en",
      "isOnline": false
    }
  ]
}
```

---

## 🔌 3. SOCKET.IO ARCHITECTURE

### **Major Change: From Broadcast to Private Rooms**

**Old (Global):**
```javascript
// Everyone joined "global-chat"
socket.join('global-chat');
io.emit('new_message', msg);  // Broadcast to all
```

**New (Private):**
```javascript
// Each user joins personal room for notifications
socket.join(userId);

// Join specific conversation rooms
socket.join(conversationId);

// Send to specific conversation only
io.to(conversationId).emit('new_message', msg);
```

---

### **Socket Events**

#### **Client → Server**

**`user_online`**
```javascript
socket.emit('user_online', {
  userId: '64abc...',
  username: 'alice',
  preferredLanguage: 'es'
});
```
- User joins their personal room: `socket.join(userId)`
- Updates `isOnline=true` in database
- Broadcasts status to all friends

---

**`join_conversation`**
```javascript
socket.emit('join_conversation', {
  conversationId: '64xyz...',
  userId: '64abc...'
});
```
- Validates user is a participant
- Joins conversation room: `socket.join(conversationId)`
- Sends conversation history

---

**`send_message`**
```javascript
socket.emit('send_message', {
  text: 'Hello!',
  userId: '64abc...',
  username: 'alice',
  language: 'es',
  conversationId: '64xyz...'
});
```
- Validates participant access
- Saves message to DB
- **Calls DeepL API** for translation
- Updates conversation `lastMessage` and `lastMessageAt`
- Emits to conversation room only

---

**`typing`**
```javascript
socket.emit('typing', {
  conversationId: '64xyz...',
  isTyping: true
});
```
- Sends typing indicator to other person in conversation

---

#### **Server → Client**

**`conversation_history`**
```javascript
socket.on('conversation_history', ({ conversationId, messages }) => {
  // Received after joining conversation
});
```

---

**`new_message`**
```javascript
socket.on('new_message', ({ conversationId, message }) => {
  // Real-time message in active conversation
});
```

---

**`friend_request_received`**
```javascript
socket.on('friend_request_received', ({ requester }) => {
  // Notification when someone sends you a friend request
  // Sent to user's personal room: io.to(userId).emit(...)
});
```

---

**`friend_request_response`**
```javascript
socket.on('friend_request_response', ({ accepted, friend, conversationId }) => {
  // Notification when your request is accepted/rejected
  // Sent to requester's personal room
});
```

---

**`user_status_changed`**
```javascript
socket.on('user_status_changed', ({ userId, isOnline }) => {
  // Friend went online/offline
});
```

---

**`user_typing`**
```javascript
socket.on('user_typing', ({ conversationId, userId, isTyping }) => {
  // Other person is typing in this conversation
});
```

---

## 🌐 4. DEEPL TRANSLATION SERVICE

### **Migration: Google Gemini → DeepL**

**Why DeepL?**
- ✅ **Higher accuracy** for translation (industry-leading)
- ✅ More natural language output
- ✅ Free tier: 500,000 characters/month
- ✅ Faster response times

---

### **Implementation** (`/server/src/services/TranslationService.ts`)

```typescript
class TranslationService {
  private readonly DEEPL_API_URL = 'https://api-free.deepl.com/v2/translate';
  
  // Language code mapping
  private languageMap = {
    'en': 'EN-US',
    'es': 'ES',
    'fr': 'FR',
    'de': 'DE',
    // ... etc
  };

  async translateText(request: TranslationRequest): Promise<string> {
    const response = await axios.post(
      this.DEEPL_API_URL,
      {
        auth_key: DEEPL_API_KEY,
        text: text,
        target_lang: this.mapLanguageCode(targetLanguage),
        source_lang: this.mapLanguageCode(sourceLanguage)
      }
    );
    
    return response.data.translations[0].text;
  }
}
```

---

### **Environment Setup**

Add to `.env`:
```bash
DEEPL_API_KEY=your_deepl_api_key_here
```

**Get API Key:**
1. Sign up at https://www.deepl.com/pro-api
2. Free tier available (no credit card)
3. Copy API key from dashboard

---

### **Language Code Mapping**

DeepL uses specific codes:
- `en` → `EN-US`
- `es` → `ES`
- `pt` → `PT-PT`
- `zh` → `ZH`

Translation service automatically handles mapping.

---

## 📱 5. FRONTEND UPDATES NEEDED

### **New Zustand Stores**

#### **useFriendStore.ts**
```typescript
interface FriendStore {
  friends: User[];
  pendingRequests: FriendRequest[];
  sentRequests: FriendRequest[];
  
  setFriends: (friends: User[]) => void;
  addPendingRequest: (request: FriendRequest) => void;
  removePendingRequest: (requestId: string) => void;
}
```

---

### **Updated useChatStore.ts**
```typescript
interface ChatStore {
  // NEW: Track active conversation
  activeConversationId: string | null;
  conversations: Conversation[];
  
  // Changed: Messages scoped to active conversation
  messages: Message[];
  
  setActiveConversation: (id: string) => void;
  setConversations: (conversations: Conversation[]) => void;
}
```

---

### **New Components Needed**

#### 1. **`<FriendRequestList />`**
- Display pending incoming requests
- Accept/Reject buttons
- Real-time updates via socket

#### 2. **`<ChatSidebar />`**
- List of conversations sorted by recent activity
- Show friend name, online status, last message preview
- Click to activate conversation

#### 3. **`<AddFriendModal />`**
- Search users by username
- Send friend request button
- Show pending/sent status

#### 4. **`<ConversationView />`**
- Header: Friend name, online status
- Messages scoped to active conversation
- Input box for new messages
- Typing indicators

#### 5. **`<UserSearch />`**
- Search input
- Results list with "Add Friend" buttons
- Filter out existing friends

---

### **Socket Hook Updates**

```typescript
// In useSocket hook:

// Listen for friend request notifications
socket.on('friend_request_received', (request) => {
  addPendingRequest(request);
  toast.info(`${request.sender.username} sent you a friend request!`);
});

// Listen for friend request responses
socket.on('friend_request_response', ({ accepted, friend, conversationId }) => {
  if (accepted) {
    addFriend(friend);
    setActiveConversation(conversationId);
    toast.success(`${friend.username} accepted your request!`);
  }
});

// Join conversation when selected
const joinConversation = (conversationId: string) => {
  socket.emit('join_conversation', { conversationId, userId });
};

// Send private message
const sendMessage = (text: string) => {
  socket.emit('send_message', {
    text,
    userId,
    username,
    language: preferredLanguage,
    conversationId: activeConversationId
  });
};
```

---

## ✅ VALIDATION & ERROR HANDLING

### **Friend Request Validation**
- ✅ Cannot send request to yourself
- ✅ Cannot send duplicate requests
- ✅ Cannot send to existing friends
- ✅ Must be receiver to accept/reject

### **Conversation Access Control**
- ✅ Only participants can join conversation
- ✅ Only participants can send messages
- ✅ Conversation created atomically with friend acceptance

### **Translation Error Handling**
- ✅ Graceful fallback if DeepL fails
- ✅ Message status: `pending` → `sent` / `failed`
- ✅ Quota exceeded warnings

---

## 🚀 DEPLOYMENT CHECKLIST

### **Environment Variables**
```bash
# Required
DEEPL_API_KEY=xxx  # Get from deepl.com/pro-api

# Optional (keep for fallback)
GEMINI_API_KEY=xxx
```

### **Database Migration**
```javascript
// Run once to add indexes
db.friendRequests.createIndex({ sender: 1, receiver: 1 }, { unique: true });
db.conversations.createIndex({ lastMessageAt: -1 });
db.users.createIndex({ username: "text" });
```

### **Dependencies**
```bash
cd server
npm install axios  # For DeepL API calls
```

---

## 📊 PERFORMANCE OPTIMIZATIONS

### **Indexes Added**
- `FriendRequest`: `(sender, receiver)` unique
- `FriendRequest`: `(receiver, status)` for pending queries
- `Conversation`: `lastMessageAt` for sidebar sorting
- `Message`: `(conversationId, timestamp)` for history
- `User`: Text index on `username` for search

### **Query Optimizations**
- Conversations pre-sorted by `lastMessageAt`
- Limit message history to 50 by default
- Pagination support for infinite scroll

---

## 🔐 SECURITY IMPROVEMENTS

- ✅ **Authorization checks** on all socket events
- ✅ **MongoDB transactions** for atomic friend acceptance
- ✅ **Unique constraints** prevent duplicate requests
- ✅ **Participant validation** before message send
- ✅ **Personal rooms** prevent message eavesdropping

---

## 📝 EXAMPLE FLOWS

### **Friend Request → Chat Flow**

1. **Alice searches for "Bob"**
   ```
   GET /api/users/search?query=bob
   ```

2. **Alice sends friend request**
   ```
   POST /api/friends/request
   Body: { targetUsername: "bob" }
   ```

3. **Bob receives real-time notification**
   ```
   Socket: friend_request_received
   ```

4. **Bob accepts request**
   ```
   PUT /api/friends/request/64abc?action=accept
   ```
   - ✅ Both added to each other's `friends` array
   - ✅ Conversation created with ID `64xyz`

5. **Alice gets notification**
   ```
   Socket: friend_request_response
   Data: { accepted: true, conversationId: "64xyz" }
   ```

6. **Both can now chat**
   ```
   Socket: join_conversation { conversationId: "64xyz" }
   Socket: send_message { text: "Hi!", conversationId: "64xyz" }
   ```

---

## 🎯 KEY DIFFERENCES: OLD vs NEW

| Feature | Old (Global Chat) | New (Private Messaging) |
|---------|------------------|------------------------|
| **Messaging** | Everyone sees all messages | Only friends in conversation |
| **Rooms** | Single `global-chat` room | Per-user + per-conversation rooms |
| **Translation** | Google Gemini | DeepL API |
| **Friend System** | None | Full request/accept/reject flow |
| **Conversations** | One global history | Multiple 1-on-1 conversations |
| **Notifications** | Broadcast to all | Targeted to specific users |
| **lastMessage** | ObjectId reference | String preview (max 500 chars) |

---

## 🛠 TESTING RECOMMENDATIONS

### **API Testing**
```bash
# Send friend request
curl -X POST http://localhost:3001/api/friends/request \
  -H "Content-Type: application/json" \
  -d '{"targetUsername": "bob"}'

# Get pending requests
curl http://localhost:3001/api/friends/requests

# Accept request
curl -X PUT "http://localhost:3001/api/friends/request/64abc?action=accept"

# Get conversations
curl http://localhost:3001/api/conversations
```

### **Socket Testing**
Use Postman or Socket.IO client to test real-time events.

---

## 📚 NEXT STEPS

1. ✅ Update client-side stores (already done)
2. ✅ Update socket hook (already done)
3. ⏳ Create UI components (RequestList, ChatSidebar, etc.)
4. ⏳ Add pagination for message history
5. ⏳ Add "read receipts" (optional)
6. ⏳ Add group chat support (future)

---

**Last Updated:** 2025-12-28
