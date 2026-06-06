import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import type { DriverTabParamList } from '../types';
import { DriverHomeScreen } from '../screens/driver/DriverHomeScreen';
import { ActiveRouteScreen } from '../screens/driver/ActiveRouteScreen';
import { DriverProfileScreen } from '../screens/driver/DriverProfileScreen';
import { tabScreenOptions } from './tabOptions';

const Tab = createBottomTabNavigator<DriverTabParamList>();

const ICONS: Record<keyof DriverTabParamList, string> = {
  DriverHome: 'view-dashboard',
  ActiveRoute: 'map-marker-path',
  DriverProfile: 'account-circle',
};

export const DriverTabs: React.FC = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      ...tabScreenOptions,
      tabBarIcon: ({ color, size }) => (
        <Icon name={ICONS[route.name]} size={size} color={color} />
      ),
    })}>
    <Tab.Screen name="DriverHome" component={DriverHomeScreen} options={{ title: 'Home' }} />
    <Tab.Screen name="ActiveRoute" component={ActiveRouteScreen} options={{ title: 'Route' }} />
    <Tab.Screen name="DriverProfile" component={DriverProfileScreen} options={{ title: 'Profile' }} />
  </Tab.Navigator>
);
