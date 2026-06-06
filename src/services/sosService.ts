import { Linking, Platform } from 'react-native';
import Geolocation from '@react-native-community/geolocation';

import type { Bus, SOSAlert, SOSReason } from '../types';
import {
  sosCol,
  busesCol,
  serverTimestamp,
  mapDoc,
  mapSnapshot,
} from './firebase';

const getCurrentPosition = (): Promise<{ lat: number; lng: number }> =>
  new Promise(resolve => {
    Geolocation.getCurrentPosition(
      pos =>
        resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve({ lat: 0, lng: 0 }),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 5000 },
    );
  });

interface TriggerParams {
  driverId: string;
  busId: string;
  reason: SOSReason;
  message: string;
}

export const sosService = {
  /**
   * Creates an active SOS document (Cloud Function fans it out to admins) and
   * returns the new doc id. Pulls schoolId/routeId from the bus, plus live GPS.
   */
  async trigger({
    driverId,
    busId,
    reason,
    message,
  }: TriggerParams): Promise<string> {
    const busDoc = await busesCol().doc(busId).get();
    const bus = mapDoc<Bus>(busDoc);
    const position = await getCurrentPosition();

    const ref = await sosCol().add({
      driverId,
      busId,
      schoolId: bus?.schoolId ?? '',
      routeId: bus?.routeId ?? '',
      lat: position.lat,
      lng: position.lng,
      reason,
      message,
      status: 'active',
      resolvedBy: null,
      resolvedAt: null,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  },

  /** Places an actual phone call to the school's emergency number. */
  async callEmergency(phone: string): Promise<void> {
    const scheme = Platform.OS === 'ios' ? 'telprompt:' : 'tel:';
    await Linking.openURL(`${scheme}${phone}`);
  },

  subscribeToActive(schoolId: string, cb: (alerts: SOSAlert[]) => void) {
    return sosCol()
      .where('schoolId', '==', schoolId)
      .where('status', '==', 'active')
      .onSnapshot(snap => cb(mapSnapshot<SOSAlert>(snap)), () => cb([]));
  },

  /** Driver: watch own active SOS so the UI can show "Active until resolved". */
  subscribeToDriverActive(driverId: string, cb: (alert: SOSAlert | null) => void) {
    return sosCol()
      .where('driverId', '==', driverId)
      .where('status', '==', 'active')
      .limit(1)
      .onSnapshot(
        snap => cb(snap.empty ? null : mapSnapshot<SOSAlert>(snap)[0]),
        () => cb(null),
      );
  },

  /** Full SOS log for a school (most recent first) — admin reports. */
  async getHistory(schoolId: string, max = 50): Promise<SOSAlert[]> {
    const snap = await sosCol()
      .where('schoolId', '==', schoolId)
      .orderBy('createdAt', 'desc')
      .limit(max)
      .get();
    return mapSnapshot<SOSAlert>(snap);
  },

  async resolve(sosId: string, resolvedBy: string): Promise<void> {
    await sosCol().doc(sosId).set(
      {
        status: 'resolved',
        resolvedBy,
        resolvedAt: serverTimestamp(),
      },
      { merge: true },
    );
  },
};
