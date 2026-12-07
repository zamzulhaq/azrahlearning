import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { ClassId, RegularMaterial, TargetClassId } from '../types';
import { createNotification } from './notificationService';

export async function saveRegularMaterial(
  input: {
    id?: string;
    title: string;
    targetClassId: TargetClassId;
    sessionId?: string;
    teaser: string;
    bodyContent: string;
    referenceUrl?: string;
    coverVariant: number;
  },
  notifyStudents = true
): Promise<string> {
  const docRef = input.id
    ? doc(db, 'regular_materials', input.id)
    : doc(collection(db, 'regular_materials'));

  await setDoc(
    docRef,
    {
      title: input.title.trim(),
      targetClassId: input.targetClassId,
      sessionId: (input.sessionId || '').trim(),
      teaser: input.teaser.trim(),
      bodyContent: input.bodyContent.trim(),
      referenceUrl: (input.referenceUrl || '').trim(),
      coverVariant: input.coverVariant,
      ...(input.id ? {} : { createdAt: serverTimestamp() }),
    },
    { merge: true }
  );

  if (notifyStudents && !input.id) {
    await createNotification({
      targetClassId: input.targetClassId,
      title: 'Materi Kelas Baru Tersedia! 📚',
      message: `"${input.title.trim()}" sudah bisa kamu baca sekarang di ruang materi kelas.`,
      type: 'schedule',
    });
  }

  return docRef.id;
}

export async function deleteRegularMaterial(materialId: string): Promise<void> {
  await deleteDoc(doc(db, 'regular_materials', materialId));
}

export function subscribeAllRegularMaterialsAdmin(
  onChange: (items: RegularMaterial[]) => void
): Unsubscribe {
  const q = query(collection(db, 'regular_materials'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onChange(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RegularMaterial, 'id'>),
        }))
      );
    },
    (err) => {
      console.warn('Admin regular materials listener warning:', err.message);
      onChange([]);
    }
  );
}

export function subscribeRegularMaterialsForStudent(
  classId: ClassId,
  onChange: (items: RegularMaterial[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'regular_materials'),
    where('targetClassId', 'in', ['all', classId]),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RegularMaterial, 'id'>),
        }))
      );
    },
    (err) => {
      console.warn('Student regular materials listener warning:', err.message);
      onChange([]);
    }
  );
}
