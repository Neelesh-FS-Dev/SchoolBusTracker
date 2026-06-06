/**
 * Pure-logic unit tests (no native modules needed).
 */
import { calculateETA, formatETA } from '../src/utils/calculateETA';
import { haversineKm, bearingBetween } from '../src/utils/distanceHelpers';
import { dateKey } from '../src/utils/formatDate';

describe('distanceHelpers', () => {
  it('computes ~0 km for identical points', () => {
    expect(haversineKm(19.07, 72.87, 19.07, 72.87)).toBeCloseTo(0, 5);
  });

  it('computes a known distance (Mumbai ~ Pune ≈ 120 km)', () => {
    const km = haversineKm(19.076, 72.8777, 18.5204, 73.8567);
    expect(km).toBeGreaterThan(110);
    expect(km).toBeLessThan(130);
  });

  it('bearing due-east is ~90°', () => {
    const b = bearingBetween(0, 0, 0, 1);
    expect(b).toBeCloseTo(90, 0);
  });
});

describe('calculateETA', () => {
  it('returns 0 when already at the stop', () => {
    expect(calculateETA(19.07, 72.87, 19.07, 72.87, 30)).toBe(0);
  });

  it('falls back to a default speed when the bus is stationary', () => {
    const stationary = calculateETA(19.0, 72.8, 19.05, 72.85, 0);
    const moving = calculateETA(19.0, 72.8, 19.05, 72.85, 40);
    expect(stationary).toBeGreaterThan(0);
    expect(moving).toBeLessThan(stationary); // faster => sooner
  });
});

describe('formatETA', () => {
  it('formats edge cases', () => {
    expect(formatETA(0)).toMatch(/now/i);
    expect(formatETA(1)).toBe('Arrives in 1 min');
    expect(formatETA(12)).toBe('Arrives in 12 min');
    expect(formatETA(75)).toBe('Arrives in 1h 15m');
  });
});

describe('dateKey', () => {
  it('produces a YYYY-MM-DD key', () => {
    expect(dateKey(new Date('2026-06-06T10:00:00Z'))).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
