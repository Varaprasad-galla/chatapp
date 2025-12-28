import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { User, FriendRequest } from '../types';

interface FriendStore {
  friends: User[];
  pendingRequests: FriendRequest[];
  sentRequests: FriendRequest[];
  
  setFriends: (friends: User[]) => void;
  addFriend: (friend: User) => void;
  removeFriend: (friendId: string) => void;
  updateFriendOnlineStatus: (friendId: string, isOnline: boolean) => void;
  
  setPendingRequests: (requests: FriendRequest[]) => void;
  addPendingRequest: (request: FriendRequest) => void;
  removePendingRequest: (requestId: string) => void;
  
  setSentRequests: (requests: FriendRequest[]) => void;
  addSentRequest: (request: FriendRequest) => void;
  removeSentRequest: (userId: string) => void;
  
  clearFriendData: () => void;
}

export const useFriendStore = create<FriendStore>()(
  devtools(
    (set) => ({
      friends: [],
      pendingRequests: [],
      sentRequests: [],

      setFriends: (friends) => set({ friends }),

      addFriend: (friend) =>
        set((state) => ({
          friends: [...state.friends, friend],
        })),

      removeFriend: (friendId) =>
        set((state) => ({
          friends: state.friends.filter((f) => f.id !== friendId),
        })),

      updateFriendOnlineStatus: (friendId, isOnline) =>
        set((state) => ({
          friends: state.friends.map((f) =>
            f.id === friendId ? { ...f, isOnline } : f
          ),
        })),

      setPendingRequests: (requests) => set({ pendingRequests: requests }),

      addPendingRequest: (request) =>
        set((state) => ({
          pendingRequests: [...state.pendingRequests, request],
        })),

      removePendingRequest: (requestId) =>
        set((state) => ({
          pendingRequests: state.pendingRequests.filter((r) => r.id !== requestId),
        })),

      setSentRequests: (requests) => set({ sentRequests: requests }),

      addSentRequest: (request) =>
        set((state) => ({
          sentRequests: [...state.sentRequests, request],
        })),

      removeSentRequest: (userId) =>
        set((state) => ({
          sentRequests: state.sentRequests.filter((r) => r.id !== userId),
        })),

      clearFriendData: () =>
        set({
          friends: [],
          pendingRequests: [],
          sentRequests: [],
        }),
    }),
    { name: 'FriendStore' }
  )
);
