export const MIN_INTERVAL_SECONDS = 60;
export const MAX_INTERVAL_SECONDS = 7 * 24 * 60 * 60;

export type IntervalUnit = "minutes" | "hours" | "days";

export type Reminder = {
  id: string;
  text: string;
  intervalSeconds: number;
  enabled: boolean;
  startedAtMs: number;
  notificationId?: string;
};

const UNIT_SECONDS: Record<IntervalUnit, number> = {
  minutes: 60,
  hours: 60 * 60,
  days: 24 * 60 * 60,
};

export function buildIntervalSeconds(amount: number, unit: IntervalUnit): number | null {
  if (!Number.isInteger(amount) || amount < 1) return null;
  const seconds = amount * UNIT_SECONDS[unit];
  if (seconds < MIN_INTERVAL_SECONDS || seconds > MAX_INTERVAL_SECONDS) return null;
  return seconds;
}

export function formatInterval(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < MIN_INTERVAL_SECONDS) return "Every minute";

  if (seconds % 86_400 === 0) {
    const days = seconds / 86_400;
    return days === 1 ? "Every day" : `Every ${days} days`;
  }
  if (seconds % 3_600 === 0) {
    const hours = seconds / 3_600;
    return hours === 1 ? "Every hour" : `Every ${hours} hours`;
  }
  if (seconds % 60 === 0) {
    const minutes = seconds / 60;
    return minutes === 1 ? "Every minute" : `Every ${minutes} minutes`;
  }
  return `Every ${seconds} seconds`;
}

/** Return the next scheduled occurrence strictly later than `nowMs`. */
export function getNextOccurrence(startedAtMs: number, intervalSeconds: number, nowMs: number): number {
  const intervalMs = Math.max(MIN_INTERVAL_SECONDS, intervalSeconds) * 1_000;
  const firstOccurrence = startedAtMs + intervalMs;
  if (firstOccurrence > nowMs) return firstOccurrence;

  const elapsedIntervals = Math.floor((nowMs - firstOccurrence) / intervalMs) + 1;
  return firstOccurrence + elapsedIntervals * intervalMs;
}

export function formatRelativeTime(timestampMs: number, nowMs: number): string {
  const remainingMs = Math.max(0, timestampMs - nowMs);
  const minutes = Math.max(1, Math.ceil(remainingMs / 60_000));

  if (minutes < 60) return `in ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const extraMinutes = minutes % 60;
  if (hours < 24) {
    return extraMinutes === 0 ? `in ${hours} hr` : `in ${hours} hr ${extraMinutes} min`;
  }
  const days = Math.floor(hours / 24);
  return days === 1 ? "tomorrow" : `in ${days} days`;
}
