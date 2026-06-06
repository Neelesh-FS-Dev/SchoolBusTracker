import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../constants/colors';
import type { ParentTabParamList } from '../types';
import { useNotificationStore } from '../store/notificationStore';
import { ParentHomeScreen } from '../screens/parent/ParentHomeScreen';
import { ChildrenScreen } from '../screens/parent/ChildrenScreen';
import { NotificationsScreen } from '../screens/parent/NotificationsScreen';
import { ParentProfileScreen } from '../screens/parent/ParentProfileScreen';
import { tabScreenOptions } from './tabOptions';

const Tab = createBottomTabNavigator<ParentTabParamList>();

const ICONS: Record<keyof ParentTabParamList, string> = {
  ParentHome: 'home-variant',
  Children: 'account-child',
  Notifications: 'bell',
  ParentProfile: 'account-circle',
};

export const ParentTabs: React.FC = () => {
  const unread = useNotificationStore(s => s.unreadCount);
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        ...tabScreenOptions,
        tabBarIcon: ({ color, size }) => (
          <Icon name={ICONS[route.name]} size={size} color={color} />
        ),
      })}>
      <Tab.Screen name="ParentHome" component={ParentHomeScreen} options={{ title: 'Home' }} />
      <Tab.Screen name="Children" component={ChildrenScreen} options={{ title: 'Children' }} />
      <Tab.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{
          title: 'Alerts',
          tabBarBadge: unread > 0 ? unread : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.danger },
        }}
      />
      <Tab.Screen name="ParentProfile" component={ParentProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
};
