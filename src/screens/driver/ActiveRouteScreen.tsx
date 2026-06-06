import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';

import { colors } from '../../constants/colors';
import { DEFAULT_REGION } from '../../constants/config';
import { lightMapStyle } from '../../constants/mapStyles';
import { useAuthStore } from '../../store/authStore';
import { useTrackingStore } from '../../store/trackingStore';
import { useAttendanceStore } from '../../store/attendanceStore';
import { useLiveTracking } from '../../hooks/useLiveTracking';
import { useRoute as useRouteData } from '../../hooks/useRoute';
import { useETA } from '../../hooks/useETA';
import { useRouteAttendance } from '../../hooks/useAttendance';
import { busService } from '../../services/busService';
import { studentService } from '../../services/studentService';
import { attendanceService } from '../../services/attendanceService';
import { notificationService } from '../../services/notificationService';
import { requestForegroundLocation } from '../../utils/permissions';
import { formatETA } from '../../utils/calculateETA';
import { kmToReadable } from '../../utils/distanceHelpers';
import { Avatar } from '../../components/ui';
import { BusMarker, StopMarker, RoutePolyline, SOSButton, QRScannerModal } from '../../components/shared';
import type { Bus, DriverStackParamList, Student } from '../../types';

type Nav = NativeStackNavigationProp<DriverStackParamList>;

