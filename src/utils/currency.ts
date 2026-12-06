export type PaiseInput = bigint | string | number;

export function toBigIntPaise(value: PaiseInput | null | undefined): bigint {
  if (value === null || value === undefined) {
    return 0n;
  }
  if (typeof value === 'bigint') {
    return value;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return 0n;
    }
    return BigInt(Math.trunc(value));
  }
  if (typeof value !== 'string') {
    return 0n;
  }
  const trimmed = value.trim();
  if (!/^-?\d+$/.test(trimmed)) {
    return 0n;
  }
  return BigInt(trimmed);
}

function formatIndianIntegerGroup(digits: string): string {
  if (digits.length <= 3) {
    return digits;
  }
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${groupedRest},${lastThree}`;
}

export function formatPaiseToInr(
  value: PaiseInput,
  options?: { alwaysShowPaise?: boolean }
): string {
  const paise = toBigIntPaise(value);
  const negative = paise < 0n;
  const abs = negative ? -paise : paise;
  const rupeesPart = (abs / 100n).toString();
  const paisePart = abs % 100n;
  const groupedRupees = formatIndianIntegerGroup(rupeesPart);
  const sign = negative ? '-' : '';

  if (paisePart === 0n && !options?.alwaysShowPaise) {
    return `${sign}₹${groupedRupees}`;
  }

  return `${sign}₹${groupedRupees}.${paisePart.toString().padStart(2, '0')}`;
}

export function parseRupeesToPaise(input: string): bigint {
  const cleaned = input.replace(/[₹,\s]/g, '').trim();
  if (!cleaned) {
    return 0n;
  }

  const negative = cleaned.startsWith('-');
  const unsigned = negative ? cleaned.slice(1) : cleaned;
  const parts = unsigned.split('.');
  if (parts.length > 2) {
    return 0n;
  }

  const wholeStr = parts[0] || '0';
  const fracStr = (parts[1] ?? '').padEnd(2, '0').slice(0, 2);

  if (!/^\d+$/.test(wholeStr) || !/^\d{2}$/.test(fracStr)) {
    return 0n;
  }

  const total = BigInt(wholeStr) * 100n + BigInt(fracStr);
  return negative ? -total : total;
}
