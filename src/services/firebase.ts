/**
 * Thin Firebase facade. Centralizes the RNFirebase module instances and a few
 * collection-reference helpers so the rest of the app never imports the SDK
 * modules directly (keeps mocking + future modular-API migration easy).
 */
import authModule from '@react-native-firebase/auth';
import firestoreModule, {
  FirebaseFirestoreTypes,
} from '@react-native-firebase/firestore';
import messagingModule from '@react-native-firebase/messaging';
import storageModule from '@react-native-firebase/storage';

import { collections } from '../constants/config';

export const auth = authModule;
export const firestore = firestoreModule;
export const messaging = messagingModule;
export const storage = storageModule;

export const serverTimestamp = () =>
  firestoreModule.FieldValue.serverTimestamp();

export const db = () => firestoreModule();

/* ---- Collection refs -------------------------------------------------- */

export const usersCol = () => db().collection(collections.users);
export const schoolsCol = () => db().collection(collections.schools);
export const studentsCol = () => db().collection(collections.students);
export const busesCol = () => db().collection(collections.buses);
export const routesCol = () => db().collection(collections.routes);
export const sosCol = () => db().collection(collections.sos);
export const notificationsCol = () => db().collection(collections.notifications);

export const stopsCol = (routeId: string) =>
  routesCol().doc(routeId).collection(collections.stops);

export const attendanceRecordsCol = (date: string) =>
  db()
    .collection(collections.attendance)
    .doc(date)
    .collection(collections.records);

/* ---- Helpers ---------------------------------------------------------- */

/** Maps a Firestore query snapshot into typed `{ id, ...data }` objects. */
export const mapSnapshot = <T>(
  snap: FirebaseFirestoreTypes.QuerySnapshot,
): T[] =>
  snap.docs.map(doc => ({ id: doc.id, ...(doc.data() as object) }) as T);

export const mapDoc = <T>(
  doc: FirebaseFirestoreTypes.DocumentSnapshot,
): T | null =>
  doc.exists() ? ({ id: doc.id, ...(doc.data() as object) } as T) : null;

export type { FirebaseFirestoreTypes };
