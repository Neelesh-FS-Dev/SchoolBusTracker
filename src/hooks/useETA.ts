import { useMemo } from 'react';

import { etaService } from '../services/etaService';
import type { Bus, Stop, StopETA } from '../types';

interface UseETA {
  stopETAs: StopETA[];
  nextStop: StopETA | null;
}

/**
 * Derives per-stop ETAs (and the nearest upcoming stop) from a live bus.
 * Recomputes only when the bus position/speed or stops change.
 */
export const useETA = (bus: Bus | null, stops: Stop[]): UseETA => {
  return useMemo(() => {
    if (!bus || stops.length === 0) {
      return { stopETAs: [], nextStop: null };
    }
    const stopETAs = etaService.etaForStops(bus, stops);
    const nextStop = etaService.nextStop(bus, stops);
    return { stopETAs, nextStop };
  }, [
    bus?.currentLat,
    bus?.currentLng,
    bus?.speed,
    stops,
    bus,
  ]);
};

/** Convenience hook for a single stop ETA (parent's child stop). */
export const useStopETA = (bus: Bus | null, stop?: Stop): number | null =>
  useMemo(() => {
    if (!bus || !stop) {
      return null;
    }
    return etaService.etaToStop(bus, stop);
  }, [bus?.currentLat, bus?.currentLng, bus?.speed, stop, bus]);
