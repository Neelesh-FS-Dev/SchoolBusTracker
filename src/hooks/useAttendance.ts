import { useEffect, useState } from 'react';

import { attendanceService } from '../services/attendanceService';
import { useAttendanceStore } from '../store/attendanceStore';
import { todayKey } from '../utils/formatDate';
import type { AttendanceRecord } from '../types';

/**
 * Driver view: live attendance records for every student on a route, today.
 * Mirrors into the attendance store keyed by studentId.
 */
export const useRouteAttendance = (routeId?: string, date = todayKey()) => {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const setToday = useAttendanceStore(s => s.setToday);

  useEffect(() => {
    if (!routeId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = attendanceService.subscribeToRouteDay(routeId, date, recs => {
      setRecords(recs);
      setToday(recs);
      setLoading(false);
    });
    return unsub;
  }, [routeId, date, setToday]);

  return { records, loading };
};

/** Parent view: live attendance record for one student, today. */
export const useStudentAttendance = (studentId?: string, date = todayKey()) => {
  const [record, setRecord] = useState<AttendanceRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!studentId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = attendanceService.subscribeToStudentDay(
      studentId,
      date,
      rec => {
        setRecord(rec);
        setLoading(false);
      },
    );
    return unsub;
  }, [studentId, date]);

  return { record, loading };
};