export const ActiveRouteScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const user = useAuthStore(s => s.user);
  const tripType = useTrackingStore(s => s.tripType);

  const mapRef = useRef<MapView>(null);
  const sheetRef = useRef<BottomSheet>(null);

  const [bus, setBus] = useState<Bus | null>(null);
  const [routeId, setRouteId] = useState<string>();
  const [stopStudents, setStopStudents] = useState<Student[]>([]);
  const [scannerOpen, setScannerOpen] = useState(false);

  const { bus: liveBus } = useLiveTracking(bus?.id);
  const { route, stops } = useRouteData(routeId);
  const { nextStop } = useETA(liveBus ?? bus, stops);
  // useRouteAttendance keeps the keyed `today` map in the attendance store fresh.
  useRouteAttendance(routeId);
  const records = useAttendanceStore(s => s.today);

  const snapPoints = useMemo(() => ['32%', '85%'], []);
  const statusField = tripType === 'morning' ? 'morningPickup' : 'eveningDrop';

  useEffect(() => {
    requestForegroundLocation();
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!user?.uid) return;
      const b = await busService.getBusByDriver(user.uid);
      if (active && b) {
        setBus(b);
        setRouteId(b.routeId);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.uid]);

  // Students waiting at the current next stop.
  useEffect(() => {
    let active = true;
    if (nextStop?.stop.id) {
      studentService.getByStop(nextStop.stop.id).then(list => active && setStopStudents(list));
    } else {
      setStopStudents([]);
    }
    return () => {
      active = false;
    };
  }, [nextStop?.stop.id]);

  const activeBus = liveBus ?? bus;
  const commonMark = activeBus && user
    ? {
        busId: activeBus.id,
        routeId: activeBus.routeId,
        driverId: user.uid,
        schoolId: activeBus.schoolId,
        markedBy: user.uid,
        tripType,
      }
    : null;

  const toggleStudent = async (student: Student, present: boolean) => {
    if (!commonMark) return;
    try {
      await attendanceService.mark({
        ...commonMark,
        studentId: student.id,
        status: present ? 'present' : 'absent',
      });
    } catch (e: any) {
      Toast.show({ type: 'error', text1: 'Failed to mark', text2: e?.message });
    }
  };

  const markAllPresent = async () => {
    if (!commonMark || stopStudents.length === 0) return;
    try {
      await attendanceService.markBatch(
        stopStudents.map(s => s.id),
        { ...commonMark, status: 'present' },
      );
      Toast.show({ type: 'success', text1: `Marked ${stopStudents.length} present` });
    } catch (e: any) {
      Toast.show({ type: 'error', text1: 'Failed', text2: e?.message });
    }
  };

  const onQrScan = async (value: string) => {
    if (!commonMark) return;
    try {
      const studentId = await attendanceService.handleQrScan(value, commonMark);
      const s = stopStudents.find(x => x.id === studentId);
      Toast.show({ type: 'success', text1: `${s?.name ?? 'Student'} marked present` });
    } catch (e: any) {
      Toast.show({ type: 'error', text1: 'Invalid QR', text2: e?.message });
    }
  };

  const arrivedAtStop = async () => {
    if (!nextStop || !activeBus) return;
    try {
      // Notify parents of students at this stop.
      await Promise.all(
        stopStudents.map(s =>
          notificationService.create({
            userId: s.parentId,
            schoolId: activeBus.schoolId,
            title: 'Bus arrived',
            body: `Bus ${activeBus.busNumber} has reached ${nextStop.stop.name}.`,
            type: 'eta',
            data: { stopId: nextStop.stop.id, busId: activeBus.id },
          }),
        ),
      );
      Toast.show({ type: 'success', text1: `Arrived at ${nextStop.stop.name}`, text2: 'Parents notified' });
    } catch (e: any) {
      Toast.show({ type: 'error', text1: 'Failed', text2: e?.message });
    }
  };

  return (
    <View style={styles.flex}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFill}
        customMapStyle={lightMapStyle as any}
        showsUserLocation
        showsMyLocationButton={false}
        initialRegion={
          activeBus?.currentLat
            ? {
                latitude: activeBus.currentLat,
                longitude: activeBus.currentLng,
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
            studentCount={s.students?.length}
            highlighted={s.id === nextStop?.stop.id}
          />
        ))}
        {activeBus ? (
          <BusMarker
            latitude={activeBus.currentLat}
            longitude={activeBus.currentLng}
            heading={activeBus.heading}
          />
        ) : null}
      </MapView>

      {/* Next stop banner */}
      {nextStop ? (
        <View style={styles.nextBanner}>
          <View style={styles.nextIcon}>
            <Icon name="map-marker-radius" size={22} color="#fff" />
          </View>
          <View style={styles.flex}>
            <Text style={styles.nextLabel}>NEXT STOP</Text>
            <Text style={styles.nextName} numberOfLines={1}>
              {nextStop.stop.name}
            </Text>
          </View>
          <View style={styles.nextEta}>
            <Text style={styles.nextEtaText}>{formatETA(nextStop.etaMinutes)}</Text>
            <Text style={styles.nextDist}>{kmToReadable(nextStop.distanceKm)}</Text>
          </View>
        </View>
      ) : null}

      <BottomSheet ref={sheetRef} index={0} snapPoints={snapPoints}>
        <BottomSheetScrollView contentContainerStyle={styles.sheet}>
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>{nextStop?.stop.name ?? 'Route'}</Text>
            <Text style={styles.sheetSub}>
              {stopStudents.length} student{stopStudents.length === 1 ? '' : 's'} at this stop
            </Text>
          </View>

          <View style={styles.actionRow}>
            <Pressable style={[styles.action, styles.actionPrimary]} onPress={markAllPresent}>
              <Icon name="check-all" size={20} color="#fff" />
              <Text style={styles.actionTextLight}>Mark all present</Text>
            </Pressable>
            <Pressable style={styles.action} onPress={() => setScannerOpen(true)}>
              <Icon name="qrcode-scan" size={20} color={colors.primary} />
              <Text style={styles.actionText}>Scan QR</Text>
            </Pressable>
          </View>

          {stopStudents.map(s => {
            const present = records[s.id]?.[statusField] === 'present';
            const absent = records[s.id]?.[statusField] === 'absent';
            return (
              <View key={s.id} style={styles.studentRow}>
                <Avatar uri={s.photo} name={s.name} size={42} />
                <View style={styles.studentInfo}>
                  <Text style={styles.studentName}>{s.name}</Text>
                  <Text style={styles.studentMeta}>
                    Grade {s.grade}
                    {s.section ? `-${s.section}` : ''}
                  </Text>
                </View>
                <View style={styles.toggleGroup}>
                  <Pressable
                    onPress={() => toggleStudent(s, true)}
                    style={[styles.toggle, present && styles.togglePresent]}>
                    <Icon name="check" size={18} color={present ? '#fff' : colors.success} />
                  </Pressable>
                  <Pressable
                    onPress={() => toggleStudent(s, false)}
                    style={[styles.toggle, absent && styles.toggleAbsent]}>
                    <Icon name="close" size={18} color={absent ? '#fff' : colors.danger} />
                  </Pressable>
                </View>
              </View>
            );
          })}

          {stopStudents.length === 0 ? (
            <Text style={styles.noStudents}>No students assigned to this stop.</Text>
          ) : null}

          <Pressable style={styles.arrivedBtn} onPress={arrivedAtStop}>
            <Icon name="bus-stop" size={20} color="#fff" />
            <Text style={styles.arrivedText}>Arrived at stop — notify parents</Text>
          </Pressable>
        </BottomSheetScrollView>
      </BottomSheet>

      <SOSButton onPress={() => navigation.navigate('SOS')} />

      <QRScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={onQrScan}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  nextBanner: {
    position: 'absolute',
    top: 56,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  nextIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.accentDark,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  nextLabel: { fontSize: 10, fontWeight: '800', color: colors.textTertiary, letterSpacing: 1 },
  nextName: { fontSize: 16, fontWeight: '800', color: colors.text },
  nextEta: { alignItems: 'flex-end' },
  nextEtaText: { fontSize: 14, fontWeight: '800', color: colors.primary },
  nextDist: { fontSize: 12, color: colors.textSecondary },
  sheet: { paddingHorizontal: 20, paddingBottom: 120 },
  sheetHead: { marginBottom: 14 },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  sheetSub: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  action: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#EAF2FE',
  },
  actionPrimary: { backgroundColor: colors.primary },
  actionText: { marginLeft: 8, color: colors.primary, fontWeight: '700' },
  actionTextLight: { marginLeft: 8, color: '#fff', fontWeight: '700' },
  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  studentInfo: { flex: 1, marginLeft: 12 },
  studentName: { fontSize: 15, fontWeight: '700', color: colors.text },
  studentMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  toggleGroup: { flexDirection: 'row', gap: 8 },
  toggle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  togglePresent: { backgroundColor: colors.success, borderColor: colors.success },
  toggleAbsent: { backgroundColor: colors.danger, borderColor: colors.danger },
  noStudents: { textAlign: 'center', color: colors.textTertiary, marginVertical: 20 },
  arrivedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.success,
    borderRadius: 14,
    paddingVertical: 15,
    marginTop: 18,
  },
  arrivedText: { color: '#fff', fontWeight: '800', marginLeft: 8 },
});
