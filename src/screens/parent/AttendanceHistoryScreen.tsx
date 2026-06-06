import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { PieChart } from 'react-native-gifted-charts';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';

import { colors } from '../../constants/colors';
import { attendanceService } from '../../services/attendanceService';
import { buildMonthGrid, dateKeyFor, monthLabel } from '../../utils/formatDate';
import { formatTimeIST } from '../../utils/formatTime';
import { Card, Screen } from '../../components/ui';
import type { AttendanceRecord, ParentStackParamList } from '../../types';

type Rt = RouteProp<ParentStackParamList, 'AttendanceHistory'>;

type DayState = 'full' | 'partial' | 'absent' | 'none';

const dayColor: Record<DayState, string> = {
  full: colors.success,
  partial: colors.warning,
  absent: colors.danger,
  none: colors.divider,
};

const classify = (r?: AttendanceRecord): DayState => {
  if (!r) {
    return 'none';
  }
  const m = r.morningPickup;
  const e = r.eveningDrop;
  if (m === 'present' && e === 'present') {
    return 'full';
  }
  if (m === 'absent' && e === 'absent') {
    return 'absent';
  }
  if (m === 'present' || e === 'present') {
    return 'partial';
  }
  if (m === 'absent' || e === 'absent') {
    return 'absent';
  }
  return 'none';
};

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export const AttendanceHistoryScreen: React.FC = () => {
  const navigation = useNavigation();
  const { params } = useRoute<Rt>();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month0, setMonth0] = useState(now.getMonth());
  const [records, setRecords] = useState<Record<string, AttendanceRecord>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    attendanceService
      .getStudentMonth(params.studentId, year, month0)
      .then(recs => {
        if (!active) return;
        const map: Record<string, AttendanceRecord> = {};
        recs.forEach(r => (map[r.date] = r));
        setRecords(map);
      })
      .catch(() => Toast.show({ type: 'error', text1: 'Could not load attendance' }))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [params.studentId, year, month0]);

  const grid = useMemo(() => buildMonthGrid(year, month0), [year, month0]);

  const summary = useMemo(() => {
    let full = 0;
    let partial = 0;
    let absent = 0;
    Object.values(records).forEach(r => {
      const s = classify(r);
      if (s === 'full') full++;
      else if (s === 'partial') partial++;
      else if (s === 'absent') absent++;
    });
    const present = full + partial;
    const total = present + absent;
    return { full, partial, absent, present, total };
  }, [records]);

  const changeMonth = (delta: number) => {
    setSelected(null);
    let m = month0 + delta;
    let y = year;
    if (m < 0) {
      m = 11;
      y--;
    } else if (m > 11) {
      m = 0;
      y++;
    }
    setMonth0(m);
    setYear(y);
  };

  const selectedRecord = selected ? records[selected] : undefined;

  const pieData = [
    { value: Math.max(summary.full, 0.001), color: colors.success },
    { value: summary.partial, color: colors.warning },
    { value: summary.absent, color: colors.danger },
  ];

  return (
    <Screen title="Attendance" subtitle="Monthly history" onBack={() => navigation.goBack()}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Summary + chart */}
        <Card style={styles.summaryCard}>
          <View style={styles.chartWrap}>
            <PieChart
              data={pieData}
              donut
              radius={52}
              innerRadius={34}
              centerLabelComponent={() => (
                <View style={styles.center}>
                  <Text style={styles.centerNum}>{summary.total}</Text>
                  <Text style={styles.centerLabel}>days</Text>
                </View>
              )}
            />
          </View>
          <View style={styles.legend}>
            <LegendRow color={colors.success} label="Present (both)" value={summary.full} />
            <LegendRow color={colors.warning} label="Partial" value={summary.partial} />
            <LegendRow color={colors.danger} label="Absent" value={summary.absent} />
          </View>
        </Card>

        {/* Calendar */}
        <Card style={styles.calendarCard}>
          <View style={styles.monthRow}>
            <Pressable onPress={() => changeMonth(-1)} hitSlop={10}>
              <Icon name="chevron-left" size={26} color={colors.primary} />
            </Pressable>
            <Text style={styles.monthLabel}>{monthLabel(year, month0)}</Text>
            <Pressable onPress={() => changeMonth(1)} hitSlop={10}>
              <Icon name="chevron-right" size={26} color={colors.primary} />
            </Pressable>
          </View>

          <View style={styles.weekRow}>
            {WEEKDAYS.map((w, i) => (
              <Text key={i} style={styles.weekday}>
                {w}
              </Text>
            ))}
          </View>

          {grid.map((week, wi) => (
            <View key={wi} style={styles.weekRow}>
              {week.map((day, di) => {
                if (day == null) {
                  return <View key={di} style={styles.dayCell} />;
                }
                const key = dateKeyFor(year, month0, day);
                const state = classify(records[key]);
                const isSelected = selected === key;
                return (
                  <Pressable
                    key={di}
                    style={[styles.dayCell, isSelected && styles.daySelected]}
                    onPress={() => setSelected(key)}>
                    <Text style={[styles.dayNum, isSelected && styles.dayNumSelected]}>{day}</Text>
                    <View style={[styles.dayDot, { backgroundColor: dayColor[state] }]} />
                  </Pressable>
                );
              })}
            </View>
          ))}
        </Card>

        {selected ? (
          <Card style={styles.detailCard}>
            <Text style={styles.detailDate}>{selected}</Text>
            <View style={styles.detailRow}>
              <Icon name="weather-sunset-up" size={18} color={colors.textSecondary} />
              <Text style={styles.detailLabel}>Morning pickup</Text>
              <Text style={styles.detailValue}>
                {selectedRecord?.morningPickup === 'present'
                  ? formatTimeIST(selectedRecord.morningPickupTime)
                  : selectedRecord?.morningPickup ?? 'No record'}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Icon name="weather-sunset-down" size={18} color={colors.textSecondary} />
              <Text style={styles.detailLabel}>Evening drop</Text>
              <Text style={styles.detailValue}>
                {selectedRecord?.eveningDrop === 'present'
                  ? formatTimeIST(selectedRecord.eveningDropTime)
                  : selectedRecord?.eveningDrop ?? 'No record'}
              </Text>
            </View>
          </Card>
        ) : null}

        <Pressable
          style={styles.exportBtn}
          onPress={() =>
            Toast.show({
              type: 'info',
              text1: 'Export',
              text2: 'Hook up react-native-share / pdf to export this report.',
            })
          }>
          <Icon name="file-pdf-box" size={20} color={colors.primary} />
          <Text style={styles.exportText}>Export as PDF</Text>
        </Pressable>

        {loading ? <Text style={styles.loading}>Loading…</Text> : null}
      </ScrollView>
    </Screen>
  );
};

