import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Toast from 'react-native-toast-message';

import { colors } from '../../constants/colors';
import { config } from '../../constants/config';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { Button } from '../../components/ui';
import type { AuthStackParamList } from '../../types';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'OTPVerify'>;
type Rt = RouteProp<AuthStackParamList, 'OTPVerify'>;

export const OTPVerifyScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Rt>();
  const hydrateUser = useAuthStore(s => s.hydrateUser);

  const [digits, setDigits] = useState<string[]>(Array(config.otpLength).fill(''));
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState<number>(config.otpResendCooldown);
  const inputs = useRef<Array<TextInput | null>>([]);

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }
    const t = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const verify = async (code: string) => {
    setLoading(true);
    try {
      const uid = await authService.confirmOtp(code);
      const user = await hydrateUser(uid);
      if (!user) {
        // First-time login — collect role/profile.
        navigation.replace('RoleSelect', { uid });
      }
      // Else RootNavigator switches to the role app automatically.
    } catch (e: any) {
      Toast.show({ type: 'error', text1: 'Invalid code', text2: e?.message });
      setDigits(Array(config.otpLength).fill(''));
      inputs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const onChange = (text: string, index: number) => {
    const value = text.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = value;
    setDigits(next);
    if (value && index < config.otpLength - 1) {
      inputs.current[index + 1]?.focus();
    }
    const joined = next.join('');
    if (joined.length === config.otpLength && !next.includes('')) {
      verify(joined); // auto-submit on last digit
    }
  };

  const onKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const onResend = async () => {
    try {
      await authService.resendOtp(params.phone);
      setCooldown(config.otpResendCooldown);
      Toast.show({ type: 'success', text1: 'OTP resent' });
    } catch (e: any) {
      Toast.show({ type: 'error', text1: 'Resend failed', text2: e?.message });
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>
        <Text style={styles.title}>Verify your number</Text>
        <Text style={styles.subtitle}>
          Enter the {config.otpLength}-digit code sent to {params.phone}
        </Text>

        <View style={styles.otpRow}>
          {digits.map((d, i) => (
            <TextInput
              key={i}
              ref={el => {
                inputs.current[i] = el;
              }}
              style={[styles.cell, d ? styles.cellFilled : null]}
              keyboardType="number-pad"
              maxLength={1}
              value={d}
              autoFocus={i === 0}
              onChangeText={t => onChange(t, i)}
              onKeyPress={({ nativeEvent }) => onKeyPress(nativeEvent.key, i)}
            />
          ))}
        </View>

        <Button
          label="Verify"
          icon="check-decagram"
          loading={loading}
          disabled={digits.includes('')}
          onPress={() => verify(digits.join(''))}
          style={styles.cta}
        />

        <View style={styles.resendRow}>
          {cooldown > 0 ? (
            <Text style={styles.resendMuted}>Resend code in {cooldown}s</Text>
          ) : (
            <Pressable onPress={onResend} hitSlop={10}>
              <Text style={styles.resendLink}>Resend code</Text>
            </Pressable>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '900', color: colors.text, textAlign: 'center' },
  subtitle: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 8 },
  otpRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 32 },
  cell: {
    width: 48,
    height: 58,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  cellFilled: { borderColor: colors.primary, backgroundColor: '#EAF2FE' },
  cta: { marginTop: 4 },
  resendRow: { alignItems: 'center', marginTop: 20 },
  resendMuted: { color: colors.textTertiary, fontSize: 13 },
  resendLink: { color: colors.primary, fontSize: 14, fontWeight: '700' },
});
