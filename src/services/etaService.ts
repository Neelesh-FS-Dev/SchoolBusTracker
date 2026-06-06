import { calculateETA } from '../utils/calculateETA';
import { haversineKm } from '../utils/distanceHelpers';
import type { Bus, Stop, StopETA } from '../types';

export const etaService = {
  /** ETA (minutes) from a bus to a single stop. */
  etaToStop(bus: Pick<Bus, 'currentLat' | 'currentLng' | 'speed'>, stop: Stop) {
    return calculateETA(
      bus.currentLat,
      bus.currentLng,
      stop.lat,
      stop.lng,
      bus.speed,
    );
  },

  /** ETA + distance for every stop, in route order. */
  etaForStops(
    bus: Pick<Bus, 'currentLat' | 'currentLng' | 'speed'>,
    stops: Stop[],
  ): StopETA[] {
    return stops.map(stop => ({
      stop,
      etaMinutes: this.etaToStop(bus, stop),
      distanceKm: haversineKm(
        bus.currentLat,
        bus.currentLng,
        stop.lat,
        stop.lng,
      ),
    }));
  },

  /**
   * The next upcoming stop = nearest stop the bus has not yet reached.
   * Heuristic: smallest distance among stops, used for the driver "next stop".
   */
  nextStop(
    bus: Pick<Bus, 'currentLat' | 'currentLng' | 'speed'>,
    stops: Stop[],
  ): StopETA | null {
    const withEta = this.etaForStops(bus, stops);
    if (withEta.length === 0) {
      return null;
    }
    return withEta.reduce((min, cur) =>
      cur.distanceKm < min.distanceKm ? cur : min,
    );
  },
};
