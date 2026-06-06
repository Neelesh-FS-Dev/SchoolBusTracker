import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';
import { DEFAULT_REGION } from '../../constants/config';
import { lightMapStyle } from '../../constants/mapStyles';
import { useLiveTracking } from '../../hooks/useLiveTracking';
import { useRoute as useRouteData } from '../../hooks/useRoute';
import { useETA } from '../../hooks/useETA';
import { busService } from '../../services/busService';
import { studentService } from '../../services/studentService';
import { timeAgo } from '../../utils/formatTime';
import { formatETA } from '../../utils/calculateETA';
import { kmToReadable } from '../../utils/distanceHelpers';
import { BusMarker, StopMarker, RoutePolyline } from '../../components/shared';
import { Avatar } from '../../components/ui';
import type { ParentStackParamList, School, Student, User } from '../../types';

type Rt = RouteProp<ParentStackParamList, 'LiveTracking'>;

export const LiveTrackingScreen: React.FC = () => {
  const navigation = useNavigation();
  const { params } = useRoute<Rt>();
  const mapRef = useRef<MapView>(null);
  const sheetRef = useRef<BottomSheet>(null);

  const { bus, isStale } = useLiveTracking(params.busId);
  const { route, stops } = useRouteData(params.routeId);
  const { stopETAs } = useETA(bus, stops);

  const [student, setStudent] = useState<Student | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [driver, setDriver] = useState<User | null>(null);

  const snapPoints = useMemo(() => ['28%', '78%'], []);

  useEffect(() => {
    let active = true;
    (async () => {
      const s = await studentService.getById(params.studentId);
      if (active) setStudent(s);
      const b = await busService.getBus(params.busId);
      if (b && active) {
        const sc = await busService.getSchool(b.schoolId);
        if (active) setSchool(sc);
        const drivers = await busService.listUsersByRole(b.schoolId, 'driver');
        if (active) setDriver(drivers.find(d => d.uid === b.driverId) ?? null);
      }
    })();
    return () => {
      active = false;
    };
  }, [params.studentId, params.busId]);

  // Auto-pan map to follow the bus.
  useEffect(() => {
    if (bus?.currentLat && bus?.currentLng) {
      mapRef.current?.animateCamera(
        { center: { latitude: bus.currentLat, longitude: bus.currentLng } },
        { duration: 600 },
      );
    }
  }, [bus?.currentLat, bus?.currentLng]);

  const callDriver = () => {
    if (driver?.phone) {
      Linking.openURL(`tel:${driver.phone}`);
    }
  };

  return (
    <View style={styles.flex}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFill}
        customMapStyle={lightMapStyle as any}
        initialRegion={
          bus?.currentLat
            ? {
                latitude: bus.currentLat,
                longitude: bus.currentLng,
                latitudeDelta: 0.02,
                longitudeDelta: 0.02,
              }
            : DEFAULT_REGION
        }>
        {route?.polyline?.length ? <RoutePolyline coordinates={route.polyline} /> : null}

        {stops.map(s => (
          <StopMarker
            key={s.id}
            latitude={s.lat}
            longitude={s.lng}
            order={s.order + 1}
            highlighted={s.id === student?.stopId}
          />
        ))}

        {school ? (
          <StopMarker latitude={school.lat} longitude={school.lng} isSchool />
        ) : null}

        {bus ? (
          <BusMarker
            latitude={bus.currentLat}
            longitude={bus.currentLng}
            heading={bus.heading}
            status={isStale ? 'delayed' : 'onTime'}
          />
        ) : null}
      </MapView>

      <SafeAreaView style={styles.topBar} edges={['top']} pointerEvents="box-none">
        <Pressable style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </Pressable>
        {isStale ? (
          <View style={styles.staleBanner}>
            <Icon name="wifi-off" size={14} color={colors.danger} />
            <Text style={styles.staleText}>
              Last seen {timeAgo(bus?.lastUpdated)}
            </Text>
          </View>
        ) : null}
        <Pressable
          style={styles.iconBtn}
          onPress={() =>
            bus &&
            mapRef.current?.animateToRegion({
              latitude: bus.currentLat,
              longitude: bus.currentLng,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            })
          }>
          <Icon name="crosshairs-gps" size={22} color={colors.primary} />
        </Pressable>
      </SafeAreaView>

      <BottomSheet ref={sheetRef} index={0} snapPoints={snapPoints}>
        <BottomSheetScrollView contentContainerStyle={styles.sheet}>
          <View style={styles.sheetHeader}>
            <View style={styles.busBadge}>
              <Icon name="bus-side" size={22} color="#fff" />
            </View>
            <View style={styles.flex}>
              <Text style={styles.busNumber}>
                {bus?.busNumber ? `Bus ${bus.busNumber}` : route?.name ?? 'Loading…'}
              </Text>
              <Text style={styles.driverName}>
                {driver?.name ?? 'Driver'}
                {route?.name ? ` • ${route.name}` : ''}
              </Text>
            </View>
            <Pressable style={styles.callBtn} onPress={callDriver}>
              <Icon name="phone" size={20} color="#fff" />
            </Pressable>
          </View>

          <View style={styles.statsRow}>
            <Stat icon="speedometer" label="Speed" value={`${Math.round(bus?.speed ?? 0)} km/h`} />
            <Stat
              icon="map-marker-distance"
              label="Stops"
              value={`${stops.length}`}
            />
            <Stat
              icon="clock-outline"
              label="Status"
              value={bus?.isActive ? 'On trip' : 'Idle'}
            />
          </View>

          <Text style={styles.sectionTitle}>Stops & ETA</Text>
          {stopETAs.map(({ stop, etaMinutes, distanceKm }) => {
            const isChildStop = stop.id === student?.stopId;
            return (
              <View
                key={stop.id}
                style={[styles.stopRow, isChildStop && styles.childStopRow]}>
                <View style={[styles.stopDot, isChildStop && styles.childStopDot]}>
                  <Text style={styles.stopOrder}>{stop.order + 1}</Text>
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.stopName, isChildStop && styles.childStopName]}>
                    {stop.name}
                    {isChildStop ? '  • Your child’s stop' : ''}
                  </Text>
                  <Text style={styles.stopMeta}>{kmToReadable(distanceKm)} away</Text>
                </View>
                <Text style={styles.stopEta}>{formatETA(etaMinutes)}</Text>
              </View>
            );
          })}

          {student ? (
            <View style={styles.childFooter}>
              <Avatar uri={student.photo} name={student.name} size={40} />
              <Text style={styles.childFooterText}>
                Tracking {student.name}’s ride
              </Text>
            </View>
          ) : null}
        </BottomSheetScrollView>
      </BottomSheet>
    </View>
  );
};

