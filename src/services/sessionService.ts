import {
  Timestamp,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type {
  AttendanceRecord,
  AttendanceStatus,
  ClassId,
  ClassSession,
  ProSessionPreview,
  TargetClassId,
} from '../types';
import { formatDateTimeID } from '../utils/format';
import { createNotification } from './notificationService';

export function isSessionDone(session: Pick<ClassSession, 'sessionDate' | 'isCompleted'>): boolean {
  if (session.isCompleted) return true;
  const ms = session.sessionDate?.toMillis?.() ?? 0;
  return ms > 0 && ms <= Date.now();
}

export async function toggleSessionCompleted(
  session: ClassSession,
  isCompleted: boolean
): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'sessions', session.id), { isCompleted }, { merge: true });
  if (session.isProOnly) {
    batch.set(doc(db, 'pro_session_previews', session.id), { isCompleted }, { merge: true });
  }
  await batch.commit();
}

export function subscribeSessionById(
  sessionId: string,
  onChange: (session: ClassSession | null) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'sessions', sessionId),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange({ id: snap.id, ...(snap.data() as Omit<ClassSession, 'id'>) });
    },
    (err) => {
      console.warn('Session detail listener warning:', err.message);
      onChange(null);
    }
  );
}

export async function saveSession(
  input: {
    id?: string;
    classId: TargetClassId;
    title: string;
    spoilerText: string;
    sessionDate: Date;
    isProOnly: boolean;
    isCompleted?: boolean;
  },
  sendNotif = true
): Promise<string> {
  const sessionRef = input.id ? doc(db, 'sessions', input.id) : doc(collection(db, 'sessions'));
  const previewRef = doc(db, 'pro_session_previews', sessionRef.id);
  const tsDate = Timestamp.fromDate(input.sessionDate);

  const batch = writeBatch(db);
  const createdPayload = input.id ? {} : { createdAt: serverTimestamp() };

  batch.set(
    sessionRef,
    {
      classId: input.classId,
      title: input.title.trim(),
      spoilerText: input.spoilerText.trim(),
      sessionDate: tsDate,
      isProOnly: input.isProOnly,
      isCompleted: Boolean(input.isCompleted),
      ...createdPayload,
    },
    { merge: true }
  );

  if (input.isProOnly) {
    // Sanitized preview for Free users (NO spoilerText)
    batch.set(
      previewRef,
      {
        classId: input.classId,
        title: input.title.trim(),
        sessionDate: tsDate,
        isProOnly: true,
        isCompleted: Boolean(input.isCompleted),
        ...createdPayload,
      },
      { merge: true }
    );
  } else if (input.id) {
    batch.delete(previewRef);
  }

  await batch.commit();

  if (sendNotif && !input.id) {
    await createNotification({
      targetClassId: input.classId,
      title: input.isProOnly ? 'Jadwal Kelas Tambahan Pro Baru!' : 'Jadwal Sesi & Spoiler Baru!',
      message: `${input.title.trim()} dijadwalkan pada ${formatDateTimeID(input.sessionDate)}. Cek spoiler materinya sekarang!`,
      type: input.isProOnly ? 'pro' : 'schedule',
    });
  }

  return sessionRef.id;
}

export async function deleteSession(sessionId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'sessions', sessionId));
  batch.delete(doc(db, 'pro_session_previews', sessionId));
  await batch.commit();
}

export function subscribeAllSessionsAdmin(
  onChange: (sessions: ClassSession[]) => void
): Unsubscribe {
  const q = query(collection(db, 'sessions'), orderBy('sessionDate', 'desc'));
  return onSnapshot(q, (snap) => {
    onChange(
      snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ClassSession, 'id'>),
      }))
    );
  });
}

/**
 * Student regular class sessions listener (always permitted for approved student)
 */
export function subscribeStudentRegularSessions(
  classId: ClassId,
  onChange: (sessions: ClassSession[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'sessions'),
    where('classId', 'in', [classId, 'all']),
    where('isProOnly', '==', false),
    orderBy('sessionDate', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ClassSession, 'id'>),
        }))
      );
    },
    (err) => {
      console.warn('Regular sessions listener warning:', err.message);
      onChange([]);
    }
  );
}

