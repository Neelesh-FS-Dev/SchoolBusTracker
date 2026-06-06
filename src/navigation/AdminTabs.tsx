import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import type { AdminTabParamList } from '../types';
import { AdminDashboardScreen } from '../screens/admin/AdminDashboardScreen';
import { LiveFleetScreen } from '../screens/admin/LiveFleetScreen';
import { AdminReportsScreen } from '../screens/admin/AdminReportsScreen';
import { ManageRoutesScreen } from '../screens/admin/ManageRoutesScreen';
import { tabScreenOptions } from './tabOptions';

const Tab = createBottomTabNavigator<AdminTabParamList>();

const ICONS: Record<keyof AdminTabParamList, string> = {
  AdminDashboard: 'view-dashboard',
  LiveFleet: 'map-search',
  ManageRoutes: 'routes',
  AdminReports: 'chart-box',
};

export const AdminTabs: React.FC = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      ...tabScreenOptions,
      tabBarIcon: ({ color, size }) => (
        <Icon name={ICONS[route.name]} size={size} color={color} />
      ),
    })}>
    <Tab.Screen name="AdminDashboard" component={AdminDashboardScreen} options={{ title: 'Dashboard' }} />
    <Tab.Screen name="LiveFleet" component={LiveFleetScreen} options={{ title: 'Fleet' }} />
    <Tab.Screen name="ManageRoutes" component={ManageRoutesScreen} options={{ title: 'Routes' }} />
    <Tab.Screen name="AdminReports" component={AdminReportsScreen} options={{ title: 'Reports' }} />
  </Tab.Navigator>
);
