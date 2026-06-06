import React, { useEffect, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';
import { useAuthStore } from '../../store/authStore';
import { studentService, buildQrPayload } from '../../services/studentService';
import { busService } from '../../services/busService';
import { routeService } from '../../services/routeService';
import {
  Avatar,
  Card,
  EmptyState,
  Screen,
  SkeletonCard,
} from '../../components/ui';
import type { Student } from '../../types';

export const ChildrenScreen: React.FC = () => {
  const user = useAuthStore(s => s.user);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [busNumbers, setBusNumbers] = useState<Record<string, string>>({});
  const [stopNames, setStopNames] = useState<Record<string, string>>({});
  const [qrStudent, setQrStudent] = useState<Student | null>(null);

  useEffect(() => {
    if (!user?.uid) {
      return;
    }
    const unsub = studentService.subscribeByParent(user.uid, async list => {
      setStudents(list);
      setLoading(false);
      // Resolve bus numbers + stop names for display.
      const buses: Record<string, string> = {};
      const stops: Record<string, string> = {};
      await Promise.all(
        list.map(async s => {
          if (s.busId) {
            const b = await busService.getBus(s.busId);
            if (b) buses[s.id] = b.busNumber;
          }
          if (s.routeId && s.stopId) {
            const st = await routeService.getStop(s.routeId, s.stopId);
            if (st) stops[s.id] = st.name;
          }
        }),
      );
      setBusNumbers(buses);
      setStopNames(stops);
    });
    return unsub;
  }, [user?.uid]);

  return (
    <Screen title="My Children" subtitle="Linked students & QR passes">
      <FlatList
        data={students}
        keyExtractor={s => s.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <Avatar uri={item.photo} name={item.name} size={56} />
            <View style={styles.info}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>
                Grade {item.grade}
                {item.section ? `-${item.section}` : ''} • Roll {item.rollNumber || '—'}
              </Text>
              <View style={styles.row}>
                <Icon name="bus" size={13} color={colors.textSecondary} />
                <Text style={styles.metaSmall}>{busNumbers[item.id] ?? '—'}</Text>
                <Icon name="map-marker" size={13} color={colors.textSecondary} style={styles.gap} />
                <Text style={styles.metaSmall}>{stopNames[item.id] ?? '—'}</Text>
              </View>
            </View>
            <Pressable style={styles.qrBtn} onPress={() => setQrStudent(item)}>
              <Icon name="qrcode" size={26} color={colors.primary} />
              <Text style={styles.qrLabel}>QR</Text>
            </Pressable>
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
              icon="account-child-outline"
              title="No children linked"
              message="Your school admin links children to your account."
            />
          )
        }
      />

      <Modal visible={!!qrStudent} transparent animationType="fade" onRequestClose={() => setQrStudent(null)}>
        <Pressable style={styles.backdrop} onPress={() => setQrStudent(null)}>
          <Pressable style={styles.qrModal} onPress={() => {}}>
            <Avatar uri={qrStudent?.photo} name={qrStudent?.name} size={64} />
            <Text style={styles.qrName}>{qrStudent?.name}</Text>
            <Text style={styles.qrSub}>Show this to the driver to scan</Text>
            <View style={styles.qrBox}>
              {qrStudent ? (
                <QRCode value={buildQrPayload(qrStudent.id)} size={200} color={colors.text} />
              ) : null}
            </View>
            <Pressable style={styles.closeBtn} onPress={() => setQrStudent(null)}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
};

const styles = StyleSheet.create({
  list: { paddingTop: 8, paddingBottom: 24 },
  card: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  info: { flex: 1, marginLeft: 12 },
  name: { fontSize: 16, fontWeight: '800', color: colors.text },
  meta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  metaSmall: { fontSize: 12, color: colors.textSecondary, marginLeft: 3, fontWeight: '600' },
  gap: { marginLeft: 12 },
  qrBtn: { alignItems: 'center', paddingLeft: 8 },
  qrLabel: { fontSize: 11, color: colors.primary, fontWeight: '700', marginTop: 2 },
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', alignItems: 'center', padding: 24 },
  qrModal: { backgroundColor: '#fff', borderRadius: 24, padding: 24, alignItems: 'center', width: '100%' },
  qrName: { fontSize: 18, fontWeight: '800', color: colors.text, marginTop: 10 },
  qrSub: { fontSize: 13, color: colors.textSecondary, marginTop: 4, marginBottom: 18 },
  qrBox: { padding: 16, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  closeBtn: { marginTop: 20, paddingHorizontal: 32, paddingVertical: 10 },
  closeText: { color: colors.primary, fontWeight: '700', fontSize: 15 },
});
