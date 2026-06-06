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
  if (typeof value === 'object' && typeof (value as any).toDate === 'function') {
    return (value as Timestamp).toDate();
  }
  const d = new Date(value as string | number);
  return isNaN(d.getTime()) ? null : d;
};

/** Returns the canonical attendance document id for a date: "YYYY-MM-DD" (IST). */
export const dateKey = (date: Date = new Date()): string => {
  // en-CA yields YYYY-MM-DD; force IST so the "day" boundary matches India.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: config.timezone,
  }).format(date);
};

export const todayKey = (): string => dateKey(new Date());

/** "Mon, 06 Jun 2026" style label. */
export const formatDateLong = (value: DateLike): string => {
  const date = toDate(value);
  if (!date) {
    return '--';
  }
  return new Intl.DateTimeFormat(config.locale, {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: config.timezone,
  }).format(date);
};

/** "06 Jun" short label. */
export const formatDateShort = (value: DateLike): string => {
  const date = toDate(value);
  if (!date) {
    return '--';
  }
  return new Intl.DateTimeFormat(config.locale, {
    day: '2-digit',
    month: 'short',
    timeZone: config.timezone,
  }).format(date);
};

export const monthLabel = (year: number, month0: number): string =>
  new Intl.DateTimeFormat(config.locale, {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month0, 1));

/** Build a calendar grid (weeks of 7) for a given month. null = padding cell. */
export const buildMonthGrid = (year: number, month0: number): (number | null)[][] => {
  const firstDay = new Date(year, month0, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(year, month0 + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(d);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
};

export const dateKeyFor = (year: number, month0: number, day: number): string =>
  dateKey(new Date(year, month0, day));
