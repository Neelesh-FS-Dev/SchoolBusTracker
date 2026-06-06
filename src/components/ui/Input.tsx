import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { TextInput, type TextInputProps } from 'react-native-paper';

import { colors } from '../../constants/colors';

interface InputProps extends Omit<TextInputProps, 'theme' | 'error'> {
  label: string;
  errorText?: string;
  leftIcon?: string;
  rightIcon?: string;
  onRightIconPress?: () => void;
}

export const Input: React.FC<InputProps> = ({
  label,
  errorText,
  leftIcon,
  rightIcon,
  onRightIconPress,
  style,
  ...rest
}) => {
  return (
    <View style={styles.wrap}>
      <TextInput
        mode="outlined"
        label={label}
        error={!!errorText}
        outlineColor={colors.border}
        activeOutlineColor={colors.primary}
        style={[styles.input, style]}
        left={leftIcon ? <TextInput.Icon icon={leftIcon} /> : undefined}
        right={
          rightIcon ? (
            <TextInput.Icon icon={rightIcon} onPress={onRightIconPress} />
          ) : undefined
        }
        {...rest}
      />
      {errorText ? <Text style={styles.error}>{errorText}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  input: { backgroundColor: colors.surface },
  error: { color: colors.danger, fontSize: 12, marginTop: 4, marginLeft: 4 },
});
