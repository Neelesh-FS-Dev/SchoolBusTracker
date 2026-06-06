/**
 * App-wide color palette. School-blue primary, bus-yellow accent.
 */
export const colors = {
  primary: '#1565C0',
  primaryDark: '#0D47A1',
  primaryLight: '#5E92F3',

  accent: '#FFC107',
  accentDark: '#FFA000',

  success: '#2E7D32',
  successLight: '#E8F5E9',
  warning: '#F9A825',
  warningLight: '#FFF8E1',
  danger: '#C62828',
  dangerLight: '#FFEBEE',
  info: '#0288D1',

  background: '#F5F7FA',
  surface: '#FFFFFF',
  card: '#FFFFFF',

  text: '#1A1A1A',
  textSecondary: '#5F6368',
  textTertiary: '#9AA0A6',
  textOnPrimary: '#FFFFFF',

  border: '#E3E7ED',
  divider: '#ECEFF3',
  disabled: '#BDBDBD',

  overlay: 'rgba(0,0,0,0.45)',
  shadow: '#000000',

  // Attendance / status chips
  present: '#2E7D32',
  presentBg: '#E8F5E9',
  absent: '#C62828',
  absentBg: '#FFEBEE',
  pending: '#9AA0A6',
  pendingBg: '#ECEFF3',

  // Fleet bus status
  onTime: '#2E7D32',
  delayed: '#FB8C00',
  sos: '#C62828',

  transparent: 'transparent',
} as const;

export type AppColor = keyof typeof colors;
