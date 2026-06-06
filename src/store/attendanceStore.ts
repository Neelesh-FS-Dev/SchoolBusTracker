import { create } from 'zustand';

import type { AttendanceRecord } from '../types';

interface AttendanceState {
  /** Today's records keyed by studentId (driver active-route view). */
  today: Record<string, AttendanceRecord>;
  setToday: (records: AttendanceRecord[]) => void;
  upsert: (record: AttendanceRecord) => void;
  reset: () => void;
}

export const useAttendanceStore = create<AttendanceState>(set => ({
  today: {},
  setToday: records =>
    set({
      today: records.reduce<Record<string, AttendanceRecord>>((acc, r) => {
        acc[r.studentId] = r;
        return acc;
      }, {}),
    }),
  upsert: record =>
    set(state => ({ today: { ...state.today, [record.studentId]: record } })),
  reset: () => set({ today: {} }),
}));
