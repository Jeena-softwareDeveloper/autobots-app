const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** IST calendar date (YYYY-MM-DD) for `date`, independent of the phone's own time zone. */
export function istDateKey(date: Date = new Date()): string {
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** Milliseconds until the next IST midnight. */
export function msUntilNextIstMidnight(date: Date = new Date()): number {
  const istMs = date.getTime() + IST_OFFSET_MS;
  return DAY_MS - (istMs % DAY_MS);
}
