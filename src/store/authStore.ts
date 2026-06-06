import { create } from 'zustand';

import { authService } from '../services/authService';
import type { User, UserRole } from '../types';

type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated';

interface AuthState {
  user: User | null;
  status: AuthStatus;
  setUser: (user: User | null) => void;
  setStatus: (status: AuthStatus) => void;
  /** Loads the full profile from Firestore and persists the session. */
  hydrateUser: (uid: string) => Promise<User | null>;
  signOut: () => Promise<void>;
  get role(): UserRole | null;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  status: 'idle',

  setUser: user =>
    set({ user, status: user ? 'authenticated' : 'unauthenticated' }),

  setStatus: status => set({ status }),

  hydrateUser: async uid => {
    set({ status: 'loading' });
    const user = await authService.fetchUser(uid);
    if (user) {
      await authService.persistSession(user);
      await authService.syncFcmToken(uid);
      set({ user, status: 'authenticated' });
    } else {
      set({ user: null, status: 'unauthenticated' });
    }
    return user;
  },

  signOut: async () => {
    await authService.signOut();
    set({ user: null, status: 'unauthenticated' });
  },

  get role() {
    return get().user?.role ?? null;
  },
}));
