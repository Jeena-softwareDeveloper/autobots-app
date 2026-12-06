export function formatShortDate(isoInput: string | Date): string {
  const date = typeof isoInput === 'string' ? new Date(isoInput) : isoInput;
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export function formatTimeAgoOrClock(isoInput: string | Date): string {
  const date = typeof isoInput === 'string' ? new Date(isoInput) : isoInput;
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 1) {
    return 'Just now';
  }
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  return formatShortDate(date);
}

export function formatIsoDateInput(date: Date): string {
  return date.toISOString().slice(0, 10);
}
