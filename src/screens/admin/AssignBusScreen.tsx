import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';

import { colors } from '../../constants/colors';
import { useAuthStore } from '../../store/authStore';
import { busService } from '../../services/busService';
import { routeService } from '../../services/routeService';
import { EmptyState, Screen } from '../../components/ui';
import type { Bus, Route } from '../../types';

const CELL = 90;
const ROW_LABEL = 110;

export const AssignBusScreen: React.FC = () => {
  const navigation = useNavigation();
  const schoolId = useAuthStore(s => s.user?.schoolId) ?? '';

  const [buses, setBuses] = useState<Bus[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!schoolId) return;
    setLoading(true);
    const [b, r] = await Promise.all([
      busService.listBuses(schoolId),
      routeService.listRoutes(schoolId),
    ]);
    setBuses(b);
    setRoutes(r);
    setLoading(false);
  }, [schoolId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  // Routes assigned to more than one bus = conflict.
  const conflicts = useMemo(() => {
    const counts: Record<string, number> = {};
    buses.forEach(b => {
      if (b.routeId) counts[b.routeId] = (counts[b.routeId] ?? 0) + 1;
    });
    return new Set(Object.keys(counts).filter(k => counts[k] > 1));
  }, [buses]);

  const assign = async (bus: Bus, route: Route) => {
    const already = buses.find(b => b.routeId === route.id && b.id !== bus.id);
    if (already) {
      Toast.show({
        type: 'info',
        text1: 'Reassigning route',
        text2: `${route.name} was on bus ${already.busNumber}. Now on ${bus.busNumber}.`,
      });
    }
    // optimistic
    setBuses(prev => prev.map(b => (b.id === bus.id ? { ...b, routeId: route.id, driverId: route.driverId } : b)));
    try {
      await busService.assign(bus.id, route.id, route.driverId);
    } catch (e: any) {
      Toast.show({ type: 'error', text1: 'Assign failed', text2: e?.message });
      load();
    }
  };

  if (!loading && (buses.length === 0 || routes.length === 0)) {
    return (
      <Screen title="Assign Buses" onBack={() => navigation.goBack()}>
        <EmptyState
          icon="bus-multiple"
          title="Need buses and routes"
          message="Add at least one bus and one route to build the assignment matrix."
        />
      </Screen>
    );
  }

  return (
    <Screen title="Assign Buses" subtitle="Tap a cell to assign a route to a bus" onBack={() => navigation.goBack()} bleed>
      <ScrollView horizontal showsHorizontalScrollIndicator>
        <View>
          {/* Header row: route names */}
          <View style={styles.row}>
            <View style={[styles.corner, { width: ROW_LABEL }]}>
              <Text style={styles.cornerText}>Bus \ Route</Text>
            </View>
            {routes.map(r => (
              <View key={r.id} style={[styles.headerCell, { width: CELL }]}>
                <Text style={[styles.headerText, conflicts.has(r.id) && styles.conflictText]} numberOfLines={2}>
                  {r.name}
                </Text>
                {conflicts.has(r.id) ? <Icon name="alert" size={12} color={colors.danger} /> : null}
              </View>
            ))}
          </View>

          <ScrollView showsVerticalScrollIndicator>
            {buses.map(bus => (
              <View key={bus.id} style={styles.row}>
                <View style={[styles.rowLabel, { width: ROW_LABEL }]}>
                  <Icon name="bus" size={16} color={colors.primary} />
                  <Text style={styles.rowLabelText} numberOfLines={1}>
                    {bus.busNumber}
                  </Text>
                </View>
                {routes.map(route => {
                  const assigned = bus.routeId === route.id;
                  const conflict = assigned && conflicts.has(route.id);
                  return (
                    <Pressable
                      key={route.id}
                      onPress={() => assign(bus, route)}
                      style={[
                        styles.cell,
                        { width: CELL },
                        assigned && styles.cellAssigned,
                        conflict && styles.cellConflict,
                      ]}>
                      {assigned ? (
                        <Icon name={conflict ? 'alert-circle' : 'check-circle'} size={22} color="#fff" />
                      ) : (
                        <View style={styles.emptyCell} />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </ScrollView>
        </View>
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  corner: { height: 56, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.primary, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  cornerText: { color: '#fff', fontWeight: '800', fontSize: 11, textAlign: 'center' },
  headerCell: { height: 56, justifyContent: 'center', alignItems: 'center', backgroundColor: '#EAF2FE', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, paddingHorizontal: 4 },
  headerText: { fontSize: 11, fontWeight: '700', color: colors.text, textAlign: 'center' },
  conflictText: { color: colors.danger },
  rowLabel: { height: CELL * 0.7, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, gap: 6 },
  rowLabelText: { fontSize: 13, fontWeight: '700', color: colors.text },
  cell: { height: CELL * 0.7, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  cellAssigned: { backgroundColor: colors.success },
  cellConflict: { backgroundColor: colors.danger },
  emptyCell: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colors.divider },
});
