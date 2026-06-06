import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';

import { colors } from '../../constants/colors';
import { config } from '../../constants/config';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import { Button, Input } from '../../components/ui';
import type { AuthStackParamList } from '../../types';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

export const LoginScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const hydrateUser = useAuthStore(s => s.hydrateUser);

  const [mode, setMode] = useState<'phone' | 'admin'>('phone');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const onSendOtp = async () => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }
    setError(undefined);
    setLoading(true);
    try {
      const e164 = `${config.countryCode}${digits}`;
      const verificationId = await authService.startPhoneSignIn(e164);
      navigation.navigate('OTPVerify', { phone: e164, verificationId });
    } catch (e: any) {
      Toast.show({ type: 'error', text1: 'Could not send OTP', text2: e?.message });
    } finally {
      setLoading(false);
    }
  };

  const onAdminLogin = async () => {
    if (!email.trim() || !password) {
      setError('Enter email and password');
      return;
    }
    setError(undefined);
    setLoading(true);
    try {
      const uid = await authService.signInWithEmail(email, password);
      const user = await hydrateUser(uid);
      if (!user) {
        navigation.navigate('RoleSelect', { uid });
      }
    } catch (e: any) {
      Toast.show({ type: 'error', text1: 'Login failed', text2: e?.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <View style={styles.logo}>
            <Icon name="bus-school" size={44} color="#fff" />
          </View>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>
            {mode === 'phone'
              ? 'Sign in with your mobile number'
              : 'School admin login'}
          </Text>
        </View>

        <View style={styles.form}>
          {mode === 'phone' ? (
            <Input
              label="Mobile number"
              value={phone}
              onChangeText={t => setPhone(t.replace(/\D/g, '').slice(0, 10))}
              keyboardType="phone-pad"
              leftIcon="cellphone"
              errorText={error}
              maxLength={10}
              placeholder="98765 43210"
            />
          ) : (
            <>
              <Input
                label="Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                leftIcon="email"
              />
              <Input
                label="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                leftIcon="lock"
                errorText={error}
              />
            </>
          )}

          <Button
            label={mode === 'phone' ? 'Send OTP' : 'Sign in'}
            icon={mode === 'phone' ? 'message-text' : 'login'}
            loading={loading}
            onPress={mode === 'phone' ? onSendOtp : onAdminLogin}
            style={styles.cta}
          />

          <Button
            label={mode === 'phone' ? 'Admin login (email)' : 'Use mobile number'}
            variant="ghost"
            icon={mode === 'phone' ? 'shield-account' : 'cellphone'}
            onPress={() => {
              setError(undefined);
              setMode(m => (m === 'phone' ? 'admin' : 'phone'));
            }}
          />
        </View>

        <Text style={styles.footer}>
          By continuing you agree to the safe-transport terms of your school.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1, padding: 24, justifyContent: 'center' },
  hero: { alignItems: 'center', marginBottom: 32 },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 26, fontWeight: '900', color: colors.text },
  subtitle: { fontSize: 14, color: colors.textSecondary, marginTop: 6 },
  form: { backgroundColor: colors.surface, borderRadius: 20, padding: 20 },
  cta: { marginTop: 6, marginBottom: 4 },
  footer: { textAlign: 'center', color: colors.textTertiary, fontSize: 12, marginTop: 24, lineHeight: 18 },
});
