import React, { useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';
import { useAuthStore } from '../../store/authStore';
import { useNotifications } from '../../hooks/useNotifications';
import { useStudentAttendance } from '../../hooks/useAttendance';
import { useLiveTracking } from '../../hooks/useLiveTracking';
import { useStopETA } from '../../hooks/useETA';
import { studentService } from '../../services/studentService';
import { busService } from '../../services/busService';
import { routeService } from '../../services/routeService';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Screen,
  SkeletonCard,
} from '../../components/ui';
import { ETACard, NotificationItem } from '../../components/shared';
import type {
  AttendanceRecord,
  Bus,
  ParentStackParamList,
  Stop,
  Student,
} from '../../types';

type Nav = NativeStackNavigationProp<ParentStackParamList>;

const statusFromRecord = (r: AttendanceRecord | null) => {
  if (!r) {
    return { label: 'No update yet', tone: 'neutral' as const };
  }
  if (r.eveningDrop === 'present') {
    return { label: 'Dropped home', tone: 'success' as const };
  }
  if (r.morningPickup === 'present') {
    return { label: 'Picked up', tone: 'success' as const };
  }
  if (r.morningPickup === 'absent') {
    return { label: 'Absent', tone: 'danger' as const };
  }
  return { label: 'Pending pickup', tone: 'neutral' as const };
};

const ChildCard: React.FC<{ student: Student }> = ({ student }) => {
  const navigation = useNavigation<Nav>();
  const { record } = useStudentAttendance(student.id);
  const { bus } = useLiveTracking(student.busId);
  const [stop, setStop] = useState<Stop | null>(null);
  const [driverName, setDriverName] = useState<string>();
  const [busInfo, setBusInfo] = useState<Bus | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      if (student.routeId && student.stopId) {
        const s = await routeService.getStop(student.routeId, student.stopId);
        if (active) setStop(s);
      }
      if (student.busId) {
        const b = await busService.getBus(student.busId);
        if (active) {
          setBusInfo(b);
          if (b?.driverId) {
            const drivers = await busService.listUsersByRole(b.schoolId, 'driver');
            const d = drivers.find(x => x.uid === b.driverId);
            if (active) setDriverName(d?.name);
          }
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [student.routeId, student.stopId, student.busId]);

  const eta = useStopETA(bus, stop ?? undefined);
  const status = statusFromRecord(record);

  return (
    <Card style={styles.childCard}>
      <View style={styles.childHeader}>
        <Avatar uri={student.photo} name={student.name} size={56} />
        <View style={styles.childInfo}>
          <Text style={styles.childName}>{student.name}</Text>
          <Text style={styles.childMeta}>
            Grade {student.grade}
            {student.section ? `-${student.section}` : ''}
          </Text>
          <View style={styles.busRow}>
            <Icon name="bus" size={13} color={colors.textSecondary} />
            <Text style={styles.busText}>
              {busInfo?.busNumber ?? '—'}
              {driverName ? ` • ${driverName}` : ''}
            </Text>
          </View>
        </View>
        <Badge label={status.label} tone={status.tone} />
      </View>

      {eta != null && bus?.isActive ? (
        <View style={styles.etaWrap}>
          <ETACard etaMinutes={eta} stopName={stop?.name} compact />
        </View>
      ) : null}

      <View style={styles.actions}>
        <Button
          label="Track Bus"
          icon="map-marker-radius"
          size="sm"
          onPress={() =>
            navigation.navigate('LiveTracking', {
              studentId: student.id,
              busId: student.busId,
              routeId: student.routeId,
            })
          }
          style={styles.flexBtn}
        />
        <Button
          label="Attendance"
          icon="clipboard-text-clock"
          variant="outline"
          size="sm"
          onPress={() => navigation.navigate('AttendanceHistory', { studentId: student.id })}
          style={styles.flexBtn}
        />
      </View>
    </Card>
  );
};

export const ParentHomeScreen: React.FC = () => {
  const user = useAuthStore(s => s.user);
  const { items } = useNotifications(user?.uid);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) {
      return;
    }
    const unsub = studentService.subscribeByParent(user.uid, list => {
      setStudents(list);
      setLoading(false);
    });
    return unsub;
  }, [user?.uid]);

  const greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  })();

  return (
    <Screen
      title={greeting + (user?.name ? `, ${user.name.split(' ')[0]}` : '')}
      subtitle="Here’s your children’s ride status">
      <FlatList
        data={students}
        keyExtractor={s => s.id}
        renderItem={({ item }) => <ChildCard student={item} />}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => {}} />}
        ListEmptyComponent={
          loading ? (
            <View>
              <SkeletonCard />
              <SkeletonCard />
            </View>
          ) : (
            <EmptyState
              icon="account-child-outline"
              title="No children linked"
              message="Ask your school admin to link your child to your phone number."
            />
          )
        }
        ListFooterComponent={
          items.length ? (
            <View style={styles.feed}>
              <Text style={styles.feedTitle}>Recent updates</Text>
              <Card padded={false}>
                {items.slice(0, 4).map(n => (
                  <NotificationItem key={n.id} notification={n} />
                ))}
              </Card>
            </View>
          ) : null
        }
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  list: { paddingTop: 8, paddingBottom: 24 },
  childCard: { marginBottom: 14 },
  childHeader: { flexDirection: 'row', alignItems: 'center' },
  childInfo: { flex: 1, marginLeft: 12 },
  childName: { fontSize: 17, fontWeight: '800', color: colors.text },
  childMeta: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  busRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  busText: { fontSize: 12, color: colors.textSecondary, marginLeft: 4, fontWeight: '600' },
  etaWrap: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  actions: { flexDirection: 'row', marginTop: 14, gap: 10 },
  flexBtn: { flex: 1 },
  feed: { marginTop: 8 },
  feedTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 10 },
});
