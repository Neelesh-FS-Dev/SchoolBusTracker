import { config } from '../constants/config';
import { haversineKm } from './distanceHelpers';

/**
 * Estimate arrival time (in whole minutes) from the bus's current position to a
 * stop, using straight-line distance and current/known average speed.
 * Falls back to a sane average when the bus is stationary or speed is noisy.
 */
export const calculateETA = (
  busLat: number,
  busLng: number,
  stopLat: number,
  stopLng: number,
  speedKmh: number,
): number => {
  const distanceKm = haversineKm(busLat, busLng, stopLat, stopLng);
  const avgSpeed =
    speedKmh > config.minSpeedForEtaKmh ? speedKmh : config.fallbackSpeedKmh;
  return Math.max(0, Math.round((distanceKm / avgSpeed) * 60));
};

/** Human readable ETA, e.g. "Arrives now", "Arrives in 1 min", "Arrives in 12 min". */
export const formatETA = (minutes: number): string => {
  if (minutes <= 0) {
    return 'Arriving now';
  }
  if (minutes === 1) {
    return 'Arrives in 1 min';
  }
  if (minutes >= 60) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? `Arrives in ${h}h ${m}m` : `Arrives in ${h}h`;
  }
  return `Arrives in ${minutes} min`;
};
