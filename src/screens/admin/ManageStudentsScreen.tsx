import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { FAB, Searchbar } from 'react-native-paper';
import QRCode from 'react-native-qrcode-svg';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';

import { colors } from '../../constants/colors';
import { useAuthStore } from '../../store/authStore';
import { studentService, buildQrPayload } from '../../services/studentService';
import { routeService } from '../../services/routeService';
import { busService } from '../../services/busService';
import { Avatar, Button, Card, EmptyState, Input, Screen } from '../../components/ui';
import type { Route, Stop, Student } from '../../types';

export const ManageStudentsScreen: React.FC = () => {
  const navigation = useNavigation();
  const schoolId = useAuthStore(s => s.user?.schoolId) ?? '';

  const [students, setStudents] = useState<Student[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [query, setQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [qrStudent, setQrStudent] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);

  // form
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('');
  const [section, setSection] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [routeId, setRouteId] = useState('');
  const [stops, setStops] = useState<Stop[]>([]);
  const [stopId, setStopId] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [parentName, setParentName] = useState('');

  const load = useCallback(async () => {
    if (!schoolId) return;
    setLoading(true);
    const [s, r] = await Promise.all([
      studentService.listBySchool(schoolId),
      routeService.listRoutes(schoolId),
    ]);
    setStudents(s);
    setRoutes(r);
    setLoading(false);
  }, [schoolId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const grades = useMemo(
    () => Array.from(new Set(students.map(s => s.grade))).sort(),
    [students],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter(s => {
      const matchesQ = !q || s.name.toLowerCase().includes(q) || s.rollNumber?.toLowerCase().includes(q);
      const matchesGrade = !gradeFilter || s.grade === gradeFilter;
      return matchesQ && matchesGrade;
    });
  }, [students, query, gradeFilter]);

  const onSelectRoute = async (id: string) => {
    setRouteId(id);
    setStopId('');
    const r = await routeService.getRoute(id);
    setStops(r?.stops ?? []);
  };

  const resetForm = () => {
    setName(''); setGrade(''); setSection(''); setRollNumber('');
    setRouteId(''); setStops([]); setStopId(''); setParentPhone(''); setParentName('');
  };

  const save = async () => {
    if (!name.trim() || !grade.trim() || !parentPhone.trim()) {
      Toast.show({ type: 'error', text1: 'Name, grade and parent phone are required' });
      return;
    }
    setSaving(true);
    try {
      const parentId = await busService.findOrCreateParent(
        parentPhone.trim(),
        schoolId,
        parentName.trim() || `${name.trim()}'s parent`,
      );
      const route = routes.find(r => r.id === routeId);
      await studentService.create({
        name: name.trim(),
        grade: grade.trim(),
        section: section.trim(),
        schoolId,
        parentId,
        routeId,
        busId: route?.busId ?? '',
        stopId,
        rollNumber: rollNumber.trim(),
      });
      Toast.show({ type: 'success', text1: 'Student added' });
      setModalOpen(false);
      resetForm();
      load();
    } catch (e: any) {
      Toast.show({ type: 'error', text1: 'Save failed', text2: e?.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen title="Students" subtitle={`${students.length} students`} onBack={() => navigation.goBack()}>
      <Searchbar
        placeholder="Search by name or roll no."
        value={query}
        onChangeText={setQuery}
        style={styles.search}
        inputStyle={styles.searchInput}
      />

      {grades.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
          <FilterChip label="All" active={!gradeFilter} onPress={() => setGradeFilter(null)} />
          {grades.map(g => (
            <FilterChip key={g} label={`Grade ${g}`} active={gradeFilter === g} onPress={() => setGradeFilter(g)} />
          ))}
        </ScrollView>
      ) : null}

      <FlatList
        data={filtered}
        keyExtractor={s => s.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <Avatar uri={item.photo} name={item.name} size={48} />
            <View style={styles.info}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>
                Grade {item.grade}{item.section ? `-${item.section}` : ''} • Roll {item.rollNumber || '—'}
              </Text>
            </View>
            <Pressable style={styles.qrBtn} onPress={() => setQrStudent(item)}>
              <Icon name="qrcode" size={24} color={colors.primary} />
            </Pressable>
          </Card>
        )}
        ListEmptyComponent={
          loading ? null : (
            <EmptyState
              icon="account-group-outline"
              title="No students"
              message="Add students and assign them to a route & stop."
              actionLabel="Add student"
              onAction={() => setModalOpen(true)}
            />
          )
        }
      />

      <View style={styles.fabRow}>
        <FAB
          icon="file-import"
          style={styles.fabSecondary}
          color={colors.primary}
          small
          onPress={() =>
            Toast.show({ type: 'info', text1: 'CSV import', text2: 'Wire a document picker to import students.' })
          }
        />
        <FAB icon="plus" style={styles.fab} color="#fff" onPress={() => setModalOpen(true)} />
      </View>

      {/* Add student modal */}
      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalTitle}>Add student</Text>
              <Input label="Student name" value={name} onChangeText={setName} leftIcon="account" />
              <View style={styles.formRow}>
                <View style={styles.half}><Input label="Grade" value={grade} onChangeText={setGrade} /></View>
                <View style={styles.half}><Input label="Section" value={section} onChangeText={setSection} /></View>
              </View>
              <Input label="Roll number" value={rollNumber} onChangeText={setRollNumber} leftIcon="numeric" />

              <Text style={styles.label}>Route</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
                {routes.map(r => (
                  <Pressable key={r.id} onPress={() => onSelectRoute(r.id)} style={[styles.chip, routeId === r.id && styles.chipSel]}>
                    <Text style={[styles.chipText, routeId === r.id && styles.chipTextSel]}>{r.name}</Text>
                  </Pressable>
                ))}
                {routes.length === 0 ? <Text style={styles.empty}>No routes</Text> : null}
              </ScrollView>

              {stops.length > 0 ? (
                <>
                  <Text style={styles.label}>Stop</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
                    {stops.map(st => (
                      <Pressable key={st.id} onPress={() => setStopId(st.id)} style={[styles.chip, stopId === st.id && styles.chipSel]}>
                        <Text style={[styles.chipText, stopId === st.id && styles.chipTextSel]}>{st.name}</Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </>
              ) : null}

              <Input label="Parent phone" value={parentPhone} onChangeText={setParentPhone} keyboardType="phone-pad" leftIcon="phone" />
              <Input label="Parent name (optional)" value={parentName} onChangeText={setParentName} leftIcon="account-supervisor" />

              <Button label="Add student" icon="content-save" loading={saving} onPress={save} style={styles.modalBtn} />
              <Button label="Cancel" variant="ghost" onPress={() => setModalOpen(false)} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* QR modal */}
      <Modal visible={!!qrStudent} transparent animationType="fade" onRequestClose={() => setQrStudent(null)}>
        <Pressable style={styles.qrBackdrop} onPress={() => setQrStudent(null)}>
          <View style={styles.qrModal}>
            <Text style={styles.qrName}>{qrStudent?.name}</Text>
            <View style={styles.qrBox}>
              {qrStudent ? <QRCode value={buildQrPayload(qrStudent.id)} size={200} /> : null}
            </View>
            <Text style={styles.qrSub}>Print and give to the student</Text>
          </View>
        </Pressable>
      </Modal>
    </Screen>
  );
};

const FilterChip: React.FC<{ label: string; active: boolean; onPress: () => void }> = ({ label, active, onPress }) => (
  <Pressable onPress={onPress} style={[styles.chip, active && styles.chipSel]}>
    <Text style={[styles.chipText, active && styles.chipTextSel]}>{label}</Text>
  </Pressable>
);

const styles = StyleSheet.create({
  search: { marginVertical: 10, backgroundColor: colors.surface, borderRadius: 12, elevation: 0, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  searchInput: { fontSize: 14, minHeight: 0 },
  filterRow: { marginBottom: 4, flexGrow: 0 },
  list: { paddingVertical: 8, paddingBottom: 100 },
  card: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  info: { flex: 1, marginLeft: 12 },
  name: { fontSize: 15, fontWeight: '800', color: colors.text },
  meta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  qrBtn: { padding: 6 },
  fabRow: { position: 'absolute', right: 16, bottom: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  fab: { backgroundColor: colors.primary },
  fabSecondary: { backgroundColor: '#EAF2FE' },
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '88%' },
  modalTitle: { fontSize: 20, fontWeight: '900', color: colors.text, marginBottom: 18 },
  formRow: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  label: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 8, marginTop: 4 },
  chipRow: { marginBottom: 12, flexGrow: 0 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, marginRight: 8 },
  chipSel: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.textSecondary, fontWeight: '700', fontSize: 13 },
  chipTextSel: { color: '#fff' },
  empty: { color: colors.textTertiary, fontStyle: 'italic' },
  modalBtn: { marginTop: 8, marginBottom: 6 },
  qrBackdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', alignItems: 'center', padding: 24 },
  qrModal: { backgroundColor: '#fff', borderRadius: 24, padding: 28, alignItems: 'center', width: '100%' },
  qrName: { fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 18 },
  qrBox: { padding: 16, borderWidth: 1, borderColor: colors.border, borderRadius: 16 },
  qrSub: { fontSize: 13, color: colors.textSecondary, marginTop: 16 },
});
