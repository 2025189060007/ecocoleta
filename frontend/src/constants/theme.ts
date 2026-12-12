import { Platform } from 'react-native';

export const colors = {
  canvas: '#F6F8F6',
  surface: '#FFFFFF',
  surfaceSubtle: '#EDF2EE',
  surfaceMuted: '#E2EBE4',
  border: '#D5E0D8',
  borderStrong: '#B7C9BC',

  ink: '#112218',
  inkSecondary: '#445C4E',
  inkMuted: '#657B6E',

  primary: '#157A4C',
  primaryPressed: '#0F603B',
  primarySoft: '#E3F2EA',
  onPrimary: '#FFFFFF',

  warning: '#9A5B13',
  warningSoft: '#FEF3C7',

  error: '#B42318',
  errorSoft: '#FEE4E2',

  info: '#1D5B79',
  infoSoft: '#E6F2F8',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  full: 9999,
} as const;

export const breakpoints = {
  tablet: 768,
  desktop: 1024,
  maxContentWidth: 1160,
} as const;

export const typography = {
  sans: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    web: '"Plus Jakarta Sans", "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    default: 'System',
  }),
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    web: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
    default: 'monospace',
  }),
} as const;
