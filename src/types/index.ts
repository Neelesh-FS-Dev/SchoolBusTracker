/**
 * Central type definitions for the School Bus Tracker app.
 * Mirrors the Firestore data models documented in the project spec.
 */
import type { FirebaseFirestoreTypes } from '@react-native-firebase/firestore';

export type Timestamp = FirebaseFirestoreTypes.Timestamp;

/* ------------------------------------------------------------------ */
/* Shared primitives                                                   */
/* ------------------------------------------------------------------ */

export interface LatLng {
  latitude: number;
  longitude: number;
}

export type UserRole = 'parent' | 'driver' | 'admin';

export type AttendanceStatus = 'present' | 'absent' | 'pending';

export type TripType = 'morning' | 'evening';

export type NotificationType =
  | 'eta'
  | 'attendance'
  | 'sos'
  | 'delay'
  | 'general'
  | 'trip';

export type SOSStatus = 'active' | 'resolved';

export type SOSReason =
  | 'Accident'
  | 'Medical Emergency'
  | 'Breakdown'
  | 'Security Issue'
  | 'Other';

/* ------------------------------------------------------------------ */
/* Firestore documents                                                 */
/* ------------------------------------------------------------------ */

export interface User {
  uid: string;
  name: string;
  phone: string;
  email?: string;
  role: UserRole;
  schoolId: string;
  fcmToken?: string;
  profileImage?: string;
  licenseNumber?: string; // drivers only
  createdAt?: Timestamp;
}

export interface School {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  adminId: string;
  contactPhone: string;
  emergencyPhone?: string;
  createdAt?: Timestamp;
}

export interface Student {
  id: string;
  name: string;
  grade: string;
  section: string;
  schoolId: string;
  parentId: string;
  routeId: string;
  busId: string;
  stopId: string;
  photo?: string;
  qrCode: string;
  rollNumber: string;
  createdAt?: Timestamp;
}

export interface Bus {
  id: string;
  busNumber: string;
  schoolId: string;
  driverId: string;
  routeId: string;
  capacity: number;
  currentLat: number;
  currentLng: number;
  heading: number;
  speed: number;
  isActive: boolean;
  lastUpdated?: Timestamp;
}

export interface Stop {
  id: string;
  name: string;
  lat: number;
  lng: number;
  order: number;
  estimatedArrival: string; // "HH:mm"
  students: string[]; // studentIds
}

export interface Route {
  id: string;
  name: string;
  schoolId: string;
  busId: string;
  driverId: string;
  stops: Stop[];
  polyline: LatLng[];
  totalDistance: number; // km
  estimatedDuration: number; // minutes
  morningStartTime: string; // "HH:mm"
  eveningStartTime: string; // "HH:mm"
  isActive?: boolean;
  createdAt?: Timestamp;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  busId: string;
  routeId: string;
  driverId: string;
  schoolId: string;
  morningPickup: AttendanceStatus;
  morningPickupTime: Timestamp | null;
  eveningDrop: AttendanceStatus;
  eveningDropTime: Timestamp | null;
  markedBy: string;
  date: string; // "YYYY-MM-DD"
}

export interface SOSAlert {
  id: string;
  driverId: string;
  busId: string;
  routeId: string;
  schoolId: string;
  lat: number;
  lng: number;
  reason?: SOSReason;
  message: string;
  status: SOSStatus;
  resolvedBy: string | null;
  createdAt?: Timestamp;
  resolvedAt?: Timestamp | null;
}

export interface AppNotification {
  id: string;
  userId: string;
  schoolId: string;
  title: string;
  body: string;
  type: NotificationType;
  data: Record<string, unknown>;
  isRead: boolean;
  createdAt?: Timestamp;
}

/* ------------------------------------------------------------------ */
/* Derived / view-model helpers                                        */
/* ------------------------------------------------------------------ */

export interface StopETA {
  stop: Stop;
  etaMinutes: number;
  distanceKm: number;
}

export interface AttendanceDaySummary {
  date: string;
  morning: AttendanceStatus;
  evening: AttendanceStatus;
  morningTime: string | null;
  eveningTime: string | null;
}

/* ------------------------------------------------------------------ */
/* Navigation param lists                                              */
/* ------------------------------------------------------------------ */

export type AuthStackParamList = {
  Splash: undefined;
  Login: undefined;
  OTPVerify: { phone: string; verificationId: string };
  RoleSelect: { uid: string };
};

export type ParentTabParamList = {
  ParentHome: undefined;
  Children: undefined;
  Notifications: undefined;
  ParentProfile: undefined;
};

export type ParentStackParamList = {
  ParentTabs: undefined;
  LiveTracking: { studentId: string; busId: string; routeId: string };
  AttendanceHistory: { studentId: string };
};

export type DriverTabParamList = {
  DriverHome: undefined;
  ActiveRoute: undefined;
  DriverProfile: undefined;
};

export type DriverStackParamList = {
  DriverTabs: undefined;
  AttendanceMark: { stopId: string; tripType: TripType };
  SOS: undefined;
};

export type AdminTabParamList = {
  AdminDashboard: undefined;
  LiveFleet: undefined;
  AdminReports: undefined;
  ManageRoutes: undefined;
};

export type AdminStackParamList = {
  AdminTabs: undefined;
  AddEditRoute: { routeId?: string };
  ManageDrivers: undefined;
  ManageStudents: undefined;
  AssignBus: undefined;
};

export type RootStackParamList = {
  Auth: undefined;
  Parent: undefined;
  Driver: undefined;
  Admin: undefined;
};
