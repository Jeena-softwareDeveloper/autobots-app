import { DESIGN_TOKENS } from './tokens';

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
  canvas: DESIGN_TOKENS.canvas,
  surface: DESIGN_TOKENS.surface,
  elevated: DESIGN_TOKENS.surface,
  border: DESIGN_TOKENS.border,
  textPrimary: DESIGN_TOKENS.textPrimary,
  textSecondary: DESIGN_TOKENS.textSecondary,
  textMuted: DESIGN_TOKENS.textMuted,
  primary: DESIGN_TOKENS.primary,
  accentGreen: DESIGN_TOKENS.statusActiveDot,
  accentOrange: DESIGN_TOKENS.statusPendingDot,
  pillPrimaryBg: DESIGN_TOKENS.primary,
  pillPrimaryText: '#FFFFFF',
  pillOutlineBg: DESIGN_TOKENS.surface,
  pillOutlineBorder: DESIGN_TOKENS.border
};

export const DARK_COLORS: ThemeColors = {
  canvas: '#000000',
  surface: '#161618',
  elevated: '#1E1E22',
  border: '#27272A',
  textPrimary: '#F8FAFC',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',
  primary: '#2563EB',
  accentGreen: '#22C55E',
  accentOrange: '#F97316',
  pillPrimaryBg: '#FFFFFF',
  pillPrimaryText: '#0F172A',
  pillOutlineBg: '#161618',
  pillOutlineBorder: '#27272A'
};
