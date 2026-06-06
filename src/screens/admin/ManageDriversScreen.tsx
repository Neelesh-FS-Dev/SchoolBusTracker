import React, { useCallback, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { FAB } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';

import { colors } from '../../constants/colors';
import { useAuthStore } from '../../store/authStore';
import { busService } from '../../services/busService';
import { Avatar, Button, Card, EmptyState, Input, Screen } from '../../components/ui';
import type { Bus, User } from '../../types';

export const ManageDriversScreen: React.FC = () => {
  const navigation = useNavigation();
  const schoolId = useAuthStore(s => s.user?.schoolId) ?? '';

  const [drivers, setDrivers] = useState<User[]>([]);
  const [buses, setBuses] = useState<Bus[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [license, setLicense] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!schoolId) return;
    setLoading(true);
    const [d, b] = await Promise.all([
      busService.listUsersByRole(schoolId, 'driver'),
      busService.listBuses(schoolId),
    ]);
    setDrivers(d);
    setBuses(b);
    setLoading(false);
  }, [schoolId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const openAdd = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setLicense('');
    setModalOpen(true);
  };

  const openEdit = (d: User) => {
    setEditing(d);
    setName(d.name);
    setPhone(d.phone);
    setLicense(d.licenseNumber ?? '');
    setModalOpen(true);
  };

  const save = async () => {
    if (!name.trim() || !phone.trim()) {
      Toast.show({ type: 'error', text1: 'Name and phone are required' });
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await busService.updateUser(editing.uid, { name: name.trim(), phone: phone.trim(), licenseNumber: license.trim() });
      } else {
        await busService.createUser({
          name: name.trim(),
          phone: phone.trim(),
          licenseNumber: license.trim(),
          role: 'driver',
          schoolId,
        });
      }
      Toast.show({ type: 'success', text1: editing ? 'Driver updated' : 'Driver added' });
      setModalOpen(false);
      load();
    } catch (e: any) {
      Toast.show({ type: 'error', text1: 'Save failed', text2: e?.message });
    } finally {
      setSaving(false);
    }
  };

  const busFor = (driverId: string) => buses.find(b => b.driverId === driverId)?.busNumber;

  return (
    <Screen title="Drivers" subtitle={`${drivers.length} drivers`} onBack={() => navigation.goBack()}>
      <FlatList
        data={drivers}
        keyExtractor={d => d.uid}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <Card style={styles.card} onPress={() => openEdit(item)}>
            <Avatar uri={item.profileImage} name={item.name} size={50} />
            <View style={styles.info}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>{item.phone || 'No phone'}</Text>
              <View style={styles.row}>
                <Icon name="card-account-details" size={13} color={colors.textSecondary} />
                <Text style={styles.metaSmall}>{item.licenseNumber || 'No license'}</Text>
                <Icon name="bus" size={13} color={colors.textSecondary} style={styles.gap} />
                <Text style={styles.metaSmall}>{busFor(item.uid) ?? 'Unassigned'}</Text>
              </View>
            </View>
            <Icon name="pencil" size={18} color={colors.textTertiary} />
          </Card>
        )}
        ListEmptyComponent={
          loading ? null : (
            <EmptyState
              icon="account-tie"
              title="No drivers yet"
              message="Add drivers and assign them to buses & routes."
              actionLabel="Add driver"
              onAction={openAdd}
            />
          )
        }
      />

      <FAB icon="plus" style={styles.fab} color="#fff" onPress={openAdd} />

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalTitle}>{editing ? 'Edit driver' : 'Add driver'}</Text>
              <Input label="Full name" value={name} onChangeText={setName} leftIcon="account" />
              <Input label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" leftIcon="phone" />
              <Input label="License number" value={license} onChangeText={setLicense} leftIcon="card-account-details" autoCapitalize="characters" />
              <Button label={editing ? 'Update' : 'Add driver'} icon="content-save" loading={saving} onPress={save} style={styles.modalBtn} />
              <Button label="Cancel" variant="ghost" onPress={() => setModalOpen(false)} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
};

const styles = StyleSheet.create({
  list: { paddingVertical: 12, paddingBottom: 90 },
  card: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  info: { flex: 1, marginLeft: 12 },
  name: { fontSize: 15, fontWeight: '800', color: colors.text },
  meta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  metaSmall: { fontSize: 12, color: colors.textSecondary, marginLeft: 3, fontWeight: '600' },
  gap: { marginLeft: 12 },
  fab: { position: 'absolute', right: 16, bottom: 16, backgroundColor: colors.primary },
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '85%' },
  modalTitle: { fontSize: 20, fontWeight: '900', color: colors.text, marginBottom: 18 },
  modalBtn: { marginTop: 6, marginBottom: 6 },
});
