import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { useRoute, type RouteProp } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';

import { colors } from '../../constants/colors';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { Button, Input } from '../../components/ui';
import type { AuthStackParamList, UserRole } from '../../types';

type Rt = RouteProp<AuthStackParamList, 'RoleSelect'>;

const ROLES: { role: UserRole; label: string; icon: string; desc: string }[] = [
  { role: 'parent', label: 'Parent', icon: 'account-child-circle', desc: 'Track your child’s bus & attendance' },
  { role: 'driver', label: 'Driver', icon: 'steering', desc: 'Run routes & mark attendance' },
  { role: 'admin', label: 'School Admin', icon: 'shield-account', desc: 'Manage fleet, routes & students' },
];

export const RoleSelectScreen: React.FC = () => {
  const { params } = useRoute<Rt>();
  const hydrateUser = useAuthStore(s => s.hydrateUser);

  const [role, setRole] = useState<UserRole | null>(null);
  const [name, setName] = useState('');
  const [schoolId, setSchoolId] = useState('');
  const [loading, setLoading] = useState(false);

  const onContinue = async () => {
    if (!role || !name.trim() || !schoolId.trim()) {
      Toast.show({ type: 'error', text1: 'Fill all fields and pick a role' });
      return;
    }
    setLoading(true);
    try {
      await authService.upsertUser(params.uid, {
        name: name.trim(),
        role,
        schoolId: schoolId.trim(),
        phone: '',
      });
      await hydrateUser(params.uid); // -> RootNavigator routes to the role app
    } catch (e: any) {
      Toast.show({ type: 'error', text1: 'Could not save profile', text2: e?.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Text style={styles.title}>Set up your account</Text>
      <Text style={styles.subtitle}>Tell us who you are to personalize the app</Text>

      <View style={styles.roles}>
        {ROLES.map(r => {
          const selected = role === r.role;
          return (
            <Pressable
              key={r.role}
              onPress={() => setRole(r.role)}
              style={[styles.roleCard, selected && styles.roleSelected]}>
              <View style={[styles.roleIcon, selected && styles.roleIconSelected]}>
                <Icon name={r.icon} size={26} color={selected ? '#fff' : colors.primary} />
              </View>
              <View style={styles.roleText}>
                <Text style={styles.roleLabel}>{r.label}</Text>
                <Text style={styles.roleDesc}>{r.desc}</Text>
              </View>
              {selected ? <Icon name="check-circle" size={22} color={colors.primary} /> : null}
            </Pressable>
          );
        })}
      </View>

      <Input label="Full name" value={name} onChangeText={setName} leftIcon="account" />
      <Input
        label="School ID"
        value={schoolId}
        onChangeText={setSchoolId}
        leftIcon="school"
        autoCapitalize="none"
      />

      <Button label="Continue" icon="arrow-right" loading={loading} onPress={onContinue} style={styles.cta} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { padding: 24, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: '900', color: colors.text },
  subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 6, marginBottom: 20 },
  roles: { marginBottom: 12 },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  roleSelected: { borderColor: colors.primary, backgroundColor: '#F0F6FF' },
  roleIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EAF2FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  roleIconSelected: { backgroundColor: colors.primary },
  roleText: { flex: 1, marginLeft: 12 },
  roleLabel: { fontSize: 16, fontWeight: '700', color: colors.text },
  roleDesc: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  cta: { marginTop: 12 },
});
