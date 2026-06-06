import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';

interface SOSButtonProps {
  onPress: () => void;
  /** When an SOS is already active, the button stays lit + labeled. */
  active?: boolean;
  label?: string;
}

/**
 * Always-visible floating SOS button. Gently pulses to stay noticeable and
 * turns solid while an alert is active.
 */
export const SOSButton: React.FC<SOSButtonProps> = ({ onPress, active, label = 'SOS' }) => {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.12, duration: 800, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 800, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View style={[styles.container, { transform: [{ scale: pulse }] }]}>
      <Pressable
        onPress={onPress}
        android_ripple={{ color: 'rgba(255,255,255,0.3)', borderless: true }}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <Icon name={active ? 'alert-octagon' : 'alarm-light'} size={26} color="#fff" />
        <Text style={styles.label}>{active ? 'ACTIVE' : label}</Text>
      </Pressable>
      {active ? <View style={styles.activeRing} /> : null}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: { position: 'absolute', right: 18, bottom: 28, zIndex: 50 },
  button: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.danger,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.danger,
    shadowOpacity: 0.5,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 8,
    borderWidth: 3,
    borderColor: '#fff',
  },
  pressed: { opacity: 0.85 },
  label: { color: '#fff', fontWeight: '900', fontSize: 11, marginTop: 1, letterSpacing: 1 },
  activeRing: {
    position: 'absolute',
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: 39,
    borderWidth: 2,
    borderColor: colors.danger,
  },
});
