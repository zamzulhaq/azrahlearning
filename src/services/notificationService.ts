import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { AppNotification, ClassId, NotificationType, TargetClassId } from '../types';

export async function createNotification(input: {
  targetUid?: string | null;
  targetClassId?: TargetClassId | null;
  title: string;
  message: string;
  type: NotificationType;
}): Promise<void> {
  await addDoc(collection(db, 'notifications'), {
    targetUid: input.targetUid ?? null,
    targetClassId: input.targetClassId ?? null,
    title: input.title,
    message: input.message,
    type: input.type,
    isReadBy: [],
    createdAt: serverTimestamp(),
  });
}

/**
 * Subscribes to both direct user notifications and class/broadcast notifications,
 * merging them cleanly in descending chronological order.
 */
export function subscribeStudentNotifications(
  uid: string,
  classId: ClassId,
  onChange: (items: AppNotification[]) => void
): Unsubscribe {
  let personalItems: AppNotification[] = [];
  let classItems: AppNotification[] = [];

  const emitMerged = () => {
    const map = new Map<string, AppNotification>();
    for (const item of [...personalItems, ...classItems]) {
      map.set(item.id, item);
    }
    const merged = Array.from(map.values()).sort((a, b) => {
      const timeA = a.createdAt?.toMillis?.() ?? 0;
      const timeB = b.createdAt?.toMillis?.() ?? 0;
      return timeB - timeA;
    });
    onChange(merged.slice(0, 40));
  };

  const personalQuery = query(
    collection(db, 'notifications'),
    where('targetUid', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(25)
  );

  const classQuery = query(
    collection(db, 'notifications'),
    where('targetClassId', 'in', ['all', classId]),
    orderBy('createdAt', 'desc'),
    limit(25)
  );

  const unsub1 = onSnapshot(
    personalQuery,
    (snap) => {
      personalItems = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AppNotification, 'id'>),
      }));
      emitMerged();
    },
    (err) => {
      console.warn('Personal notifications listener warning:', err.message);
    }
  );

  const unsub2 = onSnapshot(
    classQuery,
    (snap) => {
      classItems = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AppNotification, 'id'>),
      }));
      emitMerged();
    },
    (err) => {
      console.warn('Class notifications listener warning:', err.message);
    }
  );

  return () => {
    unsub1();
    unsub2();
  };
}

export async function markNotificationRead(notifId: string, uid: string): Promise<void> {
  await updateDoc(doc(db, 'notifications', notifId), {
    isReadBy: arrayUnion(uid),
  });
}

export async function markAllNotificationsRead(
  notifs: AppNotification[],
  uid: string
): Promise<void> {
  const unread = notifs.filter((n) => !(n.isReadBy || []).includes(uid));
  if (unread.length === 0) return;

  const batch = writeBatch(db);
  for (const item of unread) {
    batch.update(doc(db, 'notifications', item.id), {
      isReadBy: arrayUnion(uid),
    });
  }
  await batch.commit();
}
