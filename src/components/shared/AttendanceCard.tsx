import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';
import { formatTimeIST } from '../../utils/formatTime';
import type { AttendanceRecord } from '../../types';
import { Card } from '../ui/Card';
import { AttendanceBadge } from '../ui/Badge';

interface AttendanceCardProps {
  record: AttendanceRecord | null;
  studentName?: string;
}

const Leg: React.FC<{
  icon: string;
  label: string;
  status: AttendanceRecord['morningPickup'];
  time: AttendanceRecord['morningPickupTime'];
}> = ({ icon, label, status, time }) => (
  <View style={styles.leg}>
    <View style={styles.legHeader}>
      <Icon name={icon} size={16} color={colors.textSecondary} />
      <Text style={styles.legLabel}>{label}</Text>
    </View>
    <AttendanceBadge
      status={status}
      presentLabel={status === 'present' ? formatTimeIST(time) : 'Present'}
    />
  </View>
);

/** Shows today's morning pickup + evening drop legs for a student. */
export const AttendanceCard: React.FC<AttendanceCardProps> = ({
  record,
  studentName,
}) => {
  return (
    <Card>
      {studentName ? <Text style={styles.title}>{studentName}</Text> : null}
      <View style={styles.row}>
        <Leg
          icon="weather-sunset-up"
          label="Morning Pickup"
          status={record?.morningPickup ?? 'pending'}
          time={record?.morningPickupTime ?? null}
        />
        <View style={styles.divider} />
        <Leg
          icon="weather-sunset-down"
          label="Evening Drop"
          status={record?.eveningDrop ?? 'pending'}
          time={record?.eveningDropTime ?? null}
        />
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  title: { fontWeight: '700', fontSize: 15, marginBottom: 12, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center' },
  leg: { flex: 1 },
  legHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  legLabel: { marginLeft: 6, color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  divider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginHorizontal: 12, alignSelf: 'stretch' },
});
