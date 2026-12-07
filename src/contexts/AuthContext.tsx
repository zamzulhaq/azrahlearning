import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { DEFAULT_ADMIN_WHATSAPP } from '../constants/classes';
import { auth, db } from '../lib/firebase';
import {
  isProMembershipActive,
  isProMembershipExpired,
  syncExpiredProMembership,
} from '../services/proService';
import { ensureDefaultClassesSeeded, subscribeAppSettings } from '../services/userService';
import type { AppSettings, ProMembership, UserProfile } from '../types';

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  proMembership: ProMembership | null;
  isProActive: boolean;
  appSettings: AppSettings;
  loading: boolean;
  profileMissing: boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [proMembership, setProMembership] = useState<ProMembership | null>(null);
  const [appSettings, setAppSettings] = useState<AppSettings>({
    adminWhatsApp: DEFAULT_ADMIN_WHATSAPP,
    adminName: 'Kak Azzam',
  });
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  // Global app settings listener
  useEffect(() => {
    const unsub = subscribeAppSettings(setAppSettings);
    return () => unsub();
  }, []);

  // Periodic timer so auto-expiry reacts live even without page reload
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowTick(Date.now());
    }, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  // Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthReady(true);
      if (!fbUser) {
        setProfile(null);
        setProMembership(null);
        setProfileReady(true);
      } else {
        setProfileReady(false);
      }
    });
    return () => unsub();
  }, []);

  // Live users/{uid} & pro_memberships/{uid} snapshots
  useEffect(() => {
    if (!firebaseUser) return;

    const uid = firebaseUser.uid;
    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const data = { ...(snap.data() as UserProfile), uid: snap.id };
          setProfile(data);
          if (data.role === 'admin') {
            ensureDefaultClassesSeeded().catch(() => {});
          }
        } else {
          setProfile(null);
        }
        setProfileReady(true);
      },
      (err) => {
        console.error('Error loading user profile:', err);
        setProfile(null);
        setProfileReady(true);
      }
    );

    const unsubPro = onSnapshot(
      doc(db, 'pro_memberships', uid),
      (snap) => {
        if (snap.exists()) {
          const data = { ...(snap.data() as ProMembership), uid: snap.id };
          setProMembership(data);
          if (isProMembershipExpired(data)) {
            syncExpiredProMembership(uid, data).catch(() => {});
          }
        } else {
          setProMembership(null);
        }
      },
      () => {
        setProMembership(null);
      }
    );

    return () => {
      unsubProfile();
      unsubPro();
    };
  }, [firebaseUser]);

  // Also trigger auto-expire cleanup whenever the periodic clock crosses proExpiresAt
  useEffect(() => {
    if (firebaseUser && proMembership && isProMembershipExpired(proMembership)) {
      syncExpiredProMembership(firebaseUser.uid, proMembership).catch(() => {});
    }
  }, [firebaseUser, proMembership, nowTick]);

  const isProActive = useMemo(() => {
    void nowTick;
    return isProMembershipActive(proMembership);
  }, [proMembership, nowTick]);

  const loading = !authReady || (Boolean(firebaseUser) && !profileReady);
  const profileMissing = Boolean(firebaseUser) && profileReady && !profile;

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        proMembership,
        isProActive,
        appSettings,
        loading,
        profileMissing,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
