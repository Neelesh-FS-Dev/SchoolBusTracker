import { Platform } from 'react-native';
import {
  check,
  request,
  requestNotifications,
  PERMISSIONS,
  RESULTS,
  openSettings,
  type Permission,
} from 'react-native-permissions';

const isGranted = (status: string) =>
  status === RESULTS.GRANTED || status === RESULTS.LIMITED;

const FOREGROUND_LOCATION: Permission = Platform.select({
  ios: PERMISSIONS.IOS.LOCATION_WHEN_IN_USE,
  android: PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
}) as Permission;

const CAMERA: Permission = Platform.select({
  ios: PERMISSIONS.IOS.CAMERA,
  android: PERMISSIONS.ANDROID.CAMERA,
}) as Permission;

/** Foreground (when-in-use) location — needed by every map screen. */
export const requestForegroundLocation = async (): Promise<boolean> => {
  const status = await request(FOREGROUND_LOCATION);
  return isGranted(status);
};

export const checkForegroundLocation = async (): Promise<boolean> => {
  const status = await check(FOREGROUND_LOCATION);
  return isGranted(status);
};

/**
 * Background ("always") location — required for the driver trip tracking.
 * On Android 10+ this must be requested *after* foreground is granted.
 */
export const requestBackgroundLocation = async (): Promise<boolean> => {
  const fg = await requestForegroundLocation();
  if (!fg) {
    return false;
  }
  if (Platform.OS === 'ios') {
    const status = await request(PERMISSIONS.IOS.LOCATION_ALWAYS);
    return isGranted(status);
  }
  // Android
  const apiLevel = typeof Platform.Version === 'number' ? Platform.Version : 0;
  if (apiLevel >= 29) {
    const status = await request(PERMISSIONS.ANDROID.ACCESS_BACKGROUND_LOCATION);
    return isGranted(status);
  }
  return true;
};

export const requestCamera = async (): Promise<boolean> => {
  const status = await request(CAMERA);
  return isGranted(status);
};

/** Push notification permission (Android 13+ POST_NOTIFICATIONS / iOS APNs prompt). */
export const requestNotificationPermission = async (): Promise<boolean> => {
  const { status } = await requestNotifications(['alert', 'sound', 'badge']);
  return isGranted(status);
};

export { openSettings };
