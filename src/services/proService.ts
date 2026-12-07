import {
  Timestamp,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type {
  ClassId,
  ProCatalogItem,
  ProMaterial,
  ProMaterialCategory,
  ProMembership,
  ProPlanType,
  TargetClassId,
} from '../types';
import { createNotification } from './notificationService';

export function isProMembershipActive(membership?: ProMembership | null): boolean {
  if (!membership || !membership.isPro || !membership.proExpiresAt) return false;
  return membership.proExpiresAt.toMillis() > Date.now();
}

export function isProMembershipExpired(membership?: ProMembership | null): boolean {
  if (!membership || !membership.isPro || !membership.proExpiresAt) return false;
  return membership.proExpiresAt.toMillis() <= Date.now();
}

export function getProRemainingText(membership?: ProMembership | null): string {
  if (!membership || !membership.isPro || !membership.proExpiresAt) return 'Paket Free';
  const diffMs = membership.proExpiresAt.toMillis() - Date.now();
  if (diffMs <= 0) return 'Masa Pro Kedaluwarsa';

  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (days >= 1) {
    return `Sisa ${days} hari ${hours} jam`;
  }
  const mins = Math.max(1, Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60)));
  if (hours >= 1) {
    return `Sisa ${hours} jam ${mins} mnt`;
  }
  return `Sisa ${mins} menit`;
}

export function getProPlanLabel(planType?: ProPlanType): string {
  switch (planType) {
    case 'trial_7d':
      return 'Trial 7 Hari';
    case 'monthly_30d':
      return 'Paket 1 Bulan (30 Hari)';
    default:
      return 'Free';
  }
}

/**
 * Auto-downgrades an expired membership record safely (allowed by Firestore rules).
 */
export async function syncExpiredProMembership(
  uid: string,
  membership?: ProMembership | null
): Promise<boolean> {
  if (!isProMembershipExpired(membership)) return false;
  try {
    await updateDoc(doc(db, 'pro_memberships', uid), {
      isPro: false,
      planType: 'none',
    });
    return true;
  } catch (err) {
    console.warn('Auto-expire Pro sync skipped:', err);
    return false;
  }
}

export function subscribeAllProMemberships(
  onChange: (map: Record<string, ProMembership>) => void
): Unsubscribe {
  return onSnapshot(collection(db, 'pro_memberships'), (snap) => {
    const map: Record<string, ProMembership> = {};
    for (const d of snap.docs) {
      map[d.id] = { ...(d.data() as ProMembership), uid: d.id };
    }
    onChange(map);
  });
}

/**
 * Admin Action: "Mulai Pro" (Trial 7 Hari / 1 Bulan 30 Hari)
 */
export async function startProMembership(
  uid: string,
  studentName: string,
  planType: 'trial_7d' | 'monthly_30d'
): Promise<void> {
  const days = planType === 'trial_7d' ? 7 : 30;
  const nowMs = Date.now();
  const startTs = Timestamp.fromMillis(nowMs);
  const expireTs = Timestamp.fromMillis(nowMs + days * 24 * 60 * 60 * 1000);

  await setDoc(
    doc(db, 'pro_memberships', uid),
    {
      uid,
      isPro: true,
      planType,
      proStartedAt: startTs,
      proExpiresAt: expireTs,
      updatedByAdminAt: serverTimestamp(),
    },
    { merge: true }
  );

  await createNotification({
    targetUid: uid,
    title: 'Akun Pro Aktif! ✨',
    message: `Selamat ${studentName}! Paket ${getProPlanLabel(planType)} telah diaktifkan oleh Mentor. Nikmati akses Editorial Reader, rekaman kelas, kelas tambahan Pro, dan bingkai avatar pelangi!`,
    type: 'pro',
  });
}

/**
 * Admin Action: "Lepas Paksa Pro" (Immediate revoke)
 */
