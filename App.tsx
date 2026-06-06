/**
 * School Bus Tracker — root component.
 * Wires up gesture handler, safe area, Paper, navigation, notifications & toast.
 */
import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider } from 'react-native-paper';
import { NavigationContainer } from '@react-navigation/native';
import Toast from 'react-native-toast-message';

import { colors } from './src/constants/colors';
import { paperTheme, navTheme } from './src/constants/theme';
import { RootNavigator } from './src/navigation/RootNavigator';
import { notificationService } from './src/services/notificationService';
import { authService } from './src/services/authService';
import { useAuthStore } from './src/store/authStore';

function App(): React.JSX.Element {
  const setUser = useAuthStore(s => s.setUser);

  useEffect(() => {
    // Notification channels + permission + foreground handler.
    notificationService.createChannels();
    notificationService.requestPermission();
    const unsubMessage = notificationService.onForegroundMessage();

    // Keep the FCM token fresh on the signed-in user.
    const unsubToken = notificationService.onTokenRefresh(async token => {
      const uid = authService.currentUid();
      if (uid) {
        await authService.upsertUser(uid, {
          fcmToken: token,
        } as any);
      }
    });

    // React to sign-out happening elsewhere (e.g. token revoked).
    const unsubAuth = authService.onAuthStateChanged(fbUser => {
      if (!fbUser) {
        setUser(null);
      }
    });

    return () => {
      unsubMessage();
      unsubToken();
      unsubAuth();
    };
  }, [setUser]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PaperProvider theme={paperTheme}>
          <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
          <NavigationContainer theme={navTheme}>
            <RootNavigator />
          </NavigationContainer>
          <Toast />
        </PaperProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default App;
