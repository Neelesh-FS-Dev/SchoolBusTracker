import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';
import { formatETA } from '../../utils/calculateETA';
import { kmToReadable } from '../../utils/distanceHelpers';

interface ETACardProps {
  etaMinutes: number;
  distanceKm?: number;
  stopName?: string;
  compact?: boolean;
}

/** Inline ETA chip (compact) or a full ETA card. */
export const ETACard: React.FC<ETACardProps> = ({
  etaMinutes,
  distanceKm,
  stopName,
  compact,
}) => {
  const tone =
    etaMinutes <= 0 ? colors.success : etaMinutes <= 10 ? colors.primary : colors.delayed;

  if (compact) {
    return (
      <View style={[styles.chip, { backgroundColor: tone + '1A' }]}>
        <Icon name="bus-clock" size={14} color={tone} />
        <Text style={[styles.chipText, { color: tone }]}>{formatETA(etaMinutes)}</Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={[styles.iconWrap, { backgroundColor: tone + '1A' }]}>
        <Icon name="bus-clock" size={24} color={tone} />
      </View>
      <View style={styles.info}>
        <Text style={[styles.eta, { color: tone }]}>{formatETA(etaMinutes)}</Text>
        <Text style={styles.sub}>
          {stopName ? `${stopName} • ` : ''}
          {distanceKm != null ? kmToReadable(distanceKm) + ' away' : ''}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  chipText: { marginLeft: 5, fontWeight: '700', fontSize: 12 },
  card: { flexDirection: 'row', alignItems: 'center' },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: { marginLeft: 12, flex: 1 },
  eta: { fontWeight: '800', fontSize: 16 },
  sub: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
});
