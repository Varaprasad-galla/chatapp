# 🌍 PolyglotChat

A high-performance, scalable real-time chat application with AI-powered translation, built with TypeScript, React, Fastify, and Socket.io.

## 📋 Overview

PolyglotChat is a production-ready MVP that enables users to chat in their preferred language while messages are automatically translated in real-time using Google's Gemini AI. The architecture is designed for extensibility, making it ready for future features like WebRTC and clustering.

## 🏗️ Architecture

**Monorepo Structure:**
```
Polyglotchat/
├── server/                  # Backend (Fastify + Socket.io)
│   └── src/
│       ├── config/          # Environment and database configuration
│       ├── controllers/     # HTTP route handlers
│       ├── services/        # Business logic (Chat, Translation)
│       ├── models/          # Mongoose schemas
│       ├── routes/          # API endpoints
│       ├── sockets/         # Socket.io event handlers
│       ├── types/           # TypeScript interfaces
│       └── app.ts           # Main server entry point
│
└── client/                  # Frontend (React + Vite)
    └── src/
        ├── components/      # React components (UserEntry, ChatRoom)
        ├── stores/          # Zustand state management
        ├── hooks/           # Custom hooks (useSocket)
        ├── types/           # TypeScript interfaces
        ├── App.tsx          # Main app component
        └── main.tsx         # Entry point
```

## 🚀 Tech Stack

### Backend
- **Framework:** Fastify (high-performance HTTP server)
- **Real-time:** Socket.io with Redis Adapter
- **Database:** MongoDB with Mongoose ODM
- **AI Translation:** Google Gemini API
- **Language:** TypeScript (Strict Mode)

### Frontend
- **Framework:** React 18 with Vite
- **UI Library:** Ant Design
- **State Management:** Zustand
- **Real-time:** Socket.io Client
- **Language:** TypeScript (Strict Mode)

## ✨ Features

- ✅ **Real-time messaging** with WebSocket connections
- ✅ **AI-powered translation** to 9 languages (EN, ES, FR, DE, IT, PT, JA, ZH, KO)
- ✅ **Optimistic UI updates** for instant feedback
- ✅ **Typing indicators** to show active users
- ✅ **Message persistence** with MongoDB
- ✅ **Chat history** (last 50 messages on join)
- ✅ **Redis adapter** support for horizontal scaling
- ✅ **Strict TypeScript** for type safety
- ✅ **Controller-Service-Repository** pattern for clean architecture

## 📦 Installation

### Prerequisites
- Node.js 18+ 
- MongoDB running locally or remotely
- Redis (optional but recommended for production)
- Google Gemini API key

### Server Setup

```bash
cd server

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env and add your GEMINI_API_KEY
# GEMINI_API_KEY=your_actual_api_key_here

# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

### Client Setup

```bash
cd client

# Install dependencies
npm install

# Copy environment template (optional)
cp .env.example .env

# Start development server
npm run dev

# Build for production
npm run build
```

## 🔧 Configuration

### Server Environment Variables (.env)
```env
PORT=3001
MONGODB_URI=mongodb://localhost:27017/polyglotchat
REDIS_HOST=localhost
REDIS_PORT=6379
GEMINI_API_KEY=your_gemini_api_key_here
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
```

### Client Environment Variables (.env)
```env
VITE_SOCKET_URL=http://localhost:3001
```

## 🎯 Usage

1. **Start MongoDB** (if local):
   ```bash
   mongod
   ```

2. **Start Redis** (optional):
   ```bash
   redis-server
   ```

3. **Start the server**:
   ```bash
   cd server && npm run dev
   ```

4. **Start the client**:
   ```bash
   cd client && npm run dev
   ```

5. Open `http://localhost:5173` in your browser

6. Enter your username and select your preferred language

7. Start chatting! Messages will be automatically translated for other users.

## 🔌 API Endpoints

### HTTP Routes
- `GET /health` - Server health check
- `GET /api/messages` - Fetch chat history
  - Query params: `limit` (default: 50), `before` (timestamp)

### Socket.io Events

#### Client → Server
- `join_room` - Join the chat room
  ```ts
  { username: string, preferredLanguage: string }
  ```
- `send_message` - Send a message
  ```ts
  { text: string, userId: string, username: string, language: string }
  ```
- `typing` - Notify typing status
  ```ts
  { username: string, isTyping: boolean }
  ```

#### Server → Client
- `chat_history` - Receive chat history on join
- `new_message` - Receive new translated message
- `user_joined` - User joined notification
- `user_left` - User left notification
- `user_typing` - Typing indicator update
- `error` - Error notifications

## 🏛️ Design Patterns

### Server
- **Controller-Service-Repository**: Separation of concerns
  - Controllers handle HTTP requests
  - Services contain business logic
  - Models/Repositories handle data persistence

### Client
- **Custom Hooks**: `useSocket` for WebSocket management
- **Centralized State**: Zustand store for global state
- **Optimistic Updates**: Immediate UI feedback before server confirmation

## 🔐 Type Safety

All code is strictly typed with TypeScript:
- Shared interfaces between client and server
- No implicit `any` types
- Full IDE autocomplete and error checking

## 📈 Scalability

The architecture supports:
- **Horizontal scaling** with Redis Adapter
- **Multiple server instances** behind a load balancer
- **Future WebRTC** integration for voice/video
- **Future clustering** for improved performance

## 🧪 Code Quality

- ✅ Strict TypeScript mode enabled
- ✅ Semantic variable naming
- ✅ Minimal comments (code is self-documenting)
- ✅ Modular file structure
- ✅ Error handling and logging

## 🚧 Future Enhancements

- [ ] WebRTC for video/audio calls
- [ ] User authentication and profiles
- [ ] Multiple chat rooms
- [ ] File sharing
- [ ] Message reactions
- [ ] Read receipts
- [ ] User presence (online/offline)
- [ ] End-to-end encryption

## 📝 License

MIT

## 👥 Contributing

This is an MVP project. Feel free to fork and extend!

---

**Built with ❤️ using modern TypeScript, React, and Node.js**
