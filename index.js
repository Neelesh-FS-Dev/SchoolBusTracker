/**
 * @format
 */
import 'react-native-gesture-handler';
import { AppRegistry } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import notifee, { EventType } from '@notifee/react-native';

import App from './App';
import { name as appName } from './app.json';

// Background / quit-state FCM: surface the message via notifee.
messaging().setBackgroundMessageHandler(async remoteMessage => {
  const isSos = remoteMessage.data?.type === 'sos';
  await notifee.displayNotification({
    title: remoteMessage.notification?.title ?? 'School Bus Tracker',
    body: remoteMessage.notification?.body ?? '',
    data: remoteMessage.data,
    android: {
      channelId: isSos ? 'sbt-sos' : 'sbt-default',
      pressAction: { id: 'default' },
      smallIcon: 'ic_notification',
      color: isSos ? '#C62828' : '#1565C0',
    },
  });
});

// Background notifee interactions (e.g. user taps a notification).
notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type === EventType.PRESS) {
    // Deep-link handling can be added here using detail.notification.data.
  }
});

AppRegistry.registerComponent(appName, () => App);
