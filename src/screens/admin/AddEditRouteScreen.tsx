import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MapView, {
  Marker,
  PROVIDER_GOOGLE,
  type MapPressEvent,
  type MarkerDragStartEndEvent,
} from 'react-native-maps';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';

import { colors } from '../../constants/colors';
import { DEFAULT_REGION } from '../../constants/config';
import { lightMapStyle } from '../../constants/mapStyles';
import { useAuthStore } from '../../store/authStore';
import { routeService } from '../../services/routeService';
import { busService } from '../../services/busService';
import { Button, Input, Screen } from '../../components/ui';
import { RoutePolyline } from '../../components/shared';
import type { AdminStackParamList, Bus, LatLng, Stop, User } from '../../types';

type Rt = RouteProp<AdminStackParamList, 'AddEditRoute'>;

interface LocalStop {
  key: string;
  id?: string;
  name: string;
  lat: number;
  lng: number;
  estimatedArrival: string;
  students: string[];
}

export const AddEditRouteScreen: React.FC = () => {
  const navigation = useNavigation();
  const { params } = useRoute<Rt>();
  const user = useAuthStore(s => s.user);
  const schoolId = user?.schoolId ?? '';
  const editing = !!params.routeId;

  const [name, setName] = useState('');
  const [stops, setStops] = useState<LocalStop[]>([]);
  const [polyline, setPolyline] = useState<LatLng[]>([]);
  const [buses, setBuses] = useState<Bus[]>([]);
  const [drivers, setDrivers] = useState<User[]>([]);
  const [busId, setBusId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [morningTime, setMorningTime] = useState('07:30');
  const [eveningTime, setEveningTime] = useState('15:30');
  const [saving, setSaving] = useState(false);
  let keyCounter = 0;

  useEffect(() => {
    if (!schoolId) return;
    busService.listBuses(schoolId).then(setBuses);
    busService.listUsersByRole(schoolId, 'driver').then(setDrivers);
  }, [schoolId]);

  useEffect(() => {
    if (!params.routeId) return;
    routeService.getRoute(params.routeId).then(r => {
      if (!r) return;
      setName(r.name);
      setBusId(r.busId);
      setDriverId(r.driverId);
      setMorningTime(r.morningStartTime || '07:30');
      setEveningTime(r.eveningStartTime || '15:30');
      setPolyline(r.polyline ?? []);
      setStops(
        (r.stops ?? []).map((s: Stop, i) => ({
          key: `existing-${i}`,
          id: s.id,
          name: s.name,
          lat: s.lat,
          lng: s.lng,
          estimatedArrival: s.estimatedArrival,
          students: s.students ?? [],
        })),
      );
    });
  }, [params.routeId]);

  const addStop = (e: MapPressEvent) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    setStops(prev => [
      ...prev,
      {
        key: `new-${Date.now()}-${keyCounter++}`,
        name: `Stop ${prev.length + 1}`,
        lat: latitude,
        lng: longitude,
        estimatedArrival: '',
        students: [],
      },
    ]);
  };

  const onMarkerDrag = (key: string, e: MarkerDragStartEndEvent) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    setStops(prev => prev.map(s => (s.key === key ? { ...s, lat: latitude, lng: longitude } : s)));
  };

  const updateStopName = (key: string, value: string) =>
    setStops(prev => prev.map(s => (s.key === key ? { ...s, name: value } : s)));

  const removeStop = (key: string) => setStops(prev => prev.filter(s => s.key !== key));

  const moveStop = (index: number, dir: -1 | 1) => {
    setStops(prev => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const previewRoute = async () => {
    if (stops.length < 2) {
      Toast.show({ type: 'info', text1: 'Add at least 2 stops' });
      return;
    }
    const { polyline: path } = await routeService.fetchDirections(
      stops.map(s => ({ latitude: s.lat, longitude: s.lng })),
    );
    setPolyline(path);
    Toast.show({ type: 'success', text1: 'Route preview updated' });
  };

  const save = async () => {
    if (!name.trim()) {
      Toast.show({ type: 'error', text1: 'Enter a route name' });
      return;
    }
    if (stops.length < 2) {
      Toast.show({ type: 'error', text1: 'Add at least 2 stops' });
      return;
    }
    setSaving(true);
    try {
      const { polyline: path, distanceKm } = await routeService.fetchDirections(
        stops.map(s => ({ latitude: s.lat, longitude: s.lng })),
      );
      const routeData = {
        name: name.trim(),
        schoolId,
        busId,
        driverId,
        polyline: path,
        totalDistance: distanceKm,
        estimatedDuration: Math.round(distanceKm * 3), // rough estimate
        morningStartTime: morningTime,
        eveningStartTime: eveningTime,
        isActive: true,
      };

      let routeId = params.routeId;
      if (editing && routeId) {
        await routeService.updateRoute(routeId, routeData);
      } else {
        routeId = await routeService.createRoute(routeData as any);
      }

      const stopDocs: Stop[] = stops.map((s, i) => ({
        id: s.id ?? '',
        name: s.name,
        lat: s.lat,
        lng: s.lng,
        order: i,
        estimatedArrival: s.estimatedArrival,
        students: s.students,
      }));
      await routeService.saveStops(routeId!, stopDocs);

      // Keep the bus pointed at this route + driver.
      if (busId) {
        await busService.assign(busId, routeId!, driverId);
      }

      Toast.show({ type: 'success', text1: editing ? 'Route updated' : 'Route created' });
      navigation.goBack();
    } catch (e: any) {
      Toast.show({ type: 'error', text1: 'Save failed', text2: e?.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      title={editing ? 'Edit Route' : 'Add Route'}
      subtitle="Tap the map to add stops"
      onBack={() => navigation.goBack()}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <Input label="Route name" value={name} onChangeText={setName} leftIcon="map-marker-path" />

        <View style={styles.mapWrap}>
          <MapView
            provider={PROVIDER_GOOGLE}
            style={styles.map}
            customMapStyle={lightMapStyle as any}
            initialRegion={
              stops[0]
                ? { latitude: stops[0].lat, longitude: stops[0].lng, latitudeDelta: 0.05, longitudeDelta: 0.05 }
                : DEFAULT_REGION
            }
            onPress={addStop}>
            {polyline.length ? <RoutePolyline coordinates={polyline} /> : null}
            {stops.map((s, i) => (
              <Marker
                key={s.key}
                coordinate={{ latitude: s.lat, longitude: s.lng }}
                draggable
                onDragEnd={e => onMarkerDrag(s.key, e)}
                title={s.name}
                description={`Stop ${i + 1}`}
              />
            ))}
          </MapView>
          <Button
            label="Preview route"
            icon="vector-polyline"
            variant="secondary"
            size="sm"
            fullWidth={false}
            onPress={previewRoute}
            style={styles.previewBtn}
          />
        </View>

        <Text style={styles.sectionTitle}>Stops ({stops.length})</Text>
        {stops.map((s, i) => (
          <View key={s.key} style={styles.stopRow}>
            <View style={styles.orderBadge}>
              <Text style={styles.orderText}>{i + 1}</Text>
            </View>
            <TextInput
              style={styles.stopInput}
              value={s.name}
              onChangeText={t => updateStopName(s.key, t)}
              placeholder="Stop name"
            />
            <Pressable onPress={() => moveStop(i, -1)} hitSlop={6}>
              <Icon name="chevron-up" size={22} color={colors.textSecondary} />
            </Pressable>
            <Pressable onPress={() => moveStop(i, 1)} hitSlop={6}>
              <Icon name="chevron-down" size={22} color={colors.textSecondary} />
            </Pressable>
            <Pressable onPress={() => removeStop(s.key)} hitSlop={6}>
              <Icon name="trash-can-outline" size={20} color={colors.danger} />
            </Pressable>
          </View>
        ))}

        <Text style={styles.sectionTitle}>Assign bus</Text>
        <ChipRow
          items={buses.map(b => ({ id: b.id, label: b.busNumber }))}
          selected={busId}
          onSelect={setBusId}
          empty="No buses — add one first"
        />

        <Text style={styles.sectionTitle}>Assign driver</Text>
        <ChipRow
          items={drivers.map(d => ({ id: d.uid, label: d.name }))}
          selected={driverId}
          onSelect={setDriverId}
          empty="No drivers found"
        />

        <Text style={styles.sectionTitle}>Schedule</Text>
        <View style={styles.timeRow}>
          <View style={styles.timeField}>
            <Input label="Morning start" value={morningTime} onChangeText={setMorningTime} leftIcon="weather-sunset-up" />
          </View>
          <View style={styles.timeField}>
            <Input label="Evening start" value={eveningTime} onChangeText={setEveningTime} leftIcon="weather-sunset-down" />
          </View>
        </View>

        <Button label={editing ? 'Update Route' : 'Create Route'} icon="content-save" loading={saving} onPress={save} style={styles.saveBtn} />
      </ScrollView>
    </Screen>
  );
};

const ChipRow: React.FC<{
  items: { id: string; label: string }[];
  selected: string;
  onSelect: (id: string) => void;
  empty: string;
}> = ({ items, selected, onSelect, empty }) => {
  if (items.length === 0) {
    return <Text style={styles.empty}>{empty}</Text>;
  }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
      {items.map(it => {
        const isSel = selected === it.id;
        return (
          <Pressable
            key={it.id}
            onPress={() => onSelect(it.id)}
            style={[styles.chip, isSel && styles.chipSelected]}>
            <Text style={[styles.chipText, isSel && styles.chipTextSelected]}>{it.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { paddingVertical: 12, paddingBottom: 40 },
  mapWrap: { marginBottom: 16 },
  map: { height: 240, borderRadius: 16, overflow: 'hidden' },
  previewBtn: { position: 'absolute', bottom: 12, right: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: colors.text, marginBottom: 10, marginTop: 8 },
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  orderBadge: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  orderText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  stopInput: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: colors.text,
  },
  chipRow: { marginBottom: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, marginRight: 8 },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.textSecondary, fontWeight: '700', fontSize: 13 },
  chipTextSelected: { color: '#fff' },
  empty: { color: colors.textTertiary, fontStyle: 'italic', marginBottom: 8 },
  timeRow: { flexDirection: 'row', gap: 12 },
  timeField: { flex: 1 },
  saveBtn: { marginTop: 12 },
});
