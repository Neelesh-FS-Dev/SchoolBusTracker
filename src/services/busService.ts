/**
 * Bus + school directory helpers used by admin management screens.
 */
import type { Bus, School, User, UserRole } from '../types';
import {
  busesCol,
  schoolsCol,
  usersCol,
  serverTimestamp,
  mapDoc,
  mapSnapshot,
} from './firebase';

export const busService = {
  async listBuses(schoolId: string): Promise<Bus[]> {
    const snap = await busesCol().where('schoolId', '==', schoolId).get();
    return mapSnapshot<Bus>(snap);
  },

  async getBus(busId: string): Promise<Bus | null> {
    return mapDoc<Bus>(await busesCol().doc(busId).get());
  },

  /** The bus currently assigned to a driver (drivers map 1:1 to a bus). */
  async getBusByDriver(driverId: string): Promise<Bus | null> {
    const snap = await busesCol().where('driverId', '==', driverId).limit(1).get();
    return snap.empty ? null : mapSnapshot<Bus>(snap)[0];
  },

  async createBus(
    data: Omit<
      Bus,
      'id' | 'lastUpdated' | 'currentLat' | 'currentLng' | 'heading' | 'speed' | 'isActive'
    > &
      Partial<Pick<Bus, 'currentLat' | 'currentLng' | 'heading' | 'speed' | 'isActive'>>,
  ): Promise<string> {
    const ref = await busesCol().add({
      currentLat: 0,
      currentLng: 0,
      heading: 0,
      speed: 0,
      isActive: false,
      ...data,
      lastUpdated: serverTimestamp(),
    });
    return ref.id;
  },

  async updateBus(busId: string, data: Partial<Bus>): Promise<void> {
    const { id, ...rest } = data;
    await busesCol().doc(busId).set(rest, { merge: true });
  },

  /** Assigns a bus to a route + driver (used by AssignBusScreen). */
  async assign(busId: string, routeId: string, driverId: string): Promise<void> {
    await busesCol().doc(busId).set({ routeId, driverId }, { merge: true });
  },

  async getSchool(schoolId: string): Promise<School | null> {
    return mapDoc<School>(await schoolsCol().doc(schoolId).get());
  },

  async listUsersByRole(schoolId: string, role: UserRole): Promise<User[]> {
    const snap = await usersCol()
      .where('schoolId', '==', schoolId)
      .where('role', '==', role)
      .get();
    return mapSnapshot<User>(snap);
  },

  /**
   * Creates a staff user doc (e.g. a driver) without an auth account yet.
   * The doc id doubles as the uid; the driver later signs in by phone and the
   * admin links the real auth uid. Adequate for admin-side management.
   */
  async createUser(
    data: Omit<User, 'uid' | 'createdAt'>,
  ): Promise<string> {
    const ref = usersCol().doc();
    await ref.set({ uid: ref.id, createdAt: serverTimestamp(), ...data });
    return ref.id;
  },

  async findUserByPhone(phone: string): Promise<User | null> {
    const snap = await usersCol().where('phone', '==', phone).limit(1).get();
    return snap.empty ? null : mapSnapshot<User>(snap)[0];
  },

  /** Finds an existing parent by phone, or creates a placeholder parent doc. */
  async findOrCreateParent(
    phone: string,
    schoolId: string,
    name = 'Parent',
  ): Promise<string> {
    const existing = await this.findUserByPhone(phone);
    if (existing) {
      return existing.uid;
    }
    return this.createUser({ name, phone, role: 'parent', schoolId });
  },

  async updateUser(uid: string, data: Partial<User>): Promise<void> {
    const { uid: _uid, ...rest } = data;
    await usersCol().doc(uid).set(rest, { merge: true });
  },
};
