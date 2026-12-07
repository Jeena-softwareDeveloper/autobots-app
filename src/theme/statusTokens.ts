import type { BotRuntimeStatus } from '../types/activities.types';

export type UnifiedStatusKey = 'active' | 'attention' | 'disconnected' | 'off';

export interface UnifiedStatusPalette {
  key: UnifiedStatusKey;
  label: string;
  color: string;
  dotColor: string;
  bg: string;
  border: string;
}

export function getStatusPalette(
  key: UnifiedStatusKey,
  isDark: boolean
): UnifiedStatusPalette {
  switch (key) {
    case 'active':
      return {
        key: 'active',
        label: 'Active',
        color: isDark ? '#4ADE80' : '#15803D',
        dotColor: '#16A34A',
        bg: isDark ? '#052E16' : '#DCFCE7',
        border: isDark ? '#14532D' : '#BBF7D0'
      };
    case 'attention':
      return {
        key: 'attention',
        label: 'Needs attention',
        color: isDark ? '#FBBF24' : '#B45309',
        dotColor: '#D97706',
        bg: isDark ? '#451A03' : '#FEF3C7',
        border: isDark ? '#78350F' : '#FDE68A'
      };
    case 'disconnected':
      return {
        key: 'disconnected',
        label: 'Disconnected',
        color: isDark ? '#F87171' : '#DC2626',
        dotColor: '#DC2626',
        bg: isDark ? '#2D1215' : '#FEF2F2',
        border: isDark ? '#7F1D1D' : '#FECACA'
      };
    case 'off':
      return {
        key: 'off',
        label: 'Off',
        color: isDark ? '#A1A1AA' : '#64748B',
        dotColor: isDark ? '#71717A' : '#94A3B8',
        bg: isDark ? '#27272A' : '#F1F5F9',
        border: isDark ? '#3F3F46' : '#E2E8F0'
      };
  }
}

export function mapConnectionToUnifiedStatus(
  status?: string
): UnifiedStatusKey {
  if (status === 'CONNECTED') {
    return 'active';
  }
  if (status === 'EXPIRED') {
    return 'attention';
  }
  if (status === 'DISCONNECTED') {
    return 'disconnected';
  }
  return 'disconnected';
}

export function mapBotRuntimeToUnifiedStatus(
  status: BotRuntimeStatus
): UnifiedStatusKey {
  if (status === 'RUNNING') {
    return 'active';
  }
  if (status === 'PAUSED') {
    return 'attention';
  }
  return 'disconnected';
}
