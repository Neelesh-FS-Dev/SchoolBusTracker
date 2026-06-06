/**
 * Student CRUD + helpers. (Not in the original service list but required by the
 * parent home, children, and admin student-management screens.)
 */
import type { Student } from '../types';
import { studentsCol, serverTimestamp, mapDoc, mapSnapshot } from './firebase';

/** Canonical QR payload encoded into each student's QR code. */
export const buildQrPayload = (studentId: string): string =>
  JSON.stringify({ studentId, v: 1 });

export const studentService = {
  async getById(studentId: string): Promise<Student | null> {
    const doc = await studentsCol().doc(studentId).get();
    return mapDoc<Student>(doc);
  },

  async getByParent(parentId: string): Promise<Student[]> {
    const snap = await studentsCol().where('parentId', '==', parentId).get();
    return mapSnapshot<Student>(snap);
  },

  subscribeByParent(parentId: string, cb: (students: Student[]) => void) {
    return studentsCol()
      .where('parentId', '==', parentId)
      .onSnapshot(snap => cb(mapSnapshot<Student>(snap)), () => cb([]));
  },

  async getByRoute(routeId: string): Promise<Student[]> {
    const snap = await studentsCol().where('routeId', '==', routeId).get();
    return mapSnapshot<Student>(snap);
  },

  async getByStop(stopId: string): Promise<Student[]> {
    const snap = await studentsCol().where('stopId', '==', stopId).get();
    return mapSnapshot<Student>(snap);
  },

  async listBySchool(schoolId: string): Promise<Student[]> {
    const snap = await studentsCol().where('schoolId', '==', schoolId).get();
    return mapSnapshot<Student>(snap);
  },

  async create(data: Omit<Student, 'id' | 'qrCode' | 'createdAt'>): Promise<string> {
    const ref = studentsCol().doc();
    await ref.set({
      ...data,
      qrCode: buildQrPayload(ref.id),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  },

  async update(studentId: string, data: Partial<Student>): Promise<void> {
    const { id, ...rest } = data;
    await studentsCol().doc(studentId).set(rest, { merge: true });
  },

  async remove(studentId: string): Promise<void> {
    await studentsCol().doc(studentId).delete();
  },
};
