import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Switch, Text, View } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FAB } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';
import { useAuthStore } from '../../store/authStore';
import { routeService } from '../../services/routeService';
import { studentService } from '../../services/studentService';
import { busService } from '../../services/busService';
import { Card, EmptyState, Screen, SkeletonCard } from '../../components/ui';
import type { AdminStackParamList, Route } from '../../types';

type Nav = NativeStackNavigationProp<AdminStackParamList>;

interface RouteRow extends Route {
  busNumber?: string;
  studentCount: number;
}

export const ManageRoutesScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const schoolId = useAuthStore(s => s.user?.schoolId);
  const [rows, setRows] = useState<RouteRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!schoolId) return;
    setLoading(true);
    const routes = await routeService.listRoutes(schoolId);
    const enriched = await Promise.all(
      routes.map(async r => {
        const [bus, students] = await Promise.all([
          r.busId ? busService.getBus(r.busId) : Promise.resolve(null),
          studentService.getByRoute(r.id),
        ]);
        return { ...r, busNumber: bus?.busNumber, studentCount: students.length };
      }),
    );
    setRows(enriched);
    setLoading(false);
  }, [schoolId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const toggleActive = async (route: RouteRow) => {
    const next = !(route.isActive ?? true);
    setRows(rs => rs.map(r => (r.id === route.id ? { ...r, isActive: next } : r)));
    await routeService.setActive(route.id, next);
  };

  return (
    <Screen title="Routes" subtitle={`${rows.length} routes`}>
      <FlatList
        data={rows}
        keyExtractor={r => r.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <Card
            style={styles.card}
            onPress={() => navigation.navigate('AddEditRoute', { routeId: item.id })}>
            <View style={styles.row}>
              <View style={styles.routeIcon}>
                <Icon name="map-marker-path" size={22} color={colors.primary} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>
                  Bus {item.busNumber ?? '—'} • {item.stops?.length ?? 0} stops • {item.studentCount} students
                </Text>
                <Text style={styles.times}>
                  {item.morningStartTime || '--:--'} / {item.eveningStartTime || '--:--'}
                </Text>
              </View>
              <Switch
                value={item.isActive ?? true}
                onValueChange={() => toggleActive(item)}
                trackColor={{ true: colors.primaryLight, false: colors.divider }}
                thumbColor={item.isActive ?? true ? colors.primary : '#fff'}
              />
            </View>
          </Card>
        )}
        ListEmptyComponent={
          loading ? (
            <View>
              <SkeletonCard />
              <SkeletonCard />
            </View>
          ) : (
            <EmptyState
              icon="map-marker-path"
              title="No routes yet"
              message="Create your first route with stops, a bus and a driver."
              actionLabel="Add route"
              onAction={() => navigation.navigate('AddEditRoute', {})}
            />
          )
        }
      />
      <FAB icon="plus" style={styles.fab} color="#fff" onPress={() => navigation.navigate('AddEditRoute', {})} />
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { paddingVertical: 12, paddingBottom: 90 },
  card: { marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center' },
  routeIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#EAF2FE', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  name: { fontSize: 16, fontWeight: '800', color: colors.text },
  meta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  times: { fontSize: 12, color: colors.primary, marginTop: 2, fontWeight: '600' },
  fab: { position: 'absolute', right: 16, bottom: 16, backgroundColor: colors.primary },
});
