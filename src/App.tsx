import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { isNativeMobileApp } from './lib/platform';
import { AdminAssignmentsPage } from './pages/admin/AdminAssignmentsPage';
import { AdminMaterialsPage } from './pages/admin/AdminMaterialsPage';
import { AdminMobileFieldApp } from './pages/admin/AdminMobileFieldApp';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { AdminProManagerPage } from './pages/admin/AdminProManagerPage';
import { AdminSessionsPage } from './pages/admin/AdminSessionsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminWebLayout } from './pages/admin/AdminWebLayout';
import { AuthPage } from './pages/auth/AuthPage';
import { ForceChangePasswordPage } from './pages/auth/ForceChangePasswordPage';
import { PendingApprovalPage } from './pages/auth/PendingApprovalPage';
import {
  MobileOnboardingPage,
  hasCompletedMobileOnboarding,
} from './pages/mobile/MobileOnboardingPage';
import { LandingPage } from './pages/public/LandingPage';
import { MajorDetailPage } from './pages/public/MajorDetailPage';
import { MAJOR_LIST } from './constants/majors';
import { AssignmentDetailPage } from './pages/student/AssignmentDetailPage';
import { SessionDetailPage } from './pages/student/SessionDetailPage';
import { StudentClassPage } from './pages/student/StudentClassPage';
import { StudentHomePage } from './pages/student/StudentHomePage';
import { StudentLayout } from './pages/student/StudentLayout';
import { StudentProPage } from './pages/student/StudentProPage';
import { StudentProfilePage } from './pages/student/StudentProfilePage';
import { StudentTasksPage } from './pages/student/StudentTasksPage';

function LoadingSplash() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-light-surface px-screen-x text-center">
      <div className="h-12 w-12 animate-spin rounded-full border-4 border-light-outline border-t-reader-terracotta" />
      <h1 className="mt-lg font-display text-headline-lg text-primary">Azrah Learning Space</h1>
      <p className="mt-xs font-caption text-caption text-light-on-surface-muted">
        Mempersiapkan ruang belajar kamu...
      </p>
    </div>
  );
}

function AppRoutes() {
  const { firebaseUser, profile, loading, profileMissing } = useAuth();
  const isNative = isNativeMobileApp();
  const [apkOnboardingDone, setApkOnboardingDone] = useState<boolean>(() =>
    hasCompletedMobileOnboarding()
  );

  if (loading) {
    return <LoadingSplash />;
  }

  // 1. Unauthenticated Platform-Aware Entry:
  //    - Native Android APK: First install shows 3-slide Welcome Onboarding -> then /auth
  //    - Web Browser: Root '/' shows Web Landing Page -> /auth
  if (!firebaseUser) {
    if (isNative) {
      if (!apkOnboardingDone) {
        return (
          <Routes>
            <Route
              path="/welcome"
              element={<MobileOnboardingPage onComplete={() => setApkOnboardingDone(true)} />}
            />
            <Route path="/auth" element={<AuthPage />} />
            <Route
              path="*"
              element={<MobileOnboardingPage onComplete={() => setApkOnboardingDone(true)} />}
            />
          </Routes>
        );
      }

      return (
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route
            path="/welcome"
            element={<MobileOnboardingPage onComplete={() => setApkOnboardingDone(true)} />}
          />
          <Route path="*" element={<Navigate to="/auth" replace />} />
        </Routes>
      );
    }

    return (
      <Routes>
        <Route path="/" element={<LandingPage />} />
        {MAJOR_LIST.map((major) => (
          <Route
            key={major.id}
            path={major.route}
            element={<MajorDetailPage majorId={major.id} />}
          />
        ))}
        <Route path="/auth" element={<AuthPage />} />
        <Route
          path="/welcome"
          element={<MobileOnboardingPage onComplete={() => setApkOnboardingDone(true)} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  // 2. Profile missing or Student pending/rejected approval -> Waiting Room
  if (profileMissing || !profile) {
    return <PendingApprovalPage />;
  }

  if (profile.role === 'student' && profile.approvalStatus !== 'approved') {
    return <PendingApprovalPage />;
  }

  // 3. Mandatory first-login / reset password change gate
  if (profile.mustChangePassword) {
    return <ForceChangePasswordPage />;
  }

  // 4. Admin Role Routing: Native APK -> Field Mentoring Mode; Web Browser -> Master Dashboard
  if (profile.role === 'admin') {
    if (isNativeMobileApp()) {
      return <AdminMobileFieldApp />;
    }

    return (
      <Routes>
        <Route path="/admin" element={<AdminWebLayout />}>
          <Route index element={<AdminOverviewPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="sessions" element={<AdminSessionsPage />} />
          <Route path="assignments" element={<AdminAssignmentsPage />} />
          <Route path="materials" element={<AdminMaterialsPage />} />
          <Route path="pro" element={<AdminProManagerPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    );
  }

  // 5. Student Role Routing: 100% Identical on Web Browser & Android APK
  return (
    <Routes>
      <Route path="/student" element={<StudentLayout />}>
        <Route index element={<StudentHomePage />} />
        <Route path="kelas" element={<StudentClassPage />} />
        <Route path="kelas/:sessionId" element={<SessionDetailPage />} />
        <Route path="tasks" element={<StudentTasksPage />} />
        <Route path="tasks/:assignmentId" element={<AssignmentDetailPage />} />
        <Route path="pro" element={<StudentProPage />} />
        <Route path="profile" element={<StudentProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/student" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
