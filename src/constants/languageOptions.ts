import type { PreferredLanguage } from '../types/auth.types';

export interface LanguageOption {
  code: PreferredLanguage;
  label: string;
  shortLabel: string;
  sublabel: string;
  aiSystemTone: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: 'auto',
    label: 'Auto (Match User)',
    shortLabel: 'Auto',
    sublabel: 'Reply in whichever language the user speaks or writes',
    aiSystemTone: 'auto_match'
  },
  {
    code: 'en',
    label: 'English',
    shortLabel: 'English',
    sublabel: 'Clear Indian business English',
    aiSystemTone: 'formal_english'
  },
  {
    code: 'ta',
    label: 'Tamil (தமிழ்)',
    shortLabel: 'Tamil',
    sublabel: 'Tamil & bilingual',
    aiSystemTone: 'friendly_local'
  },
  {
    code: 'hi',
    label: 'Hindi (हिन्दी)',
    shortLabel: 'Hindi',
    sublabel: 'Hindi & Hinglish',
    aiSystemTone: 'professional_hindi_english'
  },
  {
    code: 'te',
    label: 'Telugu (తెలుగు)',
    shortLabel: 'Telugu',
    sublabel: 'Telugu',
    aiSystemTone: 'friendly_local'
  },
  {
    code: 'kn',
    label: 'Kannada (ಕನ್ನಡ)',
    shortLabel: 'Kannada',
    sublabel: 'Kannada',
    aiSystemTone: 'friendly_local'
  },
  {
    code: 'ml',
    label: 'Malayalam (മലയാളം)',
    shortLabel: 'Malayalam',
    sublabel: 'Malayalam',
    aiSystemTone: 'friendly_local'
  }
];

/**
 * Resolves the active language preset without defaulting to Tanglish.
 */
export function resolveLanguageOption(
  preferredLanguage?: PreferredLanguage | string | null,
  aiSystemTone?: string | null
): LanguageOption {
  if (aiSystemTone === 'auto_match' && (!preferredLanguage || preferredLanguage === 'auto')) {
    return LANGUAGE_OPTIONS[0]!;
  }
  const byCode = LANGUAGE_OPTIONS.find((item) => item.code === preferredLanguage);
  if (byCode) {
    return byCode;
  }
  if (aiSystemTone === 'formal_english') {
    return LANGUAGE_OPTIONS[1]!;
  }
  return LANGUAGE_OPTIONS[0]!;
}
