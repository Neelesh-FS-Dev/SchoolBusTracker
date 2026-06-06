import { config } from '../constants/config';
import type { Timestamp } from '../types';

type DateLike = Date | Timestamp | number | string | null | undefined;

const toDate = (value: DateLike): Date | null => {
  if (value == null) {
    return null;
  }
  if (value instanceof Date) {
    return value;
  }
  // Firestore Timestamp
  if (typeof value === 'object' && typeof (value as any).toDate === 'function') {
    return (value as Timestamp).toDate();
  }
  const d = new Date(value as string | number);
  return isNaN(d.getTime()) ? null : d;
};

/** Formats a time as IST clock time, e.g. "08:42 AM". */
export const formatTimeIST = (value: DateLike): string => {
  const date = toDate(value);
  if (!date) {
    return '--';
  }
  return new Intl.DateTimeFormat(config.locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: config.timezone,
  }).format(date);
};

/** Relative "Last seen X min ago" label. */
export const timeAgo = (value: DateLike): string => {
  const date = toDate(value);
  if (!date) {
    return 'Unknown';
  }
  const diffMs = Date.now() - date.getTime();
  const sec = Math.round(diffMs / 1000);
  if (sec < 10) {
    return 'just now';
  }
  if (sec < 60) {
    return `${sec}s ago`;
  }
  const min = Math.round(sec / 60);
  if (min < 60) {
    return `${min} min ago`;
  }
  const hr = Math.round(min / 60);
  if (hr < 24) {
    return `${hr}h ago`;
  }
  const day = Math.round(hr / 24);
  return `${day}d ago`;
};

/** "HH:mm" 24-hour string from a Date, in IST. Useful for stop schedules. */
export const toClock24 = (value: DateLike): string => {
  const date = toDate(value);
  if (!date) {
    return '--:--';
  }
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: config.timezone,
  }).format(date);
};

/** Converts a "HH:mm" string to a friendly 12-hour label, e.g. "07:30" -> "7:30 AM". */
export const clockToLabel = (clock: string): string => {
  const [hStr, mStr] = clock.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (isNaN(h) || isNaN(m)) {
    return clock;
  }
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr.padStart(2, '0')} ${period}`;
};
