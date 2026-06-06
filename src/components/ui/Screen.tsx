import React from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';

interface ScreenProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  /** Removes default horizontal padding (e.g. for full-bleed maps). */
  bleed?: boolean;
  edges?: Edge[];
  headerColor?: string;
}

/** Common screen scaffold: safe area + optional header bar. */
export const Screen: React.FC<ScreenProps> = ({
  children,
  title,
  subtitle,
  onBack,
  right,
  bleed = false,
  edges = ['top'],
  headerColor = colors.background,
}) => {
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      {title || onBack ? (
        <View style={[styles.header, { backgroundColor: headerColor }]}>
          {onBack ? (
            <Pressable onPress={onBack} hitSlop={12} style={styles.back}>
              <Icon name="arrow-left" size={24} color={colors.text} />
            </Pressable>
          ) : null}
          <View style={styles.titleWrap}>
            {title ? (
              <Text style={styles.title} numberOfLines={1}>
                {title}
              </Text>
            ) : null}
            {subtitle ? (
              <Text style={styles.subtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
          {right ? <View style={styles.right}>{right}</View> : null}
        </View>
      ) : null}
      <View style={[styles.body, !bleed && styles.padded]}>{children}</View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 56,
  },
  back: { marginRight: 8 },
  titleWrap: { flex: 1 },
  title: { fontSize: 20, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 1 },
  right: { marginLeft: 8 },
  body: { flex: 1 },
  padded: { paddingHorizontal: 16 },
});
