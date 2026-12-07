export const DESIGN_TOKENS = {
  canvas: '#F1F5F9',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  primary: '#2563EB',
  softIndigo: '#EFF6FF',
  userBubbleBg: '#E8EEFF',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  statusActiveBg: '#DCFCE7',
  statusActiveText: '#15803D',
  statusActiveDot: '#16A34A',
  statusPendingBg: '#FEF3C7',
  statusPendingText: '#B45309',
  statusPendingDot: '#D97706'
} as const;

export const CARD_ELEVATION = {
  borderRadius: 16,
  borderWidth: 1,
  borderColor: DESIGN_TOKENS.border,
  shadowColor: '#0F172A',
  shadowOpacity: 0.05,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2
} as const;
