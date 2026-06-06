import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { BarChart } from 'react-native-gifted-charts';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';

import { colors } from '../../constants/colors';
import { useAuthStore } from '../../store/authStore';
import { routeService } from '../../services/routeService';
import { attendanceService } from '../../services/attendanceService';
import { sosService } from '../../services/sosService';
import { dateKey } from '../../utils/formatDate';
import { formatDateShort, formatDateLong } from '../../utils/formatDate';
import { Badge, Card, Screen } from '../../components/ui';
import type { AttendanceRecord, Route, SOSAlert } from '../../types';

type Tab = 'attendance' | 'delays' | 'sos';

const lastNDays = (n: number) => {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - (n - 1));
  return { start: dateKey(start), end: dateKey(end) };
};

export const AdminReportsScreen: React.FC = () => {
  const navigation = useNavigation();
  const schoolId = useAuthStore(s => s.user?.schoolId) ?? '';

  const [tab, setTab] = useState<Tab>('attendance');
  const [routes, setRoutes] = useState<Route[]>([]);
  const [routeId, setRouteId] = useState('');
  const [days, setDays] = useState(7);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [sosLog, setSosLog] = useState<SOSAlert[]>([]);

  useEffect(() => {
    if (!schoolId) return;
    routeService.listRoutes(schoolId).then(r => {
      setRoutes(r);
      if (r[0]) setRouteId(r[0].id);
    });
    sosService.getHistory(schoolId).then(setSosLog);
  }, [schoolId]);

  const loadAttendance = useCallback(async () => {
    if (!routeId) return;
    const { start, end } = lastNDays(days);
    const recs = await attendanceService.getRouteRange(routeId, start, end);
    setRecords(recs);
  }, [routeId, days]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  // Group present counts by date for the chart.
  const chartData = useMemo(() => {
    const byDate: Record<string, { present: number; absent: number }> = {};
    records.forEach(r => {
      byDate[r.date] = byDate[r.date] ?? { present: 0, absent: 0 };
      if (r.morningPickup === 'present') byDate[r.date].present++;
      if (r.morningPickup === 'absent') byDate[r.date].absent++;
    });
    return Object.keys(byDate)
      .sort()
      .map(d => ({
        value: byDate[d].present,
        label: formatDateShort(d).split(' ')[0],
        frontColor: colors.primary,
      }));
  }, [records]);

  const totals = useMemo(() => {
    const present = records.filter(r => r.morningPickup === 'present').length;
    const absent = records.filter(r => r.morningPickup === 'absent').length;
    return { present, absent, total: present + absent };
  }, [records]);

  const exportCsv = () => {
    // Build CSV in-memory; wire react-native-share/fs to actually write it.
    const header = 'date,studentId,morningPickup,eveningDrop\n';
    const body = records
      .map(r => `${r.date},${r.studentId},${r.morningPickup},${r.eveningDrop}`)
      .join('\n');
    const csv = header + body;
    Toast.show({
      type: 'info',
      text1: 'CSV ready',
      text2: `${records.length} rows — connect a share/file module to save.`,
    });
    console.log(csv);
  };

  return (
    <Screen title="Reports" subtitle="Attendance, delays & SOS">
      <View style={styles.tabs}>
        {(['attendance', 'delays', 'sos'] as Tab[]).map(t => (
          <Pressable key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabActive]}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'attendance' ? 'Attendance' : t === 'delays' ? 'Delays' : 'SOS Log'}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {tab === 'attendance' ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
              {routes.map(r => (
                <Pressable key={r.id} onPress={() => setRouteId(r.id)} style={[styles.chip, routeId === r.id && styles.chipSel]}>
                  <Text style={[styles.chipText, routeId === r.id && styles.chipTextSel]}>{r.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={styles.rangeRow}>
              {[7, 14, 30].map(n => (
                <Pressable key={n} onPress={() => setDays(n)} style={[styles.rangeBtn, days === n && styles.rangeActive]}>
                  <Text style={[styles.rangeText, days === n && styles.rangeTextActive]}>{n}d</Text>
                </Pressable>
              ))}
              <View style={styles.flex} />
              <Pressable style={styles.exportBtn} onPress={exportCsv}>
                <Icon name="file-delimited" size={16} color={colors.primary} />
                <Text style={styles.exportText}>CSV</Text>
              </Pressable>
            </View>

            <Card style={styles.chartCard}>
              <View style={styles.summaryRow}>
                <Summary label="Present" value={totals.present} color={colors.success} />
                <Summary label="Absent" value={totals.absent} color={colors.danger} />
                <Summary label="Records" value={totals.total} color={colors.primary} />
              </View>
              {chartData.length ? (
                <BarChart
                  data={chartData}
                  barWidth={18}
                  spacing={18}
                  roundedTop
                  hideRules
                  yAxisThickness={0}
                  xAxisThickness={0}
                  noOfSections={4}
                  height={160}
                />
              ) : (
                <Text style={styles.empty}>No attendance data for this range.</Text>
              )}
            </Card>
          </>
        ) : null}

        {tab === 'delays' ? (
          <Card>
            <Text style={styles.delayTitle}>Average delays per route</Text>
            <Text style={styles.delayHint}>
              Delay analytics compare actual stop arrival times (recorded during trips) against the
              scheduled times. Connect the onBusDelayed Cloud Function output here to populate this view.
            </Text>
            {routes.map(r => (
              <View key={r.id} style={styles.delayRow}>
                <Icon name="map-marker-path" size={18} color={colors.primary} />
                <Text style={styles.delayRoute}>{r.name}</Text>
                <Badge label="On schedule" tone="success" />
              </View>
            ))}
          </Card>
        ) : null}

        {tab === 'sos' ? (
          <Card padded={false}>
            {sosLog.length === 0 ? (
              <Text style={[styles.empty, styles.pad]}>No SOS events recorded.</Text>
            ) : (
              sosLog.map(s => (
                <View key={s.id} style={styles.sosRow}>
                  <View style={[styles.sosIcon, { backgroundColor: s.status === 'active' ? colors.dangerLight : colors.successLight }]}>
                    <Icon name="alert-octagon" size={18} color={s.status === 'active' ? colors.danger : colors.success} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.sosReason}>{s.reason ?? 'Emergency'}</Text>
                    <Text style={styles.sosMeta}>{s.message} • {formatDateLong(s.createdAt)}</Text>
                  </View>
                  <Badge label={s.status} tone={s.status === 'active' ? 'danger' : 'success'} />
                </View>
              ))
            )}
          </Card>
        ) : null}
      </ScrollView>
    </Screen>
  );
};

const Summary: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
  <View style={styles.summary}>
    <Text style={[styles.summaryValue, { color }]}>{value}</Text>
    <Text style={styles.summaryLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  flex: { flex: 1 },
  tabs: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 12, padding: 4, marginVertical: 10 },
  tab: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  tabActive: { backgroundColor: colors.primary },
  tabText: { fontWeight: '700', color: colors.textSecondary, fontSize: 13 },
  tabTextActive: { color: '#fff' },
  scroll: { paddingBottom: 32 },
  chipRow: { marginBottom: 10, flexGrow: 0 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, marginRight: 8 },
  chipSel: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.textSecondary, fontWeight: '700', fontSize: 13 },
  chipTextSel: { color: '#fff' },
  rangeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  rangeBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border },
  rangeActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  rangeText: { fontWeight: '700', color: colors.textSecondary, fontSize: 13 },
  rangeTextActive: { color: '#3A2E00' },
  exportBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EAF2FE', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  exportText: { marginLeft: 6, color: colors.primary, fontWeight: '700', fontSize: 13 },
  chartCard: { marginBottom: 16 },
  summaryRow: { flexDirection: 'row', marginBottom: 16 },
  summary: { flex: 1, alignItems: 'center' },
  summaryValue: { fontSize: 22, fontWeight: '900' },
  summaryLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  empty: { color: colors.textTertiary, textAlign: 'center', marginVertical: 16 },
  pad: { padding: 20 },
  delayTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 8 },
  delayHint: { fontSize: 13, color: colors.textSecondary, lineHeight: 19, marginBottom: 16 },
  delayRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, gap: 10 },
  delayRoute: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
  sosRow: { flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  sosIcon: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  sosReason: { fontSize: 14, fontWeight: '700', color: colors.text },
  sosMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
});
