import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';

import { colors } from '../../constants/colors';
import { useAuthStore } from '../../store/authStore';
import { busService } from '../../services/busService';
import { sosService } from '../../services/sosService';
import { Button, Card, Input, Screen } from '../../components/ui';
import type { Bus, School, SOSAlert, SOSReason } from '../../types';

const REASONS: { reason: SOSReason; icon: string }[] = [
  { reason: 'Accident', icon: 'car-emergency' },
  { reason: 'Medical Emergency', icon: 'medical-bag' },
  { reason: 'Breakdown', icon: 'car-wrench' },
  { reason: 'Security Issue', icon: 'shield-alert' },
];

export const SOSScreen: React.FC = () => {
  const navigation = useNavigation();
  const user = useAuthStore(s => s.user);

  const [bus, setBus] = useState<Bus | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [activeSos, setActiveSos] = useState<SOSAlert | null>(null);
  const [reason, setReason] = useState<SOSReason>('Breakdown');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!user?.uid) return;
      const b = await busService.getBusByDriver(user.uid);
      if (!active) return;
      setBus(b);
      if (b?.schoolId) {
        const sc = await busService.getSchool(b.schoolId);
        if (active) setSchool(sc);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid) return;
    return sosService.subscribeToDriverActive(user.uid, setActiveSos);
  }, [user?.uid]);

  const sendSOS = async () => {
    if (!bus || !user) {
      Toast.show({ type: 'error', text1: 'No bus assigned' });
      return;
    }
    setSending(true);
    try {
      await sosService.trigger({
        driverId: user.uid,
        busId: bus.id,
        reason,
        message: message.trim() || reason,
      });
      // Immediately place the emergency call too.
      const phone = school?.emergencyPhone || school?.contactPhone;
      if (phone) {
        await sosService.callEmergency(phone);
      }
      Toast.show({ type: 'success', text1: 'SOS sent', text2: 'School admins alerted' });
    } catch (e: any) {
      Toast.show({ type: 'error', text1: 'SOS failed', text2: e?.message });
    } finally {
      setSending(false);
    }
  };

  const resolveSOS = async () => {
    if (!activeSos || !user) return;
    try {
      await sosService.resolve(activeSos.id, user.uid);
      Toast.show({ type: 'success', text1: 'SOS resolved' });
    } catch (e: any) {
      Toast.show({ type: 'error', text1: 'Failed', text2: e?.message });
    }
  };

  return (
    <Screen title="Emergency SOS" onBack={() => navigation.goBack()} headerColor={colors.dangerLight}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {activeSos ? (
          <Card style={styles.activeCard}>
            <Icon name="alert-octagon" size={40} color={colors.danger} />
            <Text style={styles.activeTitle}>SOS is active</Text>
            <Text style={styles.activeMsg}>
              {activeSos.reason}: {activeSos.message}
            </Text>
            <Text style={styles.activeHint}>Stays active until you or an admin resolve it.</Text>
            <Button label="Mark as resolved" variant="outline" icon="check" onPress={resolveSOS} style={styles.resolveBtn} />
          </Card>
        ) : (
          <>
            <View style={styles.banner}>
              <Icon name="alarm-light" size={28} color={colors.danger} />
              <Text style={styles.bannerText}>
                Use only in genuine emergencies. This alerts all school admins instantly and calls the
                school emergency line.
              </Text>
            </View>

            <Text style={styles.label}>What’s happening?</Text>
            <View style={styles.reasons}>
              {REASONS.map(r => {
                const selected = reason === r.reason;
                return (
                  <Pressable
                    key={r.reason}
                    onPress={() => setReason(r.reason)}
                    style={[styles.reasonCard, selected && styles.reasonSelected]}>
                    <Icon name={r.icon} size={26} color={selected ? '#fff' : colors.danger} />
                    <Text style={[styles.reasonText, selected && styles.reasonTextActive]}>
                      {r.reason}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Input
              label="Additional details (optional)"
              value={message}
              onChangeText={setMessage}
              multiline
              numberOfLines={3}
            />

            <Button
              label="SEND SOS NOW"
              icon="send"
              variant="danger"
              size="lg"
              loading={sending}
              onPress={sendSOS}
              style={styles.sendBtn}
            />
            <Text style={styles.footer}>
              Calling {school?.emergencyPhone || school?.contactPhone || 'school'} on send.
            </Text>
          </>
        )}
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  scroll: { paddingVertical: 16, paddingBottom: 40 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerLight,
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
  },
  bannerText: { flex: 1, marginLeft: 12, color: colors.danger, fontSize: 13, lineHeight: 18, fontWeight: '600' },
  label: { fontSize: 15, fontWeight: '800', color: colors.text, marginBottom: 12 },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  reasonCard: {
    width: '47%',
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 18,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  reasonSelected: { backgroundColor: colors.danger, borderColor: colors.danger },
  reasonText: { marginTop: 8, fontWeight: '700', color: colors.text, fontSize: 13 },
  reasonTextActive: { color: '#fff' },
  sendBtn: { marginTop: 6 },
  footer: { textAlign: 'center', color: colors.textSecondary, fontSize: 12, marginTop: 12 },
  activeCard: { alignItems: 'center', paddingVertical: 28 },
  activeTitle: { fontSize: 20, fontWeight: '900', color: colors.danger, marginTop: 12 },
  activeMsg: { fontSize: 15, color: colors.text, marginTop: 8, textAlign: 'center' },
  activeHint: { fontSize: 13, color: colors.textSecondary, marginTop: 8, textAlign: 'center' },
  resolveBtn: { marginTop: 20, alignSelf: 'stretch' },
});
