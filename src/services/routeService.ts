import { config } from '../constants/config';
import { polylineDistanceKm } from '../utils/distanceHelpers';
import type { LatLng, Route, Stop } from '../types';
import {
  routesCol,
  stopsCol,
  serverTimestamp,
  mapDoc,
  mapSnapshot,
  db,
} from './firebase';

/** Decodes a Google "encoded polyline" string into LatLng[]. */
export const decodePolyline = (encoded: string): LatLng[] => {
  const points: LatLng[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let b: number;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;
    result = 0;
    shift = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;
    points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }
  return points;
};

export const routeService = {
  /** Loads a route with its ordered stops sub-collection. */
  async getRoute(routeId: string): Promise<Route | null> {
    const [routeDoc, stopsSnap] = await Promise.all([
      routesCol().doc(routeId).get(),
      stopsCol(routeId).orderBy('order', 'asc').get(),
    ]);
    const route = mapDoc<Route>(routeDoc);
    if (!route) {
      return null;
    }
    return { ...route, stops: mapSnapshot<Stop>(stopsSnap) };
  },

  /** Live route doc (note: stops are loaded separately via getStops). */
  subscribeToRoute(routeId: string, cb: (route: Route | null) => void) {
    return routesCol()
      .doc(routeId)
      .onSnapshot(doc => cb(mapDoc<Route>(doc)), () => cb(null));
  },

  subscribeToStops(routeId: string, cb: (stops: Stop[]) => void) {
    return stopsCol(routeId)
      .orderBy('order', 'asc')
      .onSnapshot(snap => cb(mapSnapshot<Stop>(snap)), () => cb([]));
  },

  async getStop(routeId: string, stopId: string): Promise<Stop | null> {
    const doc = await stopsCol(routeId).doc(stopId).get();
    return mapDoc<Stop>(doc);
  },

  async listRoutes(schoolId: string): Promise<Route[]> {
    const snap = await routesCol().where('schoolId', '==', schoolId).get();
    return mapSnapshot<Route>(snap);
  },

  async createRoute(
    data: Omit<Route, 'id' | 'stops' | 'createdAt'>,
  ): Promise<string> {
    const ref = await routesCol().add({
      ...data,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  },

  async updateRoute(routeId: string, data: Partial<Route>): Promise<void> {
    const { stops, id, ...rest } = data;
    await routesCol().doc(routeId).set(rest, { merge: true });
  },

  /** Replaces the stops sub-collection in one batch. */
  async saveStops(routeId: string, stops: Stop[]): Promise<void> {
    const batch = db().batch();
    const existing = await stopsCol(routeId).get();
    existing.docs.forEach(d => batch.delete(d.ref));
    stops.forEach((stop, i) => {
      const ref = stop.id
        ? stopsCol(routeId).doc(stop.id)
        : stopsCol(routeId).doc();
      const { id, ...rest } = stop;
      batch.set(ref, { ...rest, order: i });
    });
    await batch.commit();
  },

  async setActive(routeId: string, isActive: boolean): Promise<void> {
    await routesCol().doc(routeId).set({ isActive }, { merge: true });
  },

  async deleteRoute(routeId: string): Promise<void> {
    await routesCol().doc(routeId).delete();
  },

  /**
   * Fetches an optimized driving polyline through the stops via Google
   * Directions API. Returns the decoded path + total distance (km).
   */
  async fetchDirections(
    stops: LatLng[],
  ): Promise<{ polyline: LatLng[]; distanceKm: number }> {
    if (stops.length < 2) {
      return { polyline: stops, distanceKm: 0 };
    }
    const origin = `${stops[0].latitude},${stops[0].longitude}`;
    const last = stops[stops.length - 1];
    const destination = `${last.latitude},${last.longitude}`;
    const waypoints = stops
      .slice(1, -1)
      .map(s => `${s.latitude},${s.longitude}`)
      .join('|');
    const url =
      `${config.directionsApiBase}?origin=${origin}&destination=${destination}` +
      (waypoints ? `&waypoints=${encodeURIComponent(waypoints)}` : '') +
      `&key=${config.googleMapsApiKey}`;
    try {
      const res = await fetch(url);
      const json = await res.json();
      const route = json.routes?.[0];
      if (!route) {
        throw new Error('No route found');
      }
      const polyline = decodePolyline(route.overview_polyline.points);
      const distanceKm =
        route.legs.reduce(
          (sum: number, leg: any) => sum + (leg.distance?.value ?? 0),
          0,
        ) / 1000;
      return { polyline, distanceKm };
    } catch (e) {
      console.warn('[routeService] directions failed, using straight line', e);
      return { polyline: stops, distanceKm: polylineDistanceKm(stops) };
    }
  },
};
