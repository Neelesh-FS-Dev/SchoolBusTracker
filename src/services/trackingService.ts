import BackgroundGeolocation, {
  type Location,
  type Subscription,
} from 'react-native-background-geolocation';

import { config } from '../constants/config';
import type { Bus } from '../types';
import { busesCol, serverTimestamp, mapDoc, mapSnapshot } from './firebase';

let locationSub: Subscription | null = null;
let configured = false;

/** One-time native module configuration. Safe to call repeatedly. */
const ensureConfigured = async (): Promise<void> => {
  if (configured) {
    return;
  }
  // v5 groups settings into nested sub-configs (geolocation / app / logger).
  await BackgroundGeolocation.ready({
    geolocation: {
      desiredAccuracy: BackgroundGeolocation.DesiredAccuracy.High,
      distanceFilter: config.locationDistanceFilter,
    },
    app: {
      stopOnTerminate: false,
      startOnBoot: true,
      notification: {
        title: 'Trip in progress',
        text: 'Sharing live bus location with parents',
      },
    },
    logger: {
      debug: false,
      logLevel: BackgroundGeolocation.LogLevel.Off,
    },
  });
  configured = true;
};

/** Pushes one location fix to the bus document. */
const writeBusLocation = async (busId: string, location: Location) => {
  const { coords } = location;
  const heading = coords.heading != null && coords.heading >= 0 ? coords.heading : 0;
  const speedKmh = coords.speed != null && coords.speed > 0 ? coords.speed * 3.6 : 0;
  try {
    await busesCol()
      .doc(busId)
      .set(
        {
          currentLat: coords.latitude,
          currentLng: coords.longitude,
          heading,
          speed: speedKmh, // m/s -> km/h
          lastUpdated: serverTimestamp(),
        },
        { merge: true },
      );
  } catch (e) {
    console.warn('[trackingService] failed to write bus location', e);
  }
};

export const trackingService = {
  /** Driver: begin background tracking and stream to buses/{busId}. */
  async startTracking(busId: string): Promise<void> {
    await ensureConfigured();
    await busesCol().doc(busId).set({ isActive: true }, { merge: true });

    locationSub?.remove();
    locationSub = BackgroundGeolocation.onLocation(
      location => writeBusLocation(busId, location),
      error => console.warn('[trackingService] location error', error),
    );

    await BackgroundGeolocation.start();
    // Push an immediate fix so parents see the bus right away.
    const current = await BackgroundGeolocation.getCurrentPosition({
      samples: 1,
      timeout: 10,
    });
    await writeBusLocation(busId, current);
  },

  /** Driver: stop background tracking and mark the bus inactive. */
  async stopTracking(busId?: string): Promise<void> {
    locationSub?.remove();
    locationSub = null;
    await BackgroundGeolocation.stop();
    if (busId) {
      await busesCol().doc(busId).set({ isActive: false }, { merge: true });
    }
  },

  /** Parent / admin: live subscription to a single bus. */
  subscribeToBus(busId: string, cb: (bus: Bus | null) => void) {
    return busesCol()
      .doc(busId)
      .onSnapshot(
        doc => cb(mapDoc<Bus>(doc)),
        err => {
          console.warn('[trackingService] bus snapshot error', err);
          cb(null);
        },
      );
  },

  /** Admin fleet: live subscription to all active buses of a school. */
  subscribeToFleet(schoolId: string, cb: (buses: Bus[]) => void) {
    return busesCol()
      .where('schoolId', '==', schoolId)
      .where('isActive', '==', true)
      .onSnapshot(
        snap => cb(mapSnapshot<Bus>(snap)),
        err => {
          console.warn('[trackingService] fleet snapshot error', err);
          cb([]);
        },
      );
  },

  async getBus(busId: string): Promise<Bus | null> {
    const doc = await busesCol().doc(busId).get();
    return mapDoc<Bus>(doc);
  },
};
