import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';
import BottomSheet, { BottomSheetView } from '@gorhom/bottom-sheet';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';
import { DEFAULT_REGION, config } from '../../constants/config';
import { lightMapStyle } from '../../constants/mapStyles';
import { useAuthStore } from '../../store/authStore';
import { trackingService } from '../../services/trackingService';
import { sosService } from '../../services/sosService';
import { busService } from '../../services/busService';
import { routeService } from '../../services/routeService';
import { regionForCoordinates } from '../../utils/distanceHelpers';
import { timeAgo } from '../../utils/formatTime';
import { BusMarker } from '../../components/shared';
import type { Bus, SOSAlert, User, Route } from '../../types';

export const LiveFleetScreen: React.FC = () => {
  const user = useAuthStore(s => s.user);
  const schoolId = user?.schoolId;
  const mapRef = useRef<MapView>(null);
  const sheetRef = useRef<BottomSheet>(null);

  const [buses, setBuses] = useState<Bus[]>([]);
  const [sosBusIds, setSosBusIds] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Bus | null>(null);
  const [driver, setDriver] = useState<User | null>(null);
  const [route, setRoute] = useState<Route | null>(null);

  const snapPoints = useMemo(() => ['30%'], []);

  useEffect(() => {
    if (!schoolId) return;
    const unsubFleet = trackingService.subscribeToFleet(schoolId, setBuses);
    const unsubSos = sosService.subscribeToActive(schoolId, (alerts: SOSAlert[]) =>
      setSosBusIds(new Set(alerts.map(a => a.busId))),
    );
    return () => {
      unsubFleet();
      unsubSos();
    };
  }, [schoolId]);

  // Fit all buses once they load.
  useEffect(() => {
    if (buses.length) {
      const region = regionForCoordinates(
        buses.map(b => ({ latitude: b.currentLat, longitude: b.currentLng })),
      );
      if (region) {
        mapRef.current?.animateToRegion(region, 600);
      }
    }
  }, [buses.length]);

  const statusFor = (bus: Bus): 'onTime' | 'delayed' | 'sos' => {
    if (sosBusIds.has(bus.id)) return 'sos';
    const stale =
      bus.lastUpdated?.toMillis &&
      Date.now() - bus.lastUpdated.toMillis() > config.staleLocationThresholdMs;
    return stale ? 'delayed' : 'onTime';
  };

  const onSelect = async (bus: Bus) => {
    setSelected(bus);
    sheetRef.current?.snapToIndex(0);
    const [drivers, r] = await Promise.all([
      busService.listUsersByRole(bus.schoolId, 'driver'),
      bus.routeId ? routeService.getRoute(bus.routeId) : Promise.resolve(null),
    ]);
    setDriver(drivers.find(d => d.uid === bus.driverId) ?? null);
    setRoute(r);
  };

  return (
    <View style={styles.flex}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFill}
        customMapStyle={lightMapStyle as any}
        initialRegion={DEFAULT_REGION}>
        {buses.map(bus => (
          <BusMarker
            key={bus.id}
            latitude={bus.currentLat}
            longitude={bus.currentLng}
            heading={bus.heading}
            label={bus.busNumber}
            status={statusFor(bus)}
            onPress={() => onSelect(bus)}
          />
        ))}
      </MapView>

      <SafeAreaView style={styles.topBar} edges={['top']} pointerEvents="box-none">
        <View style={styles.titlePill}>
          <Icon name="map-search" size={18} color={colors.primary} />
          <Text style={styles.titleText}>Live Fleet — {buses.length} active</Text>
        </View>
      </SafeAreaView>

      <View style={styles.legend} pointerEvents="none">
        <LegendItem color={colors.onTime} label="On time" />
        <LegendItem color={colors.delayed} label="Delayed" />
        <LegendItem color={colors.sos} label="SOS" />
      </View>

      <BottomSheet ref={sheetRef} index={-1} snapPoints={snapPoints} enablePanDownToClose>
        <BottomSheetView style={styles.sheet}>
          {selected ? (
            <>
              <View style={styles.sheetHead}>
                <View style={styles.busBadge}>
                  <Icon name="bus-side" size={22} color="#fff" />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.busNumber}>Bus {selected.busNumber}</Text>
                  <Text style={styles.routeName}>{route?.name ?? 'No route'}</Text>
                </View>
                <Pressable
                  style={styles.callBtn}
                  onPress={() => driver?.phone && Linking.openURL(`tel:${driver.phone}`)}>
                  <Icon name="phone" size={20} color="#fff" />
                </Pressable>
              </View>

              <View style={styles.infoRow}>
                <Info icon="account-tie" label="Driver" value={driver?.name ?? '—'} />
                <Info icon="speedometer" label="Speed" value={`${Math.round(selected.speed)} km/h`} />
              </View>
              <View style={styles.infoRow}>
                <Info icon="seat-passenger" label="Capacity" value={`${selected.capacity}`} />
                <Info icon="clock-outline" label="Updated" value={timeAgo(selected.lastUpdated)} />
              </View>
            </>
          ) : null}
        </BottomSheetView>
      </BottomSheet>
    </View>
  );
};

const LegendItem: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <View style={styles.legendItem}>
    <View style={[styles.legendDot, { backgroundColor: color }]} />
    <Text style={styles.legendText}>{label}</Text>
  </View>
);

const Info: React.FC<{ icon: string; label: string; value: string }> = ({ icon, label, value }) => (
  <View style={styles.info}>
    <Icon name={icon} size={18} color={colors.primary} />
    <View style={styles.infoText}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: { alignItems: 'center', paddingTop: 8 },
  titlePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  titleText: { marginLeft: 8, fontWeight: '800', color: colors.text },
  legend: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 10,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 2 },
  legendDot: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  legendText: { fontSize: 12, color: colors.textSecondary },
  sheet: { padding: 20 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  busBadge: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  busNumber: { fontSize: 16, fontWeight: '800', color: colors.text },
  routeName: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  callBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.success, justifyContent: 'center', alignItems: 'center' },
  infoRow: { flexDirection: 'row', marginBottom: 12 },
  info: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  infoText: { marginLeft: 8 },
  infoLabel: { fontSize: 11, color: colors.textTertiary },
  infoValue: { fontSize: 14, fontWeight: '700', color: colors.text },
});
