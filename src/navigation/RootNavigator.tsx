import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import type {
  ParentStackParamList,
  DriverStackParamList,
  AdminStackParamList,
} from '../types';
import { useAuthStore } from '../store/authStore';

import { AuthNavigator } from './AuthNavigator';
import { ParentTabs } from './ParentTabs';
import { DriverTabs } from './DriverTabs';
import { AdminTabs } from './AdminTabs';

// Parent detail screens
import { LiveTrackingScreen } from '../screens/parent/LiveTrackingScreen';
import { AttendanceHistoryScreen } from '../screens/parent/AttendanceHistoryScreen';
// Driver detail screens
import { AttendanceMarkScreen } from '../screens/driver/AttendanceMarkScreen';
import { SOSScreen } from '../screens/driver/SOSScreen';
// Admin detail screens
import { AddEditRouteScreen } from '../screens/admin/AddEditRouteScreen';
import { ManageDriversScreen } from '../screens/admin/ManageDriversScreen';
import { ManageStudentsScreen } from '../screens/admin/ManageStudentsScreen';
import { AssignBusScreen } from '../screens/admin/AssignBusScreen';

const ParentStack = createNativeStackNavigator<ParentStackParamList>();
const DriverStack = createNativeStackNavigator<DriverStackParamList>();
const AdminStack = createNativeStackNavigator<AdminStackParamList>();

const ParentNavigator = () => (
  <ParentStack.Navigator screenOptions={{ headerShown: false }}>
    <ParentStack.Screen name="ParentTabs" component={ParentTabs} />
    <ParentStack.Screen name="LiveTracking" component={LiveTrackingScreen} />
    <ParentStack.Screen name="AttendanceHistory" component={AttendanceHistoryScreen} />
  </ParentStack.Navigator>
);

const DriverNavigator = () => (
  <DriverStack.Navigator screenOptions={{ headerShown: false }}>
    <DriverStack.Screen name="DriverTabs" component={DriverTabs} />
    <DriverStack.Screen name="AttendanceMark" component={AttendanceMarkScreen} />
    <DriverStack.Screen
      name="SOS"
      component={SOSScreen}
      options={{ presentation: 'modal' }}
    />
  </DriverStack.Navigator>
);

const AdminNavigator = () => (
  <AdminStack.Navigator screenOptions={{ headerShown: false }}>
    <AdminStack.Screen name="AdminTabs" component={AdminTabs} />
    <AdminStack.Screen name="AddEditRoute" component={AddEditRouteScreen} />
    <AdminStack.Screen name="ManageDrivers" component={ManageDriversScreen} />
    <AdminStack.Screen name="ManageStudents" component={ManageStudentsScreen} />
    <AdminStack.Screen name="AssignBus" component={AssignBusScreen} />
  </AdminStack.Navigator>
);

/** Top-level router: swaps between auth flow and the role-specific app. */
export const RootNavigator: React.FC = () => {
  const status = useAuthStore(s => s.status);
  const role = useAuthStore(s => s.user?.role);

  if (status !== 'authenticated') {
    return <AuthNavigator />;
  }
  switch (role) {
    case 'driver':
      return <DriverNavigator />;
    case 'admin':
      return <AdminNavigator />;
    case 'parent':
    default:
      return <ParentNavigator />;
  }
};