export async function revokeProMembership(uid: string, studentName: string): Promise<void> {
  await setDoc(
    doc(db, 'pro_memberships', uid),
    {
      uid,
      isPro: false,
      planType: 'none',
      proExpiresAt: Timestamp.now(),
      updatedByAdminAt: serverTimestamp(),
    },
    { merge: true }
  );

  await createNotification({
    targetUid: uid,
    title: 'Status Pro Dinonaktifkan',
    message: `Halo ${studentName}, status keanggotaan Pro kamu saat ini telah dihentikan oleh Admin dan kembali ke paket Free.`,
    type: 'pro',
  });
}

/**
 * Admin CRUD for Pro Materials (atomically syncs pro_materials & sanitized pro_catalog)
 */
export async function saveProMaterial(
  input: {
    id?: string;
    title: string;
    category: ProMaterialCategory;
    targetClassId: TargetClassId;
    sessionId?: string;
    teaser: string;
    coverVariant: number;
    markdownContent?: string;
    driveEmbedUrl?: string;
  },
  notifyStudents = false
): Promise<string> {
  const materialRef = input.id
    ? doc(db, 'pro_materials', input.id)
    : doc(collection(db, 'pro_materials'));
  const catalogRef = doc(db, 'pro_catalog', materialRef.id);

  const batch = writeBatch(db);
  const timestampPayload = input.id ? {} : { createdAt: serverTimestamp() };
  const cleanSessionId = (input.sessionId || '').trim();

  batch.set(
    materialRef,
    {
      title: input.title.trim(),
      category: input.category,
      targetClassId: input.targetClassId,
      sessionId: cleanSessionId,
      teaser: input.teaser.trim(),
      coverVariant: input.coverVariant,
      markdownContent: input.category === 'markdown_prompt' ? (input.markdownContent || '') : '',
      driveEmbedUrl: input.category === 'drive_video' ? (input.driveEmbedUrl || '').trim() : '',
      ...timestampPayload,
    },
    { merge: true }
  );

  // Sanitized preview for Free users (NO markdownContent and NO driveEmbedUrl!)
  batch.set(
    catalogRef,
    {
      title: input.title.trim(),
      category: input.category,
      targetClassId: input.targetClassId,
      sessionId: cleanSessionId,
      teaser: input.teaser.trim(),
      coverVariant: input.coverVariant,
      ...timestampPayload,
    },
    { merge: true }
  );

  await batch.commit();

  if (notifyStudents && !input.id) {
    await createNotification({
      targetClassId: input.targetClassId,
      title:
        input.category === 'markdown_prompt'
          ? 'Materi Prompt Pro Baru Tersedia'
          : 'Rekaman Kelas Pro Baru Tersedia',
      message: `"${input.title.trim()}" kini tersedia di Perpustakaan Pro Azrah Learning Space.`,
      type: 'pro',
    });
  }

  return materialRef.id;
}

export async function deleteProMaterial(materialId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'pro_materials', materialId));
  batch.delete(doc(db, 'pro_catalog', materialId));
  await batch.commit();
}

export function subscribeAllProMaterialsAdmin(
  onChange: (items: ProMaterial[]) => void
): Unsubscribe {
  const q = query(collection(db, 'pro_materials'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    onChange(
      snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ProMaterial, 'id'>),
      }))
    );
  });
}

/**
 * Active Pro Student listener (reads full content from pro_materials)
 */
export function subscribeProMaterialsForStudent(
  classId: ClassId,
  onChange: (items: ProMaterial[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'pro_materials'),
    where('targetClassId', 'in', ['all', classId]),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ProMaterial, 'id'>),
        }))
      );
    },
    (err) => {
      console.warn('Pro materials subscription warning:', err.message);
      onChange([]);
    }
  );
}

/**
 * Free Student listener (reads sanitized locked teaser cards from pro_catalog only)
 */
export function subscribeProCatalogForStudent(
  classId: ClassId,
  onChange: (items: ProCatalogItem[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'pro_catalog'),
    where('targetClassId', 'in', ['all', classId]),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ProCatalogItem, 'id'>),
        }))
      );
    },
    (err) => {
      console.warn('Pro catalog subscription warning:', err.message);
      onChange([]);
    }
  );
}
