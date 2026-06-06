import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { colors } from '../../constants/colors';

interface AvatarProps {
  uri?: string | null;
  name?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
  borderColor?: string;
}

const initials = (name?: string): string => {
  if (!name) {
    return '?';
  }
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] ?? '' + (parts[1]?.[0] ?? ''))
    .concat(parts.length > 1 ? parts[1][0] : '')
    .toUpperCase()
    .slice(0, 2);
};

// Deterministic pastel color from a name so avatars are stable per person.
const colorFromName = (name?: string): string => {
  const palette = ['#1565C0', '#00897B', '#6A1B9A', '#AD1457', '#EF6C00', '#283593'];
  if (!name) {
    return palette[0];
  }
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
};

export const Avatar: React.FC<AvatarProps> = ({
  uri,
  name,
  size = 48,
  style,
  borderColor,
}) => {
  const dim = {
    width: size,
    height: size,
    borderRadius: size / 2,
    borderColor: borderColor ?? colors.surface,
    borderWidth: borderColor ? 2 : 0,
  };
  if (uri) {
    return <Image source={{ uri }} style={[styles.img, dim, style] as StyleProp<ImageStyle>} />;
  }
  return (
    <View style={[styles.fallback, dim, { backgroundColor: colorFromName(name) }, style]}>
      <Text style={[styles.initials, { fontSize: size * 0.4 }]}>{initials(name)}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  img: { backgroundColor: colors.divider },
  fallback: { justifyContent: 'center', alignItems: 'center' },
  initials: { color: '#fff', fontWeight: '700' },
});
