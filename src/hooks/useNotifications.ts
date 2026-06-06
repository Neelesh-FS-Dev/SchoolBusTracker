import { useEffect } from 'react';

import { notificationService } from '../services/notificationService';
import { useNotificationStore } from '../store/notificationStore';

/**
 * Subscribes to the in-app notification feed for a user and keeps the
 * notification store (items + unread count) in sync.
 */
export const useNotifications = (userId?: string) => {
  const items = useNotificationStore(s => s.items);
  const unreadCount = useNotificationStore(s => s.unreadCount);
  const setItems = useNotificationStore(s => s.setItems);
  const markReadLocal = useNotificationStore(s => s.markReadLocal);

  useEffect(() => {
    if (!userId) {
      return;
    }
    const unsub = notificationService.subscribeToUser(userId, setItems);
    return unsub;
  }, [userId, setItems]);

  const markRead = async (id: string) => {
    markReadLocal(id);
    await notificationService.markRead(id);
  };

  const markAllRead = async () => {
    if (userId) {
      await notificationService.markAllRead(userId);
    }
  };

  return { items, unreadCount, markRead, markAllRead };
};
