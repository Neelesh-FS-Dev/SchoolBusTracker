import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Marker } from 'react-native-maps';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';

interface StopMarkerProps {
  latitude: number;
  longitude: number;
  order?: number;
  studentCount?: number;
  /** Highlight + pulse (e.g. the parent's child stop or driver's next stop). */
  highlighted?: boolean;
  isSchool?: boolean;
  onPress?: () => void;
}

export const StopMarker: React.FC<StopMarkerProps> = ({
  latitude,
  longitude,
  order,
  studentCount,
  highlighted = false,
  isSchool = false,
  onPress,
}) => {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!highlighted) {
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1100, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [highlighted, pulse]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2.6] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] });

  const accent = isSchool ? colors.primary : highlighted ? colors.accentDark : colors.primary;

  return (
    <Marker
      coordinate={{ latitude, longitude }}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={highlighted}
      onPress={onPress}>
      <View style={styles.wrap}>
        {highlighted ? (
          <Animated.View
            style={[
              styles.pulse,
              { backgroundColor: colors.accent, opacity, transform: [{ scale }] },
            ]}
          />
        ) : null}
        <View style={[styles.dot, { backgroundColor: isSchool ? colors.primary : '#fff', borderColor: accent }]}>
          {isSchool ? (
            <Icon name="school" size={16} color="#fff" />
          ) : studentCount != null ? (
            <Text style={[styles.count, { color: accent }]}>{studentCount}</Text>
          ) : (
            <Text style={[styles.count, { color: accent }]}>{order ?? ''}</Text>
          )}
        </View>
      </View>
    </Marker>
  );
};

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', width: 28, height: 28 },
  pulse: { position: 'absolute', width: 28, height: 28, borderRadius: 14 },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
  count: { fontWeight: '800', fontSize: 12 },
});
