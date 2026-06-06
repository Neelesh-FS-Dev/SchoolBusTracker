import { MD3LightTheme, configureFonts } from 'react-native-paper';
import { DefaultTheme as NavDefaultTheme, type Theme as NavTheme } from '@react-navigation/native';

import { colors } from './colors';

/** react-native-paper theme aligned to the app palette. */
export const paperTheme = {
  ...MD3LightTheme,
  roundness: 3,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.primary,
    onPrimary: colors.textOnPrimary,
    primaryContainer: '#D6E4FF',
    secondary: colors.accent,
    error: colors.danger,
    background: colors.background,
    surface: colors.surface,
    surfaceVariant: '#EEF2F7',
    outline: colors.border,
  },
  fonts: configureFonts({ config: { fontFamily: 'System' } }),
};

/** react-navigation theme so the container background matches the app. */
export const navTheme: NavTheme = {
  ...NavDefaultTheme,
  colors: {
    ...NavDefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
  },
};
