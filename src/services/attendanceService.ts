import { collections } from '../constants/config';
import { dateKey, todayKey } from '../utils/formatDate';
import type {
  AttendanceRecord,
  AttendanceStatus,
  TripType,
} from '../types';
import {
  attendanceRecordsCol,
  db,
  serverTimestamp,
  mapDoc,
  mapSnapshot,
} from './firebase';

interface MarkParams {
  studentId: string;
  busId: string;
  routeId: string;
  driverId: string;
  schoolId: string;
  markedBy: string;
  tripType: TripType;
  status: AttendanceStatus;
  date?: string;
}

const buildUpdate = (p: MarkParams) => {
  const isMorning = p.tripType === 'morning';
  const timeField = isMorning ? 'morningPickupTime' : 'eveningDropTime';
  const statusField = isMorning ? 'morningPickup' : 'eveningDrop';
  return {
    studentId: p.studentId,
    busId: p.busId,
    routeId: p.routeId,
    driverId: p.driverId,
    schoolId: p.schoolId,
    markedBy: p.markedBy,
    date: p.date ?? todayKey(),
    [statusField]: p.status,
    [timeField]: p.status === 'present' ? serverTimestamp() : null,
  };
};

export const attendanceService = {
  /** Marks one student present/absent for a trip. Record id == studentId (idempotent). */
  async mark(params: MarkParams): Promise<void> {
    const date = params.date ?? todayKey();
    await attendanceRecordsCol(date)
      .doc(params.studentId)
      .set(buildUpdate(params), { merge: true });
  },

  /** Marks an entire stop's students with the same status in one batch. */
  async markBatch(
    students: string[],
    common: Omit<MarkParams, 'studentId'>,
  ): Promise<void> {
    const date = common.date ?? todayKey();
    const batch = db().batch();
    students.forEach(studentId => {
      const ref = attendanceRecordsCol(date).doc(studentId);
      batch.set(ref, buildUpdate({ ...common, studentId }), { merge: true });
    });
    await batch.commit();
  },

  /**
   * Handles a scanned QR payload (expects JSON `{ studentId: string }`).
   * Marks present for the given trip and returns the studentId.
   */
  async handleQrScan(
    qrData: string,
    common: Omit<MarkParams, 'studentId' | 'status'>,
  ): Promise<string> {
    let studentId: string;
    try {
      const parsed = JSON.parse(qrData);
      studentId = parsed.studentId;
    } catch {
      // Fallback: allow a raw studentId string as the QR payload.
      studentId = qrData.trim();
    }
    if (!studentId) {
      throw new Error('Invalid QR code');
    }
    await this.mark({ ...common, studentId, status: 'present' });
    return studentId;
  },

  /** Live record for a single student on a single day. */
  subscribeToStudentDay(
    studentId: string,
    date: string,
    cb: (record: AttendanceRecord | null) => void,
  ) {
    return attendanceRecordsCol(date)
      .doc(studentId)
      .onSnapshot(
        doc => cb(mapDoc<AttendanceRecord>(doc)),
        () => cb(null),
      );
  },

  /** Live records for every student on a route for a given day (driver view). */
  subscribeToRouteDay(
    routeId: string,
    date: string,
    cb: (records: AttendanceRecord[]) => void,
  ) {
    return attendanceRecordsCol(date)
      .where('routeId', '==', routeId)
      .onSnapshot(
        snap => cb(mapSnapshot<AttendanceRecord>(snap)),
        () => cb([]),
      );
  },

  async getStudentDay(
    studentId: string,
    date = todayKey(),
  ): Promise<AttendanceRecord | null> {
    const doc = await attendanceRecordsCol(date).doc(studentId).get();
    return mapDoc<AttendanceRecord>(doc);
  },

  /**
   * All records for a student in a calendar month (collectionGroup query).
   * Requires a composite index on records (studentId asc, date asc).
   */
  async getStudentMonth(
    studentId: string,
    year: number,
    month0: number,
  ): Promise<AttendanceRecord[]> {
    const start = dateKey(new Date(year, month0, 1));
    const end = dateKey(new Date(year, month0 + 1, 0));
    const snap = await db()
      .collectionGroup(collections.records)
      .where('studentId', '==', studentId)
      .where('date', '>=', start)
      .where('date', '<=', end)
      .get();
    return mapSnapshot<AttendanceRecord>(snap);
  },

  /** All attendance records for a school on a given day (admin dashboard). */
  async getSchoolDay(
    schoolId: string,
    date = todayKey(),
  ): Promise<AttendanceRecord[]> {
    const snap = await db()
      .collectionGroup(collections.records)
      .where('schoolId', '==', schoolId)
      .where('date', '==', date)
      .get();
    return mapSnapshot<AttendanceRecord>(snap);
  },

  /** Admin report: all records for a route across a date range. */
  async getRouteRange(
    routeId: string,
    startDate: string,
    endDate: string,
  ): Promise<AttendanceRecord[]> {
    const snap = await db()
      .collectionGroup(collections.records)
      .where('routeId', '==', routeId)
      .where('date', '>=', startDate)
      .where('date', '<=', endDate)
      .get();
    return mapSnapshot<AttendanceRecord>(snap);
  },
};
