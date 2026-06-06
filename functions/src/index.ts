/**
 * School Bus Tracker — Firebase Cloud Functions (Gen 1).
 *
 * 1. onAttendanceUpdate     → notify parent on pickup/drop
 * 2. onSOSCreated           → notify all school admins instantly
 * 3. onBusDelayed           → detect schedule deviation, notify parents
 * 4. onTripStarted          → notify route parents the bus has started
 * 5. onTripEnded            → send attendance summary to parents
 * 6. scheduledAttendanceReset → seed daily pending records at midnight (IST)
 */
import * as functions from 'firebase-functions/v1';
import * as admin from 'firebase-admin';

admin.initializeApp();
const db = admin.firestore();
const TZ = 'Asia/Kolkata';

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

interface PushInput {
  userId: string;
  schoolId: string;
  title: string;
  body: string;
  type: 'eta' | 'attendance' | 'sos' | 'delay' | 'general' | 'trip';
  data?: Record<string, string>;
}

/** Writes an in-app notification doc and sends an FCM push to that user. */
async function notifyUser(input: PushInput): Promise<void> {
  const { userId, schoolId, title, body, type, data = {} } = input;

  await db.collection('notifications').add({
    userId,
    schoolId,
    title,
    body,
    type,
    data,
    isRead: false,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  const userSnap = await db.collection('users').doc(userId).get();
  const token = userSnap.get('fcmToken');
  if (!token) {
    return;
  }
  try {
    await admin.messaging().send({
      token,
      notification: { title, body },
      data: { type, ...data },
      android: { priority: 'high' },
      apns: { payload: { aps: { sound: 'default' } } },
    });
  } catch (err) {
    functions.logger.warn(`FCM send failed for ${userId}`, err);
  }
}

const istDateKey = (d = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);

/* ------------------------------------------------------------------ */
/* 1. Attendance → parent                                              */
/* ------------------------------------------------------------------ */

export const onAttendanceUpdate = functions.firestore
  .document('attendance/{date}/records/{recordId}')
  .onWrite(async change => {
    const after = change.after.data();
    if (!after) {
      return;
    }
    const before = change.before.data();

    const studentSnap = await db.collection('students').doc(after.studentId).get();
    const student = studentSnap.data();
    if (!student?.parentId) {
      return;
    }

    // Only notify on a status that actually changed.
    let message: string | null = null;
    if (after.morningPickup !== before?.morningPickup) {
      message =
        after.morningPickup === 'present'
          ? `${student.name} has boarded the bus.`
          : after.morningPickup === 'absent'
          ? `${student.name} was marked absent at pickup.`
          : null;
    } else if (after.eveningDrop !== before?.eveningDrop) {
      message =
        after.eveningDrop === 'present'
          ? `${student.name} has been dropped off.`
          : after.eveningDrop === 'absent'
          ? `${student.name} was marked absent for drop.`
          : null;
    }
    if (!message) {
      return;
    }

    await notifyUser({
      userId: student.parentId,
      schoolId: after.schoolId,
      title: 'Attendance update',
      body: message,
      type: 'attendance',
      data: { studentId: after.studentId },
    });
  });

/* ------------------------------------------------------------------ */
/* 2. SOS → all school admins                                          */
/* ------------------------------------------------------------------ */

export const onSOSCreated = functions.firestore
  .document('sos/{sosId}')
  .onCreate(async snap => {
    const sos = snap.data();
    if (!sos) {
      return;
    }
    const admins = await db
      .collection('users')
      .where('schoolId', '==', sos.schoolId)
      .where('role', '==', 'admin')
      .get();

    await Promise.all(
      admins.docs.map(doc =>
        notifyUser({
          userId: doc.id,
          schoolId: sos.schoolId,
          title: `🚨 SOS: ${sos.reason ?? 'Emergency'}`,
          body: sos.message || 'A driver has triggered an emergency alert.',
          type: 'sos',
          data: { sosId: snap.id, busId: sos.busId, lat: String(sos.lat), lng: String(sos.lng) },
        }),
      ),
    );
  });

/* ------------------------------------------------------------------ */
/* 3 & 4 & 5. Bus update → trip start / end / delay                    */
/* ------------------------------------------------------------------ */

export const onBusUpdated = functions.firestore
  .document('buses/{busId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    const busId = context.params.busId;

    const startedTrip = !before.isActive && after.isActive;
    const endedTrip = before.isActive && !after.isActive;
    if (!startedTrip && !endedTrip) {
      return;
    }

    const students = await db
      .collection('students')
      .where('routeId', '==', after.routeId)
      .get();
    const parentIds = Array.from(
      new Set(students.docs.map(d => d.get('parentId')).filter(Boolean)),
    );

    if (startedTrip) {
      // 4. onTripStarted
      await Promise.all(
        parentIds.map(parentId =>
          notifyUser({
            userId: parentId,
            schoolId: after.schoolId,
            title: 'Bus has started',
            body: `Bus ${after.busNumber} has started the trip. Track it live.`,
            type: 'trip',
            data: { busId, routeId: after.routeId },
          }),
        ),
      );
    }

    if (endedTrip) {
      // 5. onTripEnded — attendance summary
      const today = istDateKey();
      const records = await db
        .collection('attendance')
        .doc(today)
        .collection('records')
        .where('routeId', '==', after.routeId)
        .get();
      const byStudent = new Map(records.docs.map(d => [d.id, d.data()]));

      await Promise.all(
        students.docs.map(s => {
          const rec = byStudent.get(s.id);
          const status = rec?.eveningDrop ?? rec?.morningPickup ?? 'pending';
          return notifyUser({
            userId: s.get('parentId'),
            schoolId: after.schoolId,
            title: 'Trip completed',
            body: `Today's status for ${s.get('name')}: ${status}.`,
            type: 'trip',
            data: { busId, status: String(status) },
          });
        }),
      );
    }
  });

/**
 * 3. onBusDelayed — scheduled scan of active buses. Compares the current time
 * against each route's scheduled start; flags buses running significantly late.
 * (Refine the delay heuristic against per-stop ETAs as needed.)
 */
export const onBusDelayed = functions.pubsub
  .schedule('every 10 minutes')
  .timeZone(TZ)
  .onRun(async () => {
    const activeBuses = await db.collection('buses').where('isActive', '==', true).get();
    const now = new Date();
    const nowMinutes =
      now.getHours() * 60 + now.getMinutes(); // server is UTC; treat as relative

    await Promise.all(
      activeBuses.docs.map(async busDoc => {
        const bus = busDoc.data();
        const routeSnap = await db.collection('routes').doc(bus.routeId).get();
        const route = routeSnap.data();
        if (!route) {
          return;
        }
        // A bus that is active well past its expected duration past start.
        const [h, m] = String(route.morningStartTime ?? '07:30').split(':').map(Number);
        const startMinutes = h * 60 + m;
        const overrun = nowMinutes - (startMinutes + (route.estimatedDuration ?? 60));
        if (overrun < 15) {
          return; // within tolerance
        }
        const students = await db
          .collection('students')
          .where('routeId', '==', bus.routeId)
          .get();
        await Promise.all(
          students.docs.map(s =>
            notifyUser({
              userId: s.get('parentId'),
              schoolId: bus.schoolId,
              title: 'Bus running late',
              body: `Bus ${bus.busNumber} on ${route.name} is delayed by ~${overrun} min.`,
              type: 'delay',
              data: { busId: busDoc.id, delay: String(overrun) },
            }),
          ),
        );
      }),
    );
  });

/* ------------------------------------------------------------------ */
/* 6. Daily attendance reset / seed                                    */
/* ------------------------------------------------------------------ */

export const scheduledAttendanceReset = functions.pubsub
  .schedule('0 0 * * *')
  .timeZone(TZ)
  .onRun(async () => {
    const today = istDateKey();
    const students = await db.collection('students').get();
    let batch = db.batch();
    let ops = 0;

    for (const s of students.docs) {
      const data = s.data();
      const ref = db
        .collection('attendance')
        .doc(today)
        .collection('records')
        .doc(s.id);
      batch.set(
        ref,
        {
          studentId: s.id,
          busId: data.busId ?? '',
          routeId: data.routeId ?? '',
          driverId: '',
          schoolId: data.schoolId ?? '',
          morningPickup: 'pending',
          morningPickupTime: null,
          eveningDrop: 'pending',
          eveningDropTime: null,
          markedBy: 'system',
          date: today,
        },
        { merge: true },
      );
      ops++;
      if (ops === 450) {
        await batch.commit();
        batch = db.batch();
        ops = 0;
      }
    }
    if (ops > 0) {
      await batch.commit();
    }
    functions.logger.info(`Seeded pending attendance for ${students.size} students on ${today}`);
  });
