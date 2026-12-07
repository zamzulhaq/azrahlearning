import { deleteApp, getApps, initializeApp, type FirebaseOptions } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

export const firebaseConfig: FirebaseOptions = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

/**
 * Creates a temporary secondary Firebase App instance so Admin can create
 * pre-registered student accounts without logging out the current Admin session.
 */
export async function withSecondaryAuth<T>(
  runner: (secondaryAuth: ReturnType<typeof getAuth>) => Promise<T>
): Promise<T> {
  const uniqueName = `azrah-secondary-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const secondaryApp = initializeApp(firebaseConfig, uniqueName);
  const secondaryAuth = getAuth(secondaryApp);
  try {
    return await runner(secondaryAuth);
  } finally {
    try {
      await secondaryAuth.signOut();
    } catch {
      // Ignore cleanup signOut errors
    }
    await deleteApp(secondaryApp);
  }
}
