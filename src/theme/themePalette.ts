export type ThemeMode = 'system' | 'light' | 'dark';

export interface ThemeColors {
  canvas: string;
  surface: string;
  elevated: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  accentGreen: string;
  accentOrange: string;
  pillPrimaryBg: string;
  pillPrimaryText: string;
  pillOutlineBg: string;
  pillOutlineBorder: string;
}

export const LIGHT_COLORS: ThemeColors = {
  canvas: '#F8FAFC',
  surface: '#FFFFFF',
  elevated: '#FFFFFF',
  border: '#E2E8F0',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  primary: '#0066FF',
  accentGreen: '#16A34A',
  accentOrange: '#F97316',
  pillPrimaryBg: '#0F172A',
  pillPrimaryText: '#FFFFFF',
  pillOutlineBg: '#FFFFFF',
  pillOutlineBorder: '#CBD5E1'
};

export const DARK_COLORS: ThemeColors = {
  canvas: '#000000',
  surface: '#121214',
  elevated: '#1C1C1F',
  border: '#27272A',
  textPrimary: '#F8FAFC',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',
  primary: '#0066FF',
  accentGreen: '#22C55E',
  accentOrange: '#F97316',
  pillPrimaryBg: '#FFFFFF',
  pillPrimaryText: '#0F172A',
  pillOutlineBg: '#121214',
  pillOutlineBorder: '#27272A'
};
