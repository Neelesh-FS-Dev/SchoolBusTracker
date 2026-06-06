import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';
import type { AttendanceStatus, Student } from '../../types';
import { Avatar } from '../ui/Avatar';
import { Card } from '../ui/Card';
import { AttendanceBadge } from '../ui/Badge';

interface StudentCardProps {
  student: Student;
  subtitle?: string;
  status?: AttendanceStatus;
  busNumber?: string;
  onPress?: () => void;
  right?: React.ReactNode;
}

export const StudentCard: React.FC<StudentCardProps> = ({
  student,
  subtitle,
  status,
  busNumber,
  onPress,
  right,
}) => {
  return (
    <Card onPress={onPress} style={styles.card}>
      <Avatar uri={student.photo} name={student.name} size={52} />
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {student.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          Grade {student.grade}
          {student.section ? `-${student.section}` : ''}
          {student.rollNumber ? ` • Roll ${student.rollNumber}` : ''}
        </Text>
        {busNumber ? (
          <View style={styles.busRow}>
            <Icon name="bus" size={13} color={colors.textSecondary} />
            <Text style={styles.busText}>{busNumber}</Text>
          </View>
        ) : null}
        {subtitle ? <Text style={styles.meta}>{subtitle}</Text> : null}
      </View>
      <View style={styles.right}>
        {right ?? (status ? <AttendanceBadge status={status} /> : null)}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  info: { flex: 1, marginLeft: 12 },
  name: { fontWeight: '700', fontSize: 15, color: colors.text },
  meta: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  busRow: { flexDirection: 'row', alignItems: 'center', marginTop: 3 },
  busText: { color: colors.textSecondary, fontSize: 12, marginLeft: 4, fontWeight: '600' },
  right: { marginLeft: 8, alignItems: 'flex-end' },
});
