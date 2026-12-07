import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { pickAvatarColor } from '../constants/classes';
import { db, storage } from '../lib/firebase';
import type {
  Assignment,
  ClassId,
  PodiumEntry,
  Submission,
  SubmissionType,
  UserProfile,
} from '../types';
import { formatDateTimeID } from '../utils/format';
import { createNotification } from './notificationService';

export async function createAssignment(input: {
  classId: ClassId;
  sessionId?: string;
  title: string;
  description: string;
  submissionType: SubmissionType;
  deadline: Date;
}): Promise<string> {
  const docRef = await addDoc(collection(db, 'assignments'), {
    classId: input.classId,
    sessionId: (input.sessionId || '').trim(),
    title: input.title.trim(),
    description: input.description.trim(),
    submissionType: input.submissionType,
    deadline: Timestamp.fromDate(input.deadline),
    createdAt: serverTimestamp(),
  });

  await createNotification({
    targetClassId: input.classId,
    title: 'Tugas Baru Telah Dibuka! 📝',
    message: `"${input.title.trim()}" — tenggat ${formatDateTimeID(input.deadline)}. Kumpulkan cepat untuk raih Podium #1!`,
    type: 'task',
  });

  return docRef.id;
}

export async function deleteAssignment(assignmentId: string): Promise<void> {
  await deleteDoc(doc(db, 'assignments', assignmentId));
}

export function subscribeAllAssignmentsAdmin(
  onChange: (items: Assignment[]) => void
): Unsubscribe {
  const q = query(collection(db, 'assignments'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    onChange(
      snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Assignment, 'id'>),
      }))
    );
  });
}

export function subscribeStudentAssignments(
  classId: ClassId,
  onChange: (items: Assignment[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'assignments'),
    where('classId', '==', classId),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Assignment, 'id'>),
        }))
      );
    },
    (err) => {
      console.warn('Student assignments listener warning:', err.message);
      onChange([]);
    }
  );
}

export function subscribeAssignmentById(
  assignmentId: string,
  onChange: (item: Assignment | null) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'assignments', assignmentId),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange({ id: snap.id, ...(snap.data() as Omit<Assignment, 'id'>) });
    },
    (err) => {
      console.warn('Assignment detail listener warning:', err.message);
      onChange(null);
    }
  );
}

/**
 * Student submits an assignment.
 * Atomically writes:
 *  1) submissions/{assignmentId}_{uid} (full content - strictly private to owner & admin)
 *  2) podium_entries/{assignmentId}_{uid} (sanitized classmate podium card - ZERO content)
 */
