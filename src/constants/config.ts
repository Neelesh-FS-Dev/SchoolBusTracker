/**
 * Centralized app configuration & Firestore collection names.
 * Replace GOOGLE_MAPS_API_KEY / DIRECTIONS keys via env or build config in production.
 */

export const config = {
  // Phone auth defaults
  countryCode: '+91',
  otpLength: 6,
  otpResendCooldown: 30, // seconds

  // Location tracking
  locationUpdateIntervalMs: 5000,
  locationDistanceFilter: 10, // meters
  staleLocationThresholdMs: 60 * 1000, // "Last seen X min ago" threshold

  // ETA
  fallbackSpeedKmh: 20,
  minSpeedForEtaKmh: 5,

  // Maps — set your key here or inject from native build config
  googleMapsApiKey: 'YOUR_GOOGLE_MAPS_API_KEY',
  directionsApiBase: 'https://maps.googleapis.com/maps/api/directions/json',

  // Misc
  timezone: 'Asia/Kolkata',
  locale: 'en-IN',
  asyncStorageSessionKey: '@sbt/session',
} as const;

/** Firestore collection / sub-collection names in one place. */
export const collections = {
  users: 'users',
  schools: 'schools',
  students: 'students',
  buses: 'buses',
  routes: 'routes',
  stops: 'stops', // sub-collection of routes
  attendance: 'attendance',
  records: 'records', // sub-collection of attendance/{date}
  sos: 'sos',
  notifications: 'notifications',
} as const;

export const DEFAULT_REGION = {
  latitude: 19.076,
  longitude: 72.8777,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};
