import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';
import { timeAgo } from '../../utils/formatTime';
import type { AppNotification, NotificationType } from '../../types';

const ICONS: Record<NotificationType, { name: string; color: string }> = {
  eta: { name: 'bus-clock', color: colors.primary },
  attendance: { name: 'clipboard-check', color: colors.success },
  sos: { name: 'alert-octagon', color: colors.danger },
  delay: { name: 'clock-alert', color: colors.delayed },
  trip: { name: 'bus-marker', color: colors.primary },
  general: { name: 'bell', color: colors.textSecondary },
};

interface NotificationItemProps {
  notification: AppNotification;
  onPress?: () => void;
}

export const NotificationItem: React.FC<NotificationItemProps> = ({
  notification,
  onPress,
}) => {
  const meta = ICONS[notification.type] ?? ICONS.general;
  return (
    <Pressable
      onPress={onPress}
      android_ripple={{ color: colors.divider }}
      style={[styles.row, !notification.isRead && styles.unread]}>
      <View style={[styles.iconWrap, { backgroundColor: meta.color + '1A' }]}>
        <Icon name={meta.name} size={20} color={meta.color} />
      </View>
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {notification.title}
        </Text>
        <Text style={styles.text} numberOfLines={2}>
          {notification.body}
        </Text>
        <Text style={styles.time}>{timeAgo(notification.createdAt)}</Text>
      </View>
      {!notification.isRead ? <View style={styles.dot} /> : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  unread: { backgroundColor: '#F0F6FF' },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
  body: { flex: 1, marginLeft: 12 },
  title: { fontWeight: '700', fontSize: 14, color: colors.text },
  text: { color: colors.textSecondary, fontSize: 13, marginTop: 2 },
  time: { color: colors.textTertiary, fontSize: 11, marginTop: 4 },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.primary,
    marginLeft: 8,
  },
});
