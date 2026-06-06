import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../../constants/colors';
import { useAuthStore } from '../../store/authStore';
import { useNotifications } from '../../hooks/useNotifications';
import { EmptyState, Screen } from '../../components/ui';
import { NotificationItem } from '../../components/shared';

export const NotificationsScreen: React.FC = () => {
  const user = useAuthStore(s => s.user);
  const { items, unreadCount, markRead, markAllRead } = useNotifications(user?.uid);

  return (
    <Screen
      title="Notifications"
      subtitle={unreadCount ? `${unreadCount} unread` : 'You’re all caught up'}
      right={
        unreadCount ? (
          <Pressable onPress={markAllRead} hitSlop={8}>
            <Text style={styles.markAll}>Mark all read</Text>
          </Pressable>
        ) : null
      }
      bleed>
      <FlatList
        data={items}
        keyExtractor={n => n.id}
        renderItem={({ item }) => (
          <NotificationItem notification={item} onPress={() => markRead(item.id)} />
        )}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        contentContainerStyle={items.length ? undefined : styles.empty}
        ListEmptyComponent={
          <EmptyState
            icon="bell-outline"
            title="No notifications yet"
            message="Pickup, drop, ETA and alert updates will appear here."
          />
        }
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  markAll: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 70 },
  empty: { flexGrow: 1, justifyContent: 'center' },
});
