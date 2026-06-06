import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Marker } from 'react-native-maps';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';

interface BusMarkerProps {
  latitude: number;
  longitude: number;
  heading?: number;
  label?: string;
  /** on-time | delayed | sos — drives the marker color. */
  status?: 'onTime' | 'delayed' | 'sos';
  onPress?: () => void;
}

const STATUS_COLOR = {
  onTime: colors.onTime,
  delayed: colors.delayed,
  sos: colors.sos,
};

/**
 * Animated school-bus marker. Smoothly rotates to the bus heading and shows an
 * optional bus-number label. Uses a vector icon (no image asset required).
 */
export const BusMarker: React.FC<BusMarkerProps> = ({
  latitude,
  longitude,
  heading = 0,
  label,
  status = 'onTime',
  onPress,
}) => {
  const rotation = useRef(new Animated.Value(heading)).current;
  // Re-render the native marker view only while it changes (Android perf).
  const [tracks, setTracks] = useState(true);

  useEffect(() => {
    setTracks(true);
    Animated.timing(rotation, {
      toValue: heading,
      duration: 500,
      useNativeDriver: true,
    }).start(() => setTracks(false));
  }, [heading, latitude, longitude, rotation]);

  const spin = rotation.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Marker
      coordinate={{ latitude, longitude }}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={tracks}
      onPress={onPress}>
      <View style={styles.wrap}>
        {label ? (
          <View style={[styles.label, { backgroundColor: STATUS_COLOR[status] }]}>
            <Text style={styles.labelText} numberOfLines={1}>
              {label}
            </Text>
          </View>
        ) : null}
        <Animated.View
          style={[
            styles.pin,
            { backgroundColor: STATUS_COLOR[status], transform: [{ rotate: spin }] },
          ]}>
          <Icon name="bus-side" size={22} color="#fff" />
        </Animated.View>
      </View>
    </Marker>
  );
};

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  label: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginBottom: 3,
  },
  labelText: { color: '#fff', fontWeight: '800', fontSize: 11 },
  pin: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 5,
  },
});
