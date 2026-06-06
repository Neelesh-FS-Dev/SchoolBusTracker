import { create } from 'zustand';

import type { AppNotification } from '../types';

interface NotificationState {
  items: AppNotification[];
  unreadCount: number;
  setItems: (items: AppNotification[]) => void;
  markReadLocal: (id: string) => void;
}

export const useNotificationStore = create<NotificationState>(set => ({
  items: [],
  unreadCount: 0,
  setItems: items =>
    set({ items, unreadCount: items.filter(i => !i.isRead).length }),
  markReadLocal: id =>
    set(state => {
      const items = state.items.map(i =>
        i.id === id ? { ...i, isRead: true } : i,
      );
      return { items, unreadCount: items.filter(i => !i.isRead).length };
    }),
}));
