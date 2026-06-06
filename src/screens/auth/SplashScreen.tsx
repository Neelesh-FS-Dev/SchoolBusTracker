import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store/authStore';
import type { AuthStackParamList } from '../../types';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Splash'>;

export const SplashScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const hydrateUser = useAuthStore(s => s.hydrateUser);
  const setStatus = useAuthStore(s => s.setStatus);

  const slide = useRef(new Animated.Value(-120)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slide, {
        toValue: 0,
        duration: 900,
        easing: Easing.out(Easing.exp),
        useNativeDriver: true,
      }),
      Animated.timing(fade, { toValue: 1, duration: 700, useNativeDriver: true }),
    ]).start();
  }, [slide, fade]);

  useEffect(() => {
    let mounted = true;
    const boot = async () => {
      const session = await authService.loadSession();
      // Give the splash animation a moment.
      await new Promise<void>(resolve => setTimeout(() => resolve(), 1100));
      if (!mounted) {
        return;
      }
      if (session?.uid) {
        const user = await hydrateUser(session.uid);
        if (!user) {
          setStatus('unauthenticated');
          navigation.replace('Login');
        }
        // On success, RootNavigator swaps to the role stack automatically.
      } else {
        setStatus('unauthenticated');
        navigation.replace('Login');
      }
    };
    boot();
    return () => {
      mounted = false;
    };
  }, [hydrateUser, navigation, setStatus]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.logoWrap, { transform: [{ translateX: slide }] }]}>
        <View style={styles.iconCircle}>
          <Icon name="bus-school" size={64} color={colors.primary} />
        </View>
      </Animated.View>
      <Animated.View style={{ opacity: fade, alignItems: 'center' }}>
        <Text style={styles.title}>School Bus Tracker</Text>
        <Text style={styles.subtitle}>Safe rides, every day</Text>
      </Animated.View>
      <Animated.View style={[styles.road, { opacity: fade }]} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  logoWrap: { marginBottom: 24 },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 6,
  },
  title: { color: '#fff', fontSize: 26, fontWeight: '900', letterSpacing: 0.3 },
  subtitle: { color: '#D6E4FF', fontSize: 14, marginTop: 6 },
  road: {
    position: 'absolute',
    bottom: 80,
    height: 4,
    width: '60%',
    backgroundColor: colors.accent,
    borderRadius: 2,
  },
});