const Stat: React.FC<{ icon: string; label: string; value: string }> = ({ icon, label, value }) => (
  <View style={styles.stat}>
    <Icon name={icon} size={20} color={colors.primary} />
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  staleBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  staleText: { color: colors.danger, fontSize: 12, fontWeight: '700', marginLeft: 6 },
  sheet: { paddingHorizontal: 20, paddingBottom: 40 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  busBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  busNumber: { fontSize: 16, fontWeight: '800', color: colors.text },
  driverName: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  callBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
  },
  stat: { alignItems: 'center', flex: 1 },
  statValue: { fontSize: 15, fontWeight: '800', color: colors.text, marginTop: 4 },
  statLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 1 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: colors.text, marginBottom: 12 },
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  childStopRow: { backgroundColor: '#FFF8E1', borderRadius: 12, paddingHorizontal: 10, borderBottomWidth: 0 },
  stopDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  childStopDot: { backgroundColor: colors.accentDark },
  stopOrder: { color: '#fff', fontWeight: '800', fontSize: 12 },
  stopName: { fontSize: 14, fontWeight: '600', color: colors.text },
  childStopName: { fontWeight: '800' },
  stopMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  stopEta: { fontSize: 13, fontWeight: '700', color: colors.primary },
  childFooter: { flexDirection: 'row', alignItems: 'center', marginTop: 20 },
  childFooterText: { marginLeft: 10, color: colors.textSecondary, fontWeight: '600' },
});
