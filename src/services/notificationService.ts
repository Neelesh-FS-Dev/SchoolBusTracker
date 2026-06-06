import notifee, {
  AndroidImportance,
  AuthorizationStatus,
  type Notification as NotifeeNotification,
} from '@notifee/react-native';
import type { FirebaseMessagingTypes } from '@react-native-firebase/messaging';

import type { AppNotification } from '../types';
import {
  messaging,
  notificationsCol,
  serverTimestamp,
  mapSnapshot,
} from './firebase';

const CHANNEL_ID = 'sbt-default';
const SOS_CHANNEL_ID = 'sbt-sos';

export const notificationService = {
  /** Creates Android notification channels. Call once at app start. */
  async createChannels(): Promise<void> {
    await notifee.createChannel({
      id: CHANNEL_ID,
      name: 'Bus Updates',
      importance: AndroidImportance.HIGH,
    });
    await notifee.createChannel({
      id: SOS_CHANNEL_ID,
      name: 'Emergency Alerts',
      importance: AndroidImportance.HIGH,
      sound: 'default',
      vibration: true,
    });
  },

  async requestPermission(): Promise<boolean> {
    const settings = await notifee.requestPermission();
    const fcmStatus = await messaging().requestPermission();
    const ok =
      settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED ||
      fcmStatus >= 1;
    return ok;
  },

  async getToken(): Promise<string | null> {
    try {
      return await messaging().getToken();
    } catch {
      return null;
    }
  },

  onTokenRefresh(cb: (token: string) => void) {
    return messaging().onTokenRefresh(cb);
  },

  /** Foreground FCM handler — surface via notifee so it actually shows. */
  onForegroundMessage(
    cb?: (msg: FirebaseMessagingTypes.RemoteMessage) => void,
  ) {
    return messaging().onMessage(async remoteMessage => {
      await this.displayLocal(remoteMessage);
      cb?.(remoteMessage);
    });
  },

  /** Renders an incoming RemoteMessage as a local (notifee) notification. */
  async displayLocal(
    remoteMessage: FirebaseMessagingTypes.RemoteMessage,
  ): Promise<void> {
    const isSos = remoteMessage.data?.type === 'sos';
    const notification: NotifeeNotification = {
      title: remoteMessage.notification?.title ?? 'School Bus Tracker',
      body: remoteMessage.notification?.body ?? '',
      data: remoteMessage.data,
      android: {
        channelId: isSos ? SOS_CHANNEL_ID : CHANNEL_ID,
        importance: AndroidImportance.HIGH,
        pressAction: { id: 'default' },
        color: isSos ? '#C62828' : '#1565C0',
        smallIcon: 'ic_notification',
      },
      ios: {
        sound: 'default',
        critical: isSos,
      },
    };
    await notifee.displayNotification(notification);
  },

  onNotificationOpened(
    cb: (msg: FirebaseMessagingTypes.RemoteMessage) => void,
  ) {
    return messaging().onNotificationOpenedApp(cb);
  },

  async getInitialNotification() {
    return messaging().getInitialNotification();
  },

  /* ---- In-app notification feed (Firestore) ------------------------- */

  subscribeToUser(
    userId: string,
    cb: (items: AppNotification[]) => void,
  ) {
    return notificationsCol()
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(50)
      .onSnapshot(snap => cb(mapSnapshot<AppNotification>(snap)), () => cb([]));
  },

  async markRead(notifId: string): Promise<void> {
    await notificationsCol().doc(notifId).set({ isRead: true }, { merge: true });
  },

  async markAllRead(userId: string): Promise<void> {
    const snap = await notificationsCol()
      .where('userId', '==', userId)
      .where('isRead', '==', false)
      .get();
    if (snap.empty) {
      return;
    }
    const batch = (await import('./firebase')).db().batch();
    snap.docs.forEach(d => batch.set(d.ref, { isRead: true }, { merge: true }));
    await batch.commit();
  },

  /** Client-side create (most notifications are created by Cloud Functions). */
  async create(
    data: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>,
  ): Promise<void> {
    await notificationsCol().add({
      ...data,
      isRead: false,
      createdAt: serverTimestamp(),
    });
  },
};
