import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { ClassSession, RsvpStatus, SessionRsvp, TargetClassId } from '../types';

export interface ActiveRsvpReminder {
  sessionId: string;
  sessionTitle: string;
  phase: 'h1' | 'soon';
  timeLabel: string;
  message: string;
}

export function isSessionUpcoming(session?: ClassSession | null): boolean {
  if (!session?.sessionDate) return false;
  return session.sessionDate.toMillis() > Date.now();
}

export function formatSessionClockID(session: ClassSession): string {
  const date = session.sessionDate.toDate();
  const timeStr = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);

  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (sameDay) {
    return `hari ini pukul ${timeStr}`;
  }
  const dayStr = new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);
  return `${dayStr} pukul ${timeStr}`;
}

/**
 * Deterministic ID `${sessionId}_${uid}` allows students to freely toggle RSVP
 * between 'attending' and 'excused' before the session starts.
 */
export async function saveSessionRsvp(input: {
  sessionId: string;
  classId: TargetClassId;
  uid: string;
  studentName: string;
  status: RsvpStatus;
  excuseNote?: string;
}): Promise<void> {
  const rsvpId = `${input.sessionId}_${input.uid}`;
  await setDoc(
    doc(db, 'session_rsvps', rsvpId),
    {
      sessionId: input.sessionId,
      classId: input.classId,
      uid: input.uid,
      studentName: input.studentName,
      status: input.status,
      excuseNote: input.status === 'excused' ? (input.excuseNote || '').trim() : '',
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

/**
 * Subscribes to all RSVPs belonging to the logged-in student, indexed by sessionId.
 */
export function subscribeStudentRsvps(
  uid: string,
  onChange: (mapBySessionId: Record<string, SessionRsvp>) => void
): Unsubscribe {
  const q = query(collection(db, 'session_rsvps'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const map: Record<string, SessionRsvp> = {};
      for (const d of snap.docs) {
        const data = d.data() as Omit<SessionRsvp, 'id'>;
        map[data.sessionId] = { id: d.id, ...data };
      }
      onChange(map);
    },
    (err) => {
      console.warn('Student RSVPs listener warning:', err.message);
      onChange({});
    }
  );
}

/**
 * Admin listener: RSVPs for a specific session, indexed by student uid.
 */
export function subscribeSessionRsvpsAdmin(
  sessionId: string,
  onChange: (mapByUid: Record<string, SessionRsvp>) => void
): Unsubscribe {
  const q = query(collection(db, 'session_rsvps'), where('sessionId', '==', sessionId));
  return onSnapshot(
    q,
    (snap) => {
      const map: Record<string, SessionRsvp> = {};
      for (const d of snap.docs) {
        const data = d.data() as Omit<SessionRsvp, 'id'>;
        map[data.uid] = { id: d.id, ...data };
      }
      onChange(map);
    },
    (err) => {
      console.warn('Admin session RSVPs listener warning:', err.message);
      onChange({});
    }
  );
}

/**
 * Admin listener: all RSVPs across sessions for list overview badges.
 */
export function subscribeAllRsvpsAdmin(
  onChange: (items: SessionRsvp[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'session_rsvps'),
    (snap) => {
      onChange(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SessionRsvp, 'id'>),
        }))
      );
    },
    (err) => {
      console.warn('Admin all RSVPs listener warning:', err.message);
      onChange([]);
    }
  );
}

/**
 * Computes active H-1 (<24h) and Soon (<60m) reminders for upcoming sessions where
 * the student has RSVP status === 'attending'.
 */
export function computeUpcomingAttendingReminders(
  sessions: ClassSession[],
  rsvpMap: Record<string, SessionRsvp>
): ActiveRsvpReminder[] {
  const nowMs = Date.now();
  const H24 = 24 * 60 * 60 * 1000;
  const M60 = 60 * 60 * 1000;
  const reminders: ActiveRsvpReminder[] = [];

  for (const session of sessions) {
    const rsvp = rsvpMap[session.id];
    if (!rsvp || rsvp.status !== 'attending') continue;
    const sessionMs = session.sessionDate?.toMillis?.() ?? 0;
    const diffMs = sessionMs - nowMs;

    if (diffMs > 0 && diffMs <= H24) {
      const phase: 'h1' | 'soon' = diffMs <= M60 ? 'soon' : 'h1';
      const timeLabel = formatSessionClockID(session);
      reminders.push({
        sessionId: session.id,
        sessionTitle: session.title,
        phase,
        timeLabel,
        message: `Pengingat Kelas: Sesi ${session.title} akan dimulai pada ${timeLabel}. Kamu sudah terkonfirmasi hadir!`,
      });
    }
  }

  // Sort soonest first
  return reminders.sort((a, b) => (a.phase === 'soon' ? -1 : b.phase === 'soon' ? 1 : 0));
}

/**
 * Persists a deduplicated in-app notification in `notifications` (appears in Notification Bell)
 * for each active reminder phase ('h1' or 'soon') using deterministic document IDs.
 */
export async function ensureRsvpReminderNotifications(
  uid: string,
  reminders: ActiveRsvpReminder[]
): Promise<void> {
  for (const rem of reminders) {
    const notifId = `rsvp_reminder_${rem.sessionId}_${uid}_${rem.phase}`;
    const localKey = `azrah_${notifId}`;

    try {
      if (localStorage.getItem(localKey) === '1') {
        continue;
      }
    } catch {
      // Ignore storage availability issues
    }

    try {
      const notifRef = doc(db, 'notifications', notifId);
      const snap = await getDoc(notifRef);
      if (!snap.exists()) {
        await setDoc(notifRef, {
          targetUid: uid,
          targetClassId: null,
          title:
            rem.phase === 'soon'
              ? 'Pengingat Kelas (< 1 Jam Lagi) ⏰'
              : 'Pengingat Kelas Besok (H-1) 📅',
          message: rem.message,
          type: 'schedule',
          isReadBy: [],
          createdAt: serverTimestamp(),
        });
      }
      try {
        localStorage.setItem(localKey, '1');
      } catch {
        // Ignore storage write errors
      }
    } catch (err) {
      console.warn('RSVP reminder notification skipped:', err);
    }
  }
}
