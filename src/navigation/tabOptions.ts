import type { BottomTabNavigationOptions } from '@react-navigation/bottom-tabs';

import { colors } from '../constants/colors';

/** Shared bottom-tab styling used by every role's tab navigator. */
export const tabScreenOptions: BottomTabNavigationOptions = {
  headerShown: false,
  tabBarActiveTintColor: colors.primary,
  tabBarInactiveTintColor: colors.textTertiary,
  tabBarStyle: {
    height: 62,
    paddingBottom: 8,
    paddingTop: 6,
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
  },
  tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
};
