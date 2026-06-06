import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';
import { useAuthStore } from '../../store/authStore';
import { useTrackingStore } from '../../store/trackingStore';
import { busService } from '../../services/busService';
import { routeService } from '../../services/routeService';
import { Avatar, Button, Card, Screen } from '../../components/ui';
import type { Bus, Route } from '../../types';

const Row: React.FC<{ icon: string; label: string; value?: string }> = ({ icon, label, value }) => (
  <View style={styles.row}>
    <Icon name={icon} size={20} color={colors.primary} />
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={styles.rowValue} numberOfLines={1}>
      {value ?? '—'}
    </Text>
  </View>
);

export const DriverProfileScreen: React.FC = () => {
  const user = useAuthStore(s => s.user);
  const signOut = useAuthStore(s => s.signOut);
  const isTracking = useTrackingStore(s => s.isTracking);
  const endTrip = useTrackingStore(s => s.endTrip);

  const [bus, setBus] = useState<Bus | null>(null);
  const [route, setRoute] = useState<Route | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!user?.uid) return;
      const b = await busService.getBusByDriver(user.uid);
      if (!active) return;
      setBus(b);
      if (b?.routeId) {
        const r = await routeService.getRoute(b.routeId);
        if (active) setRoute(r);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.uid]);

  const onSignOut = async () => {
    if (isTracking) {
      await endTrip();
    }
    await signOut();
  };

  return (
    <Screen title="Driver Profile">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Avatar uri={user?.profileImage} name={user?.name} size={84} borderColor={colors.primary} />
          <Text style={styles.name}>{user?.name}</Text>
          <View style={styles.statusPill}>
            <View style={[styles.dot, { backgroundColor: isTracking ? colors.success : colors.textTertiary }]} />
            <Text style={styles.statusText}>{isTracking ? 'On trip' : 'Off duty'}</Text>
          </View>
        </View>

        <Card padded={false} style={styles.card}>
          <Row icon="phone" label="Phone" value={user?.phone} />
          <Divider />
          <Row icon="bus" label="Assigned bus" value={bus?.busNumber} />
          <Divider />
          <Row icon="map-marker-path" label="Route" value={route?.name} />
          <Divider />
          <Row icon="seat-passenger" label="Capacity" value={bus ? `${bus.capacity} seats` : undefined} />
        </Card>

        {isTracking ? (
          <Button label="End current trip" variant="outline" icon="stop-circle" onPress={endTrip} style={styles.endBtn} />
        ) : null}

        <Button label="Sign out" variant="danger" icon="logout" onPress={onSignOut} style={styles.signOut} />
      </ScrollView>
    </Screen>
  );
};

const Divider = () => <View style={styles.divider} />;

const styles = StyleSheet.create({
  scroll: { paddingVertical: 16, paddingBottom: 32 },
  header: { alignItems: 'center', marginBottom: 24 },
  name: { fontSize: 20, fontWeight: '800', color: colors.text, marginTop: 12 },
  statusPill: { flexDirection: 'row', alignItems: 'center', marginTop: 6, backgroundColor: colors.surface, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  statusText: { fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  card: { marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 15 },
  rowLabel: { flex: 1, marginLeft: 12, fontSize: 14, color: colors.text },
  rowValue: { fontSize: 14, color: colors.textSecondary, fontWeight: '600', maxWidth: '45%' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 48 },
  endBtn: { marginBottom: 12 },
  signOut: { marginTop: 4 },
});
