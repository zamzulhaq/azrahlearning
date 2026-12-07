import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { CLASS_LIST, DEFAULT_ADMIN_WHATSAPP, getClassName } from '../constants/classes';
import { db } from '../lib/firebase';
import type { AppSettings, ApprovalStatus, ClassId, UserProfile } from '../types';
import { createNotification } from './notificationService';

export function subscribeAllStudents(onChange: (students: UserProfile[]) => void): Unsubscribe {
  const q = query(
    collection(db, 'users'),
    where('role', '==', 'student'),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        ...(d.data() as UserProfile),
        uid: d.id,
      }));
      onChange(list);
    },
    () => {
      // Fallback without orderBy if index is still building
      const fallbackQ = query(collection(db, 'users'), where('role', '==', 'student'));
      onSnapshot(fallbackQ, (snap) => {
        const list = snap.docs
          .map((d) => ({ ...(d.data() as UserProfile), uid: d.id }))
          .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        onChange(list);
      });
    }
  );
}

export async function updateStudentApproval(
  student: UserProfile,
  status: ApprovalStatus
): Promise<void> {
  await updateDoc(doc(db, 'users', student.uid), {
    approvalStatus: status,
  });

  if (status === 'approved') {
    await createNotification({
      targetUid: student.uid,
      title: 'Pendaftaran Disetujui! 🎉',
      message: `Selamat bergabung di ${getClassName(student.classId)}. Akun kamu sudah aktif dan siap digunakan.`,
      type: 'system',
    });
  }
}

export async function mutateStudentClass(
  student: UserProfile,
  newClassId: ClassId
): Promise<void> {
  if (student.classId === newClassId) return;
  await updateDoc(doc(db, 'users', student.uid), {
    classId: newClassId,
  });

  await createNotification({
    targetUid: student.uid,
    title: 'Perpindahan Kelas Diperbarui',
    message: `Mentor telah memindahkan kelas kamu ke ${getClassName(newClassId)}. Jadwal dan tugas kini menyesuaikan kelas barumu.`,
    type: 'system',
  });
}

export async function updateOwnProfile(
  uid: string,
  updates: { fullName: string; phone: string }
): Promise<void> {
  await updateDoc(doc(db, 'users', uid), {
    fullName: updates.fullName.trim(),
    phone: updates.phone.trim(),
  });
}

export async function ensureDefaultClassesSeeded(): Promise<void> {
  const existing = await getDocs(collection(db, 'classes'));
  if (!existing.empty) return;

  const batch = writeBatch(db);
  for (const item of CLASS_LIST) {
    batch.set(doc(db, 'classes', item.id), {
      id: item.id,
      name: item.name,
      description: item.description,
    });
  }
  await batch.commit();
}

export function subscribeAppSettings(onChange: (settings: AppSettings) => void): Unsubscribe {
  return onSnapshot(
    doc(db, 'app_settings', 'general'),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        onChange({
          adminWhatsApp: data.adminWhatsApp || DEFAULT_ADMIN_WHATSAPP,
          adminName: data.adminName || 'Kak Azzam',
        });
      } else {
        onChange({
          adminWhatsApp: DEFAULT_ADMIN_WHATSAPP,
          adminName: 'Kak Azzam',
        });
      }
    },
    () => {
      onChange({
        adminWhatsApp: DEFAULT_ADMIN_WHATSAPP,
        adminName: 'Kak Azzam',
      });
    }
  );
}

export async function saveAppSettings(settings: AppSettings): Promise<void> {
  await setDoc(doc(db, 'app_settings', 'general'), settings, { merge: true });
}
