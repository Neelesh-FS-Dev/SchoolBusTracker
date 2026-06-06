import { create } from 'zustand';

import { trackingService } from '../services/trackingService';
import type { Bus, TripType } from '../types';

interface TrackingState {
  /** Driver-side trip state. */
  isTracking: boolean;
  activeBusId: string | null;
  activeRouteId: string | null;
  tripType: TripType;
  setTripType: (t: TripType) => void;

  startTrip: (busId: string, routeId: string) => Promise<void>;
  endTrip: () => Promise<void>;

  /** Live bus cache (keyed by busId) shared across tracking views. */
  buses: Record<string, Bus>;
  setBus: (bus: Bus) => void;
  setFleet: (buses: Bus[]) => void;
}

export const useTrackingStore = create<TrackingState>((set, get) => ({
  isTracking: false,
  activeBusId: null,
  activeRouteId: null,
  tripType: 'morning',

  setTripType: tripType => set({ tripType }),

  startTrip: async (busId, routeId) => {
    await trackingService.startTracking(busId);
    set({ isTracking: true, activeBusId: busId, activeRouteId: routeId });
  },

  endTrip: async () => {
    const { activeBusId } = get();
    await trackingService.stopTracking(activeBusId ?? undefined);
    set({ isTracking: false, activeBusId: null, activeRouteId: null });
  },

  buses: {},
  setBus: bus =>
    set(state => ({ buses: { ...state.buses, [bus.id]: bus } })),
  setFleet: buses =>
    set(() => ({
      buses: buses.reduce<Record<string, Bus>>((acc, b) => {
        acc[b.id] = b;
        return acc;
      }, {}),
    })),
}));