const LegendRow: React.FC<{ color: string; label: string; value: number }> = ({ color, label, value }) => (
  <View style={styles.legendRow}>
    <View style={[styles.legendDot, { backgroundColor: color }]} />
    <Text style={styles.legendLabel}>{label}</Text>
    <Text style={styles.legendValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  scroll: { paddingVertical: 12, paddingBottom: 32 },
  summaryCard: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  chartWrap: { width: 120, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center' },
  centerNum: { fontSize: 20, fontWeight: '900', color: colors.text },
  centerLabel: { fontSize: 11, color: colors.textSecondary },
  legend: { flex: 1, marginLeft: 8 },
  legendRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
  legendDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  legendLabel: { flex: 1, fontSize: 13, color: colors.textSecondary },
  legendValue: { fontSize: 14, fontWeight: '800', color: colors.text },
  calendarCard: { marginBottom: 14 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  monthLabel: { fontSize: 16, fontWeight: '800', color: colors.text },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  weekday: { width: 40, textAlign: 'center', color: colors.textTertiary, fontSize: 12, fontWeight: '700' },
  dayCell: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  daySelected: { backgroundColor: '#EAF2FE' },
  dayNum: { fontSize: 14, color: colors.text, fontWeight: '600' },
  dayNumSelected: { color: colors.primary, fontWeight: '800' },
  dayDot: { width: 6, height: 6, borderRadius: 3, marginTop: 3 },
  detailCard: { marginBottom: 14 },
  detailDate: { fontSize: 15, fontWeight: '800', color: colors.text, marginBottom: 12 },
  detailRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  detailLabel: { flex: 1, marginLeft: 10, color: colors.textSecondary, fontSize: 14 },
  detailValue: { fontSize: 14, fontWeight: '700', color: colors.text },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    backgroundColor: '#EAF2FE',
    borderRadius: 12,
  },
  exportText: { marginLeft: 8, color: colors.primary, fontWeight: '700' },
  loading: { textAlign: 'center', color: colors.textTertiary, marginTop: 12 },
});
