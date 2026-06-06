import React, { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';
import { useAuthStore } from '../../store/authStore';
import { trackingService } from '../../services/trackingService';
import { sosService } from '../../services/sosService';
import { studentService } from '../../services/studentService';
import { attendanceService } from '../../services/attendanceService';
import { busService } from '../../services/busService';
import { timeAgo } from '../../utils/formatTime';
import { Card, Screen } from '../../components/ui';
import type { AdminStackParamList, AdminTabParamList, Bus, School, SOSAlert } from '../../types';

type Nav = NativeStackNavigationProp<AdminStackParamList & AdminTabParamList>;

const StatCard: React.FC<{ icon: string; value: string | number; label: string; color: string }> = ({
  icon,
  value,
  label,
  color,
}) => (
  <View style={styles.statCard}>
    <View style={[styles.statIcon, { backgroundColor: color + '1A' }]}>
      <Icon name={icon} size={22} color={color} />
    </View>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

export const AdminDashboardScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const user = useAuthStore(s => s.user);
  const schoolId = user?.schoolId;

  const [school, setSchool] = useState<School | null>(null);
  const [activeBuses, setActiveBuses] = useState<Bus[]>([]);
  const [sosAlerts, setSosAlerts] = useState<SOSAlert[]>([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [presentPct, setPresentPct] = useState(0);

  useEffect(() => {
    if (!schoolId) return;
    busService.getSchool(schoolId).then(setSchool);
    const unsubFleet = trackingService.subscribeToFleet(schoolId, setActiveBuses);
    const unsubSos = sosService.subscribeToActive(schoolId, setSosAlerts);
    (async () => {
      const students = await studentService.listBySchool(schoolId);
      setTotalStudents(students.length);
      const records = await attendanceService.getSchoolDay(schoolId);
      const present = records.filter(r => r.morningPickup === 'present').length;
      setPresentPct(students.length ? Math.round((present / students.length) * 100) : 0);
    })();
    return () => {
      unsubFleet();
      unsubSos();
    };
  }, [schoolId]);

  const quickNav: { label: string; icon: string; screen: keyof AdminStackParamList | keyof AdminTabParamList }[] = [
    { label: 'Routes', icon: 'routes', screen: 'ManageRoutes' },
    { label: 'Drivers', icon: 'account-tie', screen: 'ManageDrivers' },
    { label: 'Students', icon: 'account-group', screen: 'ManageStudents' },
    { label: 'Live Fleet', icon: 'map-search', screen: 'LiveFleet' },
    { label: 'Assign Bus', icon: 'bus-multiple', screen: 'AssignBus' },
    { label: 'Reports', icon: 'chart-box', screen: 'AdminReports' },
  ];

  return (
    <Screen title={school?.name ?? 'Dashboard'} subtitle="School operations overview">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Active SOS — prominent */}
        {sosAlerts.length > 0 ? (
          <Card style={styles.sosCard}>
            <View style={styles.sosHeader}>
              <Icon name="alert-octagon" size={24} color={colors.danger} />
              <Text style={styles.sosTitle}>
                {sosAlerts.length} active SOS alert{sosAlerts.length === 1 ? '' : 's'}
              </Text>
            </View>
            {sosAlerts.map(a => (
              <View key={a.id} style={styles.sosRow}>
                <View style={styles.flex}>
                  <Text style={styles.sosReason}>{a.reason ?? 'Emergency'}</Text>
                  <Text style={styles.sosMeta}>
                    {a.message} • {timeAgo(a.createdAt)}
                  </Text>
                </View>
                <Pressable
                  style={styles.sosCall}
                  onPress={() => Linking.openURL(`tel:${school?.contactPhone ?? ''}`)}>
                  <Icon name="phone" size={18} color="#fff" />
                </Pressable>
                <Pressable
                  style={styles.sosResolve}
                  onPress={() => user && sosService.resolve(a.id, user.uid)}>
                  <Text style={styles.sosResolveText}>Resolve</Text>
                </Pressable>
              </View>
            ))}
          </Card>
        ) : null}

        {/* Stats */}
        <View style={styles.statsGrid}>
          <StatCard icon="bus" value={activeBuses.length} label="Active buses" color={colors.primary} />
          <StatCard icon="account-group" value={totalStudents} label="Students" color={colors.info} />
          <StatCard icon="check-circle" value={`${presentPct}%`} label="Present today" color={colors.success} />
          <StatCard icon="alert" value={sosAlerts.length} label="SOS alerts" color={colors.danger} />
        </View>

        {/* Quick nav */}
        <Text style={styles.sectionTitle}>Manage</Text>
        <View style={styles.navGrid}>
          {quickNav.map(item => (
            <Pressable
              key={item.label}
              style={styles.navCard}
              onPress={() => navigation.navigate(item.screen as never)}>
              <View style={styles.navIcon}>
                <Icon name={item.icon} size={26} color={colors.primary} />
              </View>
              <Text style={styles.navLabel}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingVertical: 12, paddingBottom: 32 },
  sosCard: { backgroundColor: colors.dangerLight, borderColor: colors.danger, marginBottom: 16 },
  sosHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  sosTitle: { marginLeft: 8, fontSize: 16, fontWeight: '800', color: colors.danger },
  sosRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  sosReason: { fontSize: 14, fontWeight: '700', color: colors.text },
  sosMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  sosCall: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.success, justifyContent: 'center', alignItems: 'center', marginRight: 8 },
  sosResolve: { backgroundColor: colors.danger, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  sosResolveText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 },
  statCard: { width: '47%', flexGrow: 1, backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  statIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  statValue: { fontSize: 24, fontWeight: '900', color: colors.text },
  statLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 12 },
  navGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  navCard: { width: '30%', flexGrow: 1, backgroundColor: colors.surface, borderRadius: 16, paddingVertical: 20, alignItems: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  navIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#EAF2FE', justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  navLabel: { fontSize: 13, fontWeight: '700', color: colors.text },
});