export async function submitStudentAssignment(input: {
  assignmentId: string;
  classId: ClassId;
  user: UserProfile;
  isProActive: boolean;
  content: string;
  file?: File | null;
}): Promise<void> {
  let finalContent = input.content.trim();
  let fileName: string | undefined;

  if (input.file) {
    fileName = input.file.name;
    const safeFileName = input.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `submissions/${input.assignmentId}/${input.user.uid}/${Date.now()}_${safeFileName}`;
    try {
      const storageRef = ref(storage, storagePath);
      const uploadSnap = await uploadBytes(storageRef, input.file);
      finalContent = await getDownloadURL(uploadSnap.ref);
    } catch {
      // Graceful fallback for small image attachments when Storage bucket is not yet provisioned
      if (input.file.type.startsWith('image/') && input.file.size <= 450 * 1024) {
        finalContent = await fileToDataUrl(input.file);
      } else {
        throw new Error(
          'Gagal mengunggah file ke Firebase Storage (pastikan Storage aktif atau gunakan gambar <= 450KB / link Google Drive).'
        );
      }
    }
  }

  if (!finalContent) {
    throw new Error('Isi jawaban atau lampiran tugas tidak boleh kosong.');
  }

  const submissionId = `${input.assignmentId}_${input.user.uid}`;
  const subRef = doc(db, 'submissions', submissionId);
  const podiumRef = doc(db, 'podium_entries', submissionId);

  const existing = await getDoc(subRef);
  const prevCount = existing.exists()
    ? typeof existing.data().submissionCount === 'number'
      ? existing.data().submissionCount
      : 1
    : 0;
  const nextSubmissionCount = prevCount + 1;

  // Always overwrite submittedAt with latest serverTimestamp() so updating a submission
  // resets the student's podium rank according to their newest submit timestamp.
  const latestSubmittedAt = serverTimestamp();
  const avatarColor = input.user.avatarColor || pickAvatarColor(input.user.fullName);

  const batch = writeBatch(db);

  batch.set(
    subRef,
    {
      assignmentId: input.assignmentId,
      classId: input.classId,
      uid: input.user.uid,
      studentName: input.user.fullName,
      avatarColor,
      avatarUrl: input.user.avatarUrl || '',
      isProSnapshot: input.isProActive,
      content: finalContent,
      ...(fileName ? { fileName } : {}),
      submissionCount: nextSubmissionCount,
      submittedAt: latestSubmittedAt,
    },
    { merge: true }
  );

  // Strictly NO 'content' field in podium_entries
  batch.set(
    podiumRef,
    {
      assignmentId: input.assignmentId,
      classId: input.classId,
      uid: input.user.uid,
      studentName: input.user.fullName,
      avatarColor,
      avatarUrl: input.user.avatarUrl || '',
      isProSnapshot: input.isProActive,
      submissionCount: nextSubmissionCount,
      submittedAt: latestSubmittedAt,
    },
    { merge: true }
  );

  await batch.commit();
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file lokal.'));
    reader.readAsDataURL(file);
  });
}

export function subscribeOwnSubmission(
  assignmentId: string,
  uid: string,
  onChange: (submission: Submission | null) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'submissions', `${assignmentId}_${uid}`),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange({ id: snap.id, ...(snap.data() as Omit<Submission, 'id'>) });
    },
    (err) => {
      console.warn('Own submission listener warning:', err.message);
      onChange(null);
    }
  );
}

export function subscribeOwnAllSubmissions(
  uid: string,
  onChange: (items: Submission[]) => void
): Unsubscribe {
  const q = query(collection(db, 'submissions'), where('uid', '==', uid));
  return onSnapshot(q, (snap) => {
    onChange(
      snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Submission, 'id'>),
      }))
    );
  });
}

/**
 * Subscribes to class-isolated Podium entries sorted fastest first (submittedAt asc).
 * Privacy guaranteed: podium_entries documents NEVER contain answer content.
 */
export function subscribeAssignmentPodium(
  assignmentId: string,
  classId: ClassId,
  onChange: (entries: PodiumEntry[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'podium_entries'),
    where('assignmentId', '==', assignmentId),
    where('classId', '==', classId),
    orderBy('submittedAt', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PodiumEntry, 'id'>),
        }))
      );
    },
    (err) => {
      console.warn('Podium listener warning:', err.message);
      onChange([]);
    }
  );
}

export function subscribeAllSubmissionsAdmin(
  onChange: (items: Submission[]) => void
): Unsubscribe {
  const q = query(collection(db, 'submissions'), orderBy('submittedAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onChange(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Submission, 'id'>),
        }))
      );
    },
    () => {
      onSnapshot(collection(db, 'submissions'), (snap) => {
        onChange(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Submission, 'id'>),
          }))
        );
      });
    }
  );
}

export async function saveMentorFeedback(
  submissionId: string,
  mentorFeedback: string
): Promise<void> {
  await updateDoc(doc(db, 'submissions', submissionId), {
    mentorFeedback: mentorFeedback.trim(),
    reviewedAt: serverTimestamp(),
  });
}

/**
 * Formula from PRD 3.3: (Tugas Dikumpulkan / Total Tugas Kelas) * 100%
 */
export function calculateDiligencePercentage(
  submittedCount: number,
  totalClassAssignments: number
): number {
  if (totalClassAssignments <= 0) return 0;
  return Math.min(100, Math.round((submittedCount / totalClassAssignments) * 100));
}
