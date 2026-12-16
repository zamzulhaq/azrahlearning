import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { pickAvatarColor } from '../constants/classes';
import { auth, db, withSecondaryAuth } from '../lib/firebase';
import type { ClassId, MajorId, UserProfile } from '../types';
import { createNotification } from './notificationService';

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: string }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau password tidak sesuai. Silakan periksa kembali.';
    case 'auth/email-already-in-use':
      return 'Email ini sudah terdaftar. Silakan masuk atau gunakan email lain.';
    case 'auth/weak-password':
      return 'Password terlalu lemah. Gunakan minimal 6 karakter.';
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.';
    case 'auth/requires-recent-login':
      return 'Demi keamanan, silakan masukkan password saat ini untuk verifikasi.';
    case 'auth/network-request-failed':
      return 'Koneksi internet bermasalah. Pastikan perangkat Anda terhubung.';
    default:
      return error instanceof Error ? error.message : 'Terjadi kesalahan autentikasi.';
  }
}

export async function loginWithEmail(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
}

export async function logoutCurrentUser(): Promise<void> {
  await signOut(auth);
}

/**
 * Self-registration flow: creates student account with approvalStatus: 'pending'.
 * Student stays on PendingApprovalPage until Admin approves.
 */
export async function selfRegisterStudent(input: {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  classId: ClassId;
  majorId?: MajorId | null;
}): Promise<void> {
  const cleanEmail = input.email.trim().toLowerCase();
  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, input.password);
  const uid = cred.user.uid;
  const cleanName = input.fullName.trim();

  await setDoc(doc(db, 'users', uid), {
    uid,
    email: cleanEmail,
    fullName: cleanName,
    phone: input.phone.trim(),
    classId: input.classId,
    majorId: input.majorId ?? null,
    role: 'student',
    approvalStatus: 'pending',
    mustChangePassword: false,
    avatarUrl: '',
    avatarColor: pickAvatarColor(cleanName),
    createdAt: serverTimestamp(),
  });

  await setDoc(doc(db, 'pro_memberships', uid), {
    uid,
    isPro: false,
    planType: 'none',
    proStartedAt: null,
    proExpiresAt: null,
    updatedByAdminAt: serverTimestamp(),
  });
}

/**
 * Mandatory password change flow for Admin-created or Reset-triggered accounts,
 * as well as voluntary password changes from Profile settings.
 */
export async function changeOwnPassword(params: {
  currentPassword?: string;
  newPassword: string;
  clearMustChangeFlag?: boolean;
}): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.email) {
    throw new Error('Sesi login tidak ditemukan. Silakan masuk ulang.');
  }

  if (params.currentPassword && params.currentPassword.length > 0) {
    const credential = EmailAuthProvider.credential(currentUser.email, params.currentPassword);
    try {
      await reauthenticateWithCredential(currentUser, credential);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        throw new Error(
          'Kata sandi sementara/saat ini tidak cocok. Pastikan huruf besar-kecil benar (contoh: Azrah123!) dan tanpa spasi.'
        );
      }
      throw err;
    }
  }

  await updatePassword(currentUser, params.newPassword);

  if (params.clearMustChangeFlag) {
    await updateDoc(doc(db, 'users', currentUser.uid), {
      mustChangePassword: false,
    });
  }
}

/**
 * Admin pre-created account flow using a Secondary Firebase App instance
 * so the Admin stays logged in seamlessly while creating the student account.
 */
export async function adminCreateStudentAccount(input: {
  fullName: string;
  email: string;
  phone: string;
  classId: ClassId;
  defaultPassword: string;
}): Promise<{ uid: string }> {
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanName = input.fullName.trim();

  const newUid = await withSecondaryAuth(async (secondaryAuth) => {
    const cred = await createUserWithEmailAndPassword(
      secondaryAuth,
      cleanEmail,
      input.defaultPassword
    );
    return cred.user.uid;
  });

  // Primary db instance is still authenticated as Admin!
  await setDoc(doc(db, 'users', newUid), {
    uid: newUid,
    email: cleanEmail,
    fullName: cleanName,
    phone: input.phone.trim(),
    classId: input.classId,
    role: 'student',
    approvalStatus: 'approved',
    mustChangePassword: true,
    avatarUrl: '',
    avatarColor: pickAvatarColor(cleanName),
    createdAt: serverTimestamp(),
  });

  await setDoc(doc(db, 'pro_memberships', newUid), {
    uid: newUid,
    isPro: false,
    planType: 'none',
    proStartedAt: null,
    proExpiresAt: null,
    updatedByAdminAt: serverTimestamp(),
  });

  await createNotification({
    targetUid: newUid,
    title: 'Selamat Datang di Azrah Learning Space!',
    message:
      'Akun belajar kamu telah dibuat oleh Mentor. Silakan segera ubah password awal dan mulai eksplorasi kelasmu.',
    type: 'system',
  });

  return { uid: newUid };
}

/**
 * Admin trigger reset password:
 * Sends official Firebase password reset email AND sets mustChangePassword: true
 * so the student is prompted to secure a fresh password upon next login.
 */
export async function adminTriggerResetPassword(student: UserProfile): Promise<void> {
  await sendPasswordResetEmail(auth, student.email);
  await updateDoc(doc(db, 'users', student.uid), {
    mustChangePassword: true,
  });

  await createNotification({
    targetUid: student.uid,
    title: 'Reset Password Diaktifkan Mentor',
    message:
      'Mentor mengirimkan tautan reset password ke email kamu. Silakan cek kotak masuk/spam dan atur password baru saat masuk kembali.',
    type: 'system',
  });
}

export async function requestSelfPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}
