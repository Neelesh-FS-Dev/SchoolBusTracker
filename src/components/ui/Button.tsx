import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { colors } from '../../constants/colors';

type Variant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: string;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

const BG: Record<Variant, string> = {
  primary: colors.primary,
  secondary: colors.accent,
  outline: colors.transparent,
  danger: colors.danger,
  ghost: colors.transparent,
};

const FG: Record<Variant, string> = {
  primary: colors.textOnPrimary,
  secondary: '#3A2E00',
  outline: colors.primary,
  danger: colors.textOnPrimary,
  ghost: colors.primary,
};

const HEIGHT: Record<Size, number> = { sm: 38, md: 48, lg: 56 };
const FONT: Record<Size, number> = { sm: 13, md: 15, lg: 17 };

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  fullWidth = true,
  style,
}) => {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
      style={({ pressed }) => [
        styles.base,
        {
          height: HEIGHT[size],
          backgroundColor: BG[variant],
          borderColor: variant === 'outline' ? colors.primary : colors.transparent,
          borderWidth: variant === 'outline' ? 1.5 : 0,
          opacity: isDisabled ? 0.55 : pressed ? 0.9 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          paddingHorizontal: fullWidth ? 16 : 22,
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={FG[variant]} size="small" />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <Icon
              name={icon}
              size={FONT[size] + 5}
              color={FG[variant]}
              style={styles.icon}
            />
          ) : null}
          <Text style={[styles.label, { color: FG[variant], fontSize: FONT[size] }]}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  icon: { marginRight: 8 },
  label: { fontWeight: '700', letterSpacing: 0.2 },
});
