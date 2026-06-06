import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';

import { colors } from '../../constants/colors';
import { useAuthStore } from '../../store/authStore';
import { busService } from '../../services/busService';
import { studentService } from '../../services/studentService';
import { attendanceService } from '../../services/attendanceService';
import { routeService } from '../../services/routeService';
import { Avatar, Button, EmptyState, Screen } from '../../components/ui';
import { QRScannerModal } from '../../components/shared';
import type { AttendanceStatus, Bus, DriverStackParamList, Student } from '../../types';

type Rt = RouteProp<DriverStackParamList, 'AttendanceMark'>;

export const AttendanceMarkScreen: React.FC = () => {
  const navigation = useNavigation();
  const { params } = useRoute<Rt>();
  const user = useAuthStore(s => s.user);

  const [bus, setBus] = useState<Bus | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({});
  const [stopName, setStopName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!user?.uid) return;
      const b = await busService.getBusByDriver(user.uid);
      if (!active) return;
      setBus(b);
      const list = await studentService.getByStop(params.stopId);
      if (active) {
        setStudents(list);
        setLoading(false);
      }
      if (b?.routeId) {
        const stop = await routeService.getStop(b.routeId, params.stopId);
        if (active && stop) setStopName(stop.name);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.uid, params.stopId]);

  const setMark = (studentId: string, status: AttendanceStatus) =>
    setMarks(prev => ({ ...prev, [studentId]: status }));

  const onQrScan = (value: string) => {
    try {
      const parsed = JSON.parse(value);
      if (parsed.studentId) {
        setMark(parsed.studentId, 'present');
        const s = students.find(x => x.id === parsed.studentId);
        Toast.show({ type: 'success', text1: `${s?.name ?? 'Student'} present` });
      }
    } catch {
      Toast.show({ type: 'error', text1: 'Invalid QR' });
    }
  };

  const confirmAndNotify = async () => {
    if (!bus || !user) return;
    setSaving(true);
    try {
      const common = {
        busId: bus.id,
        routeId: bus.routeId,
        driverId: user.uid,
        schoolId: bus.schoolId,
        markedBy: user.uid,
        tripType: params.tripType,
      };
      // Anything untouched defaults to present (driver confirms the stop).
      await Promise.all(
        students.map(s =>
          attendanceService.mark({
            ...common,
            studentId: s.id,
            status: marks[s.id] ?? 'present',
          }),
        ),
      );
      Toast.show({
        type: 'success',
        text1: 'Attendance saved',
        text2: 'Parents are being notified',
      });
      navigation.goBack();
    } catch (e: any) {
      Toast.show({ type: 'error', text1: 'Save failed', text2: e?.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      title="Mark Attendance"
      subtitle={`${stopName || 'Stop'} • ${params.tripType === 'morning' ? 'Morning' : 'Evening'}`}
      onBack={() => navigation.goBack()}
      right={
        <Pressable onPress={() => setScannerOpen(true)} hitSlop={8} style={styles.scanBtn}>
          <Icon name="qrcode-scan" size={22} color={colors.primary} />
        </Pressable>
      }>
      <FlatList
        data={students}
        keyExtractor={s => s.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const status = marks[item.id];
          return (
            <View style={styles.row}>
              <Avatar uri={item.photo} name={item.name} size={46} />
              <View style={styles.info}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>
                  Grade {item.grade}
                  {item.section ? `-${item.section}` : ''}
                </Text>
              </View>
              <View style={styles.toggles}>
                <Pressable
                  onPress={() => setMark(item.id, 'present')}
                  style={[styles.tog, status === 'present' && styles.togPresent]}>
                  <Text style={[styles.togText, status === 'present' && styles.togTextActive]}>
                    Present
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setMark(item.id, 'absent')}
                  style={[styles.tog, status === 'absent' && styles.togAbsent]}>
                  <Text style={[styles.togText, status === 'absent' && styles.togTextActive]}>
                    Absent
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          loading ? null : (
            <EmptyState icon="account-group-outline" title="No students at this stop" />
          )
        }
      />

      {students.length > 0 ? (
        <Button
          label="Confirm & Notify Parents"
          icon="send-check"
          loading={saving}
          onPress={confirmAndNotify}
          style={styles.confirm}
        />
      ) : null}

      <QRScannerModal visible={scannerOpen} onClose={() => setScannerOpen(false)} onScan={onQrScan} />
    </Screen>
  );
};

const styles = StyleSheet.create({
  scanBtn: { padding: 4 },
  list: { paddingVertical: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  info: { flex: 1, marginLeft: 12 },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  meta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  toggles: { flexDirection: 'row', gap: 6 },
  tog: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  togPresent: { backgroundColor: colors.success, borderColor: colors.success },
  togAbsent: { backgroundColor: colors.danger, borderColor: colors.danger },
  togText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary },
  togTextActive: { color: '#fff' },
  confirm: { marginVertical: 12 },
});
