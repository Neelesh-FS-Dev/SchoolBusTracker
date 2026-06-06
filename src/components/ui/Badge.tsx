import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';
import type { AttendanceStatus } from '../../types';

type Tone = 'success' | 'danger' | 'warning' | 'neutral' | 'info' | 'primary';

interface BadgeProps {
  label: string;
  tone?: Tone;
  icon?: string;
  style?: StyleProp<ViewStyle>;
}

const TONES: Record<Tone, { bg: string; fg: string }> = {
  success: { bg: colors.successLight, fg: colors.success },
  danger: { bg: colors.dangerLight, fg: colors.danger },
  warning: { bg: colors.warningLight, fg: colors.warning },
  neutral: { bg: colors.pendingBg, fg: colors.textSecondary },
  info: { bg: '#E1F5FE', fg: colors.info },
  primary: { bg: '#E3F2FD', fg: colors.primary },
};

export const Badge: React.FC<BadgeProps> = ({ label, tone = 'neutral', icon, style }) => {
  const t = TONES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.bg }, style]}>
      {icon ? <Icon name={icon} size={13} color={t.fg} style={styles.icon} /> : null}
      <Text style={[styles.text, { color: t.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
};

/** Maps an attendance status to a ready-made badge. */
export const AttendanceBadge: React.FC<{
  status: AttendanceStatus;
  presentLabel?: string;
  absentLabel?: string;
  pendingLabel?: string;
}> = ({ status, presentLabel = 'Present', absentLabel = 'Absent', pendingLabel = 'Pending' }) => {
  if (status === 'present') {
    return <Badge label={presentLabel} tone="success" icon="check-circle" />;
  }
  if (status === 'absent') {
    return <Badge label={absentLabel} tone="danger" icon="close-circle" />;
  }
  return <Badge label={pendingLabel} tone="neutral" icon="clock-outline" />;
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  icon: { marginRight: 4 },
  text: { fontSize: 12, fontWeight: '700' },
});
