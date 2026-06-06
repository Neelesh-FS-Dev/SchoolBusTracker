import React, { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';
import { useAuthStore } from '../../store/authStore';
import { busService } from '../../services/busService';
import { Avatar, Button, Card, Screen } from '../../components/ui';
import type { School } from '../../types';

const Row: React.FC<{ icon: string; label: string; value?: string; onPress?: () => void }> = ({
  icon,
  label,
  value,
  onPress,
}) => (
  <Pressable style={styles.row} onPress={onPress} disabled={!onPress}>
    <Icon name={icon} size={20} color={colors.primary} />
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={styles.rowValue} numberOfLines={1}>
      {value ?? '—'}
    </Text>
    {onPress ? <Icon name="chevron-right" size={20} color={colors.textTertiary} /> : null}
  </Pressable>
);

export const ParentProfileScreen: React.FC = () => {
  const user = useAuthStore(s => s.user);
  const signOut = useAuthStore(s => s.signOut);
  const [school, setSchool] = useState<School | null>(null);

  useEffect(() => {
    if (user?.schoolId) {
      busService.getSchool(user.schoolId).then(setSchool);
    }
  }, [user?.schoolId]);

  return (
    <Screen title="Profile">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Avatar uri={user?.profileImage} name={user?.name} size={84} borderColor={colors.primary} />
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.role}>Parent</Text>
        </View>

        <Card padded={false} style={styles.card}>
          <Row icon="phone" label="Phone" value={user?.phone} />
          <Divider />
          <Row icon="school" label="School" value={school?.name} />
          <Divider />
          <Row
            icon="card-account-details"
            label="School contact"
            value={school?.contactPhone}
            onPress={school?.contactPhone ? () => Linking.openURL(`tel:${school.contactPhone}`) : undefined}
          />
        </Card>

        <Card padded={false} style={styles.card}>
          <Row icon="bell-outline" label="Notifications" value="Enabled" />
          <Divider />
          <Row icon="help-circle-outline" label="Help & Support" onPress={() => {}} />
          <Divider />
          <Row icon="information-outline" label="App version" value="1.0.0" />
        </Card>

        <Button label="Sign out" variant="danger" icon="logout" onPress={signOut} style={styles.signOut} />
      </ScrollView>
    </Screen>
  );
};

const Divider = () => <View style={styles.divider} />;

const styles = StyleSheet.create({
  scroll: { paddingVertical: 16, paddingBottom: 32 },
  header: { alignItems: 'center', marginBottom: 24 },
  name: { fontSize: 20, fontWeight: '800', color: colors.text, marginTop: 12 },
  role: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  card: { marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 15 },
  rowLabel: { flex: 1, marginLeft: 12, fontSize: 14, color: colors.text },
  rowValue: { fontSize: 14, color: colors.textSecondary, fontWeight: '600', maxWidth: '45%' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 48 },
  signOut: { marginTop: 8 },
});