/**
 * Active Pro student Pro-only sessions listener (full spoiler included)
 */
export function subscribeStudentProSessions(
  classId: ClassId,
  onChange: (sessions: ClassSession[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'sessions'),
    where('classId', 'in', [classId, 'all']),
    where('isProOnly', '==', true),
    orderBy('sessionDate', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ClassSession, 'id'>),
        }))
      );
    },
    (err) => {
      console.warn('Pro sessions listener warning:', err.message);
      onChange([]);
    }
  );
}

/**
 * Free student locked Pro session preview cards (NO spoilerText)
 */
export function subscribeProSessionPreviews(
  classId: ClassId,
  onChange: (previews: ProSessionPreview[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'pro_session_previews'),
    where('classId', 'in', [classId, 'all']),
    orderBy('sessionDate', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ProSessionPreview, 'id'>),
        }))
      );
    },
    (err) => {
      console.warn('Pro session previews warning:', err.message);
      onChange([]);
    }
  );
}

/**
 * Deterministic ID `${sessionId}_${uid}` guarantees atomic upserts with zero duplicates.
 */
export async function recordAttendance(input: {
  sessionId: string;
  classId: TargetClassId;
  uid: string;
  status: AttendanceStatus;
}): Promise<void> {
  const attendanceId = `${input.sessionId}_${input.uid}`;
  await setDoc(
    doc(db, 'attendances', attendanceId),
    {
      sessionId: input.sessionId,
      classId: input.classId,
      uid: input.uid,
      status: input.status,
      recordedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export function subscribeSessionAttendances(
  sessionId: string,
  onChange: (records: Record<string, AttendanceRecord>) => void
): Unsubscribe {
  const q = query(collection(db, 'attendances'), where('sessionId', '==', sessionId));
  return onSnapshot(q, (snap) => {
    const map: Record<string, AttendanceRecord> = {};
    for (const d of snap.docs) {
      const data = d.data() as Omit<AttendanceRecord, 'id'>;
      map[data.uid] = { id: d.id, ...data };
    }
    onChange(map);
  });
}

export function subscribeAllAttendancesAdmin(
  onChange: (records: AttendanceRecord[]) => void
): Unsubscribe {
  return onSnapshot(collection(db, 'attendances'), (snap) => {
    onChange(
      snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AttendanceRecord, 'id'>),
      }))
    );
  });
}

export function subscribeStudentAttendances(
  uid: string,
  onChange: (records: AttendanceRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'attendances'),
    where('uid', '==', uid),
    orderBy('recordedAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AttendanceRecord, 'id'>),
        }))
      );
    },
    (err) => {
      console.warn('Student attendances listener warning:', err.message);
      onChange([]);
    }
  );
}

export interface AttendanceStats {
  totalSessions: number;
  hadirCount: number;
  izinCount: number;
  sakitCount: number;
  alphaCount: number;
  percentage: number;
}

/**
 * Formula from PRD 3.2: (Total Hadir / Total Sesi Kelas) * 100%
 */
export function calculateAttendanceStats(
  relevantSessions: ClassSession[],
  attendances: AttendanceRecord[]
): AttendanceStats {
  const sessionIds = new Set(relevantSessions.map((s) => s.id));
  const relevantRecords = attendances.filter((a) => sessionIds.has(a.sessionId));

  let hadirCount = 0;
  let izinCount = 0;
  let sakitCount = 0;
  let alphaCount = 0;

  for (const r of relevantRecords) {
    if (r.status === 'hadir') hadirCount += 1;
    else if (r.status === 'izin') izinCount += 1;
    else if (r.status === 'sakit') sakitCount += 1;
    else if (r.status === 'alpha') alphaCount += 1;
  }

  const totalSessions = relevantSessions.length;
  const percentage =
    totalSessions > 0 ? Math.min(100, Math.round((hadirCount / totalSessions) * 100)) : 0;

  return {
    totalSessions,
    hadirCount,
    izinCount,
    sakitCount,
    alphaCount,
    percentage,
  };
}
