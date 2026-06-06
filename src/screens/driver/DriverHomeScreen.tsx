import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';

import { colors } from '../../constants/colors';
import { useAuthStore } from '../../store/authStore';
import { useTrackingStore } from '../../store/trackingStore';
import { useRouteAttendance } from '../../hooks/useAttendance';
import { busService } from '../../services/busService';
import { routeService } from '../../services/routeService';
import { studentService } from '../../services/studentService';
import { sosService } from '../../services/sosService';
import { requestBackgroundLocation } from '../../utils/permissions';
import { Button, Card, Screen } from '../../components/ui';
import { SOSButton } from '../../components/shared';
import type { Bus, DriverStackParamList, Route, SOSAlert, TripType } from '../../types';

type Nav = NativeStackNavigationProp<DriverStackParamList>;

const StatBox: React.FC<{ value: number | string; label: string; color?: string }> = ({
  value,
  label,
  color = colors.primary,
}) => (
  <View style={styles.statBox}>
    <Text style={[styles.statValue, { color }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

export const DriverHomeScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const user = useAuthStore(s => s.user);
  const { isTracking, tripType, setTripType, startTrip, endTrip, activeBusId } =
    useTrackingStore();

  const [bus, setBus] = useState<Bus | null>(null);
  const [route, setRoute] = useState<Route | null>(null);
  const [studentCount, setStudentCount] = useState(0);
  const [activeSos, setActiveSos] = useState<SOSAlert | null>(null);
  const [busy, setBusy] = useState(false);

  const { records } = useRouteAttendance(route?.id);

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
        const students = await studentService.getByRoute(b.routeId);
        if (active) setStudentCount(students.length);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) return;
    const unsub = sosService.subscribeToDriverActive(user.uid, setActiveSos);
    return unsub;
  }, [user?.uid]);

  const counts = useMemo(() => {
    const field = tripType === 'morning' ? 'morningPickup' : 'eveningDrop';
    const present = Object.values(records).filter(r => r[field] === 'present').length;
    return { present, total: studentCount };
  }, [records, studentCount, tripType]);

  const onToggleTrip = async () => {
    if (!bus || !route) {
      Toast.show({ type: 'error', text1: 'No bus/route assigned' });
      return;
    }
    setBusy(true);
    try {
      if (isTracking) {
        await endTrip();
        Toast.show({ type: 'success', text1: 'Trip ended' });
      } else {
        const ok = await requestBackgroundLocation();
        if (!ok) {
          Toast.show({
            type: 'error',
            text1: 'Location permission required',
            text2: 'Enable "Allow all the time" to share the bus location.',
          });
          return;
        }
        await startTrip(bus.id, route.id);
        Toast.show({ type: 'success', text1: 'Trip started', text2: 'Sharing live location' });
      }
    } catch (e: any) {
      Toast.show({ type: 'error', text1: 'Action failed', text2: e?.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title={`Hi, ${user?.name?.split(' ')[0] ?? 'Driver'}`} subtitle="Today’s route">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <Card style={styles.routeCard}>
          <View style={styles.routeHeader}>
            <View style={styles.routeIcon}>
              <Icon name="map-marker-path" size={24} color="#fff" />
            </View>
            <View style={styles.flex}>
              <Text style={styles.routeName}>{route?.name ?? 'No route assigned'}</Text>
              <Text style={styles.routeMeta}>
                Bus {bus?.busNumber ?? '—'} • {route?.stops?.length ?? 0} stops
              </Text>
            </View>
            <View style={[styles.liveTag, { backgroundColor: isTracking ? colors.success : colors.divider }]}>
              <Text style={[styles.liveText, { color: isTracking ? '#fff' : colors.textSecondary }]}>
                {isTracking ? 'LIVE' : 'IDLE'}
              </Text>
            </View>
          </View>

          {/* Morning / Evening toggle */}
          <View style={styles.toggle}>
            {(['morning', 'evening'] as TripType[]).map(t => (
              <Pressable
                key={t}
                onPress={() => setTripType(t)}
                style={[styles.toggleBtn, tripType === t && styles.toggleActive]}>
                <Icon
                  name={t === 'morning' ? 'weather-sunset-up' : 'weather-sunset-down'}
                  size={16}
                  color={tripType === t ? '#fff' : colors.textSecondary}
                />
                <Text style={[styles.toggleText, tripType === t && styles.toggleTextActive]}>
                  {t === 'morning' ? 'Morning' : 'Evening'}
                </Text>
              </Pressable>
            ))}
          </View>
        </Card>

        <View style={styles.statsRow}>
          <StatBox value={counts.total} label="Total" />
          <StatBox value={counts.present} label={tripType === 'morning' ? 'Boarded' : 'Dropped'} color={colors.success} />
          <StatBox value={Math.max(counts.total - counts.present, 0)} label="Remaining" color={colors.delayed} />
        </View>

        <Button
          label={isTracking ? 'End Trip' : 'Start Trip'}
          icon={isTracking ? 'stop-circle' : 'play-circle'}
          variant={isTracking ? 'danger' : 'primary'}
          size="lg"
          loading={busy}
          onPress={onToggleTrip}
          style={styles.tripBtn}
        />

        <Button
          label="Open Active Route"
          icon="navigation-variant"
          variant="outline"
          onPress={() => navigation.navigate('DriverTabs', { screen: 'ActiveRoute' } as never)}
          style={styles.secondaryBtn}
        />

        <Text style={styles.sectionTitle}>Trip checklist</Text>
        <Card>
          <ChecklistRow done={!!bus} text="Bus assigned" />
          <ChecklistRow done={!!route} text="Route loaded" />
          <ChecklistRow done={isTracking} text="Live location sharing" />
          <ChecklistRow done={counts.present > 0} text="Attendance started" last />
        </Card>
      </ScrollView>

      <SOSButton active={!!activeSos} onPress={() => navigation.navigate('SOS')} />
    </Screen>
  );
};

const ChecklistRow: React.FC<{ done: boolean; text: string; last?: boolean }> = ({ done, text, last }) => (
  <View style={[styles.checkRow, !last && styles.checkBorder]}>
    <Icon
      name={done ? 'check-circle' : 'circle-outline'}
      size={20}
      color={done ? colors.success : colors.textTertiary}
    />
    <Text style={[styles.checkText, done && styles.checkDone]}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingVertical: 12, paddingBottom: 120 },
  routeCard: { marginBottom: 14 },
  routeHeader: { flexDirection: 'row', alignItems: 'center' },
  routeIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  routeName: { fontSize: 16, fontWeight: '800', color: colors.text },
  routeMeta: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  liveTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  liveText: { fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
  toggle: { flexDirection: 'row', backgroundColor: colors.background, borderRadius: 12, padding: 4, marginTop: 16 },
  toggleBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderRadius: 9 },
  toggleActive: { backgroundColor: colors.primary },
  toggleText: { marginLeft: 6, fontWeight: '700', color: colors.textSecondary, fontSize: 13 },
  toggleTextActive: { color: '#fff' },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statBox: { flex: 1, backgroundColor: colors.surface, borderRadius: 14, paddingVertical: 16, alignItems: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  statValue: { fontSize: 24, fontWeight: '900' },
  statLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  tripBtn: { marginBottom: 10 },
  secondaryBtn: { marginBottom: 20 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: colors.text, marginBottom: 10 },
  checkRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  checkBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  checkText: { marginLeft: 10, fontSize: 14, color: colors.textSecondary },
  checkDone: { color: colors.text, fontWeight: '600' },
});
