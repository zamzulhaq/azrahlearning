import React, { useState } from 'react';
import { CopyrightFooter } from '../../components/common/CopyrightFooter';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  changeOwnPassword,
  logoutCurrentUser,
  mapFirebaseAuthError,
} from '../../services/authService';

export function ForceChangePasswordPage() {
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [needsReauth, setNeedsReauth] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (needsReauth && !currentPassword) {
      showToast('Masukkan kata sandi sementara dari Admin untuk verifikasi.', 'error');
      return;
    }
    if (newPassword.length < 6) {
      showToast('Kata sandi baru minimal 6 karakter.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Konfirmasi kata sandi baru tidak cocok.', 'error');
      return;
    }
    if (needsReauth && newPassword === currentPassword) {
      showToast('Kata sandi baru harus berbeda dari kata sandi sementara.', 'error');
      return;
    }

    setSaving(true);
    try {
      await changeOwnPassword({
        currentPassword: needsReauth ? currentPassword : undefined,
        newPassword,
        clearMustChangeFlag: true,
      });
      showToast('Kata sandi berhasil diperbarui! Selamat belajar.', 'success');
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      if (code === 'auth/requires-recent-login') {
        setNeedsReauth(true);
        showToast(
          'Sesi login perlu verifikasi singkat. Masukkan kata sandi sementara dari Admin lalu simpan lagi.',
          'error'
        );
      } else {
        showToast(mapFirebaseAuthError(err), 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-between bg-light-surface text-light-on-surface">
      {/* Curved Indigo Header */}
      <header className="pt-safe relative overflow-hidden bg-reader-espresso px-screen-x pt-xl pb-xl text-on-reader-espresso">
        <div className="relative z-10 flex flex-col gap-xs">
          <span className="self-start rounded-full bg-accent-amber px-md py-xs font-caption text-caption text-primary">
            Keamanan Akun • Login Pertama
          </span>
          <h1 className="font-title text-brand-title text-on-reader-espresso">
            Buat Kata Sandi Baru
          </h1>
        </div>
        <svg
          viewBox="0 0 390 40"
          className="pointer-events-none absolute right-0 bottom-0 left-0 h-8 w-full text-light-surface"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,24 Q195,-8 390,24 L390,40 L0,40 Z" fill="currentColor" />
        </svg>
      </header>

      {/* Main Form */}
      <main className="flex flex-1 flex-col gap-section-y px-screen-x pt-lg pb-lg">
        <div className="flex items-start gap-sm rounded-card bg-light-surface-muted p-md">
          <MaterialIcon name="shield_lock" className="shrink-0 text-title-md text-primary" />
          <p className="font-caption text-caption text-pretty text-light-on-surface-muted">
            Halo <strong className="text-primary">{profile?.fullName || 'Murid'}</strong>, akunmu
            menggunakan kata sandi sementara dari Admin. Demi keamanan, buat kata sandi pribadi
            minimal 6 karakter sebelum masuk ke ruang kelas.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-md" autoComplete="off">
          {needsReauth && (
            <div className="flex flex-col gap-xs">
              <label className="font-label text-label-sm text-light-on-surface">
                Kata Sandi Sementara
              </label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Masukkan kata sandi awal dari Admin"
                  autoComplete="current-password"
                  required
                  className="w-full rounded-control border border-light-outline bg-light-surface-muted py-sm pr-11 pl-md font-body text-body-md text-light-on-surface placeholder:text-light-text-secondary focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((p) => !p)}
                  aria-label="Tampilkan kata sandi sementara"
                  className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-light-on-surface-muted hover:bg-light-surface"
                >
                  <MaterialIcon
                    name={showPwd ? 'visibility_off' : 'visibility'}
                    className="text-title-md"
                  />
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-on-surface">
              Kata Sandi Baru
            </label>
            <div className="relative">
              <input
                type={showPwd ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                autoComplete="new-password"
                required
                minLength={6}
                className="w-full rounded-control border border-light-outline bg-light-surface py-sm pr-11 pl-md font-body text-body-md text-light-on-surface placeholder:text-light-text-secondary focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPwd((p) => !p)}
                aria-label="Tampilkan kata sandi baru"
                className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-light-on-surface-muted hover:bg-light-surface-muted"
              >
                <MaterialIcon
                  name={showPwd ? 'visibility_off' : 'visibility'}
                  className="text-title-md"
                />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-on-surface">
              Konfirmasi Kata Sandi Baru
            </label>
            <input
              type={showPwd ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi kata sandi baru"
              autoComplete="new-password"
              required
              minLength={6}
              className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface placeholder:text-light-text-secondary focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-xs flex w-full items-center justify-center gap-xs rounded-full bg-primary px-lg py-md font-label text-label-md text-on-primary transition-opacity duration-state-change hover:opacity-90 disabled:opacity-60"
          >
            <MaterialIcon name="check_circle" className="text-title-md" />
            <span>{saving ? 'Menyimpan...' : 'Simpan & Masuk ke Kelas'}</span>
          </button>

          <button
            type="button"
            onClick={() => logoutCurrentUser()}
            className="flex w-full items-center justify-center gap-xs rounded-full border border-light-outline px-lg py-sm font-label text-label-sm text-light-on-surface-muted transition-colors hover:bg-light-surface-muted hover:text-primary"
          >
            <MaterialIcon name="logout" className="text-label-md" />
            <span>Keluar Akun</span>
          </button>
        </form>
      </main>

      {/* Required Copyright Footer */}
      <footer className="pb-safe px-screen-x py-lg text-center">
        <CopyrightFooter className="py-0" />
      </footer>
    </div>
  );
}
