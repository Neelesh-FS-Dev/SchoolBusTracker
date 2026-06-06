import type { LatLng } from '../types';

const R_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

/** Great-circle (haversine) distance in kilometers between two points. */
export const haversineKm = (
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number,
): number => {
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const sa =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return R_KM * 2 * Math.atan2(Math.sqrt(sa), Math.sqrt(1 - sa));
};

export const distanceBetween = (a: LatLng, b: LatLng): number =>
  haversineKm(a.latitude, a.longitude, b.latitude, b.longitude);

/** Initial bearing (heading, 0-360°) from point A to point B. */
export const bearingBetween = (
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number,
): number => {
  const dLng = toRad(bLng - aLng);
  const y = Math.sin(dLng) * Math.cos(toRad(bLat));
  const x =
    Math.cos(toRad(aLat)) * Math.sin(toRad(bLat)) -
    Math.sin(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
};

/** Total length (km) of a polyline path. */
export const polylineDistanceKm = (path: LatLng[]): number => {
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    total += distanceBetween(path[i - 1], path[i]);
  }
  return total;
};

/** Returns a region object that comfortably fits all given points. */
export const regionForCoordinates = (points: LatLng[], padding = 1.4) => {
  if (points.length === 0) {
    return null;
  }
  let minLat = points[0].latitude;
  let maxLat = points[0].latitude;
  let minLng = points[0].longitude;
  let maxLng = points[0].longitude;
  points.forEach(p => {
    minLat = Math.min(minLat, p.latitude);
    maxLat = Math.max(maxLat, p.latitude);
    minLng = Math.min(minLng, p.longitude);
    maxLng = Math.max(maxLng, p.longitude);
  });
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * padding, 0.01),
    longitudeDelta: Math.max((maxLng - minLng) * padding, 0.01),
  };
};

export const metersToReadable = (meters: number): string =>
  meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;

export const kmToReadable = (km: number): string =>
  km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
