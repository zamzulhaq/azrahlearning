import { useState } from 'react';
import { CopyrightFooter } from '../../components/common/CopyrightFooter';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { getClassName } from '../../constants/classes';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { logoutCurrentUser } from '../../services/authService';
import { buildGeneralAdminWhatsAppUrl } from '../../utils/format';

export function PendingApprovalPage() {
  const { profile, firebaseUser, appSettings, profileMissing } = useAuth();
  const { showToast } = useToast();
  const [checking, setChecking] = useState(false);
  const isRejected = profile?.approvalStatus === 'rejected';

  const waUrl = buildGeneralAdminWhatsAppUrl(
    appSettings.adminWhatsApp,
    `Halo ${appSettings.adminName}, saya ${profile?.fullName || firebaseUser?.email || 'Calon Murid'} (${getClassName(profile?.classId)}) ingin menanyakan status ACC akun Azrah Learning Space.`
  );

  const handleCheckStatus = () => {
    setChecking(true);
    setTimeout(() => {
      setChecking(false);
      showToast(
        isRejected
          ? 'Status akun masih ditolak. Silakan hubungi Admin via WhatsApp.'
          : 'Status masih menunggu verifikasi Admin. Halaman akan otomatis terbuka begitu disetujui.',
        'info'
      );
    }, 900);
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-between bg-light-surface text-light-on-surface">
      {/* Curved Deep Lavender Header */}
      <header className="pt-safe relative overflow-hidden bg-reader-terracotta px-screen-x pt-xl pb-xl text-on-reader-terracotta">
        <div className="relative z-10 flex flex-col gap-xs">
          <span className="self-start rounded-full bg-primary/45 px-md py-xs font-caption text-caption text-on-reader-terracotta">
            {profileMissing
              ? 'Profil Belum Terhubung'
              : isRejected
                ? 'Pendaftaran Ditolak'
                : 'Verifikasi Akun Baru'}
          </span>
          <h1 className="font-title text-brand-title text-on-reader-terracotta">
            Azrah Learning Space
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

      {/* Main Status Card */}
      <main className="flex flex-1 flex-col justify-center gap-section-y px-screen-x pt-lg pb-lg">
        <section className="flex flex-col items-center gap-md rounded-card border border-light-outline bg-light-surface p-lg text-center">
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-full ${
              isRejected || profileMissing
                ? 'bg-pastel-pink/35 text-primary'
                : 'bg-accent-amber/25 text-primary'
            }`}
          >
            <MaterialIcon
              name={isRejected || profileMissing ? 'gpp_maybe' : 'hourglass_top'}
              className="text-display-lg-mobile"
            />
          </div>

          <div className="flex flex-col gap-xs">
            <h2 className="font-headline text-headline-md text-balance text-light-on-surface">
              {profileMissing
                ? 'Akun Belum Memiliki Profil'
                : isRejected
                  ? 'Pendaftaran Belum Disetujui'
                  : 'Menunggu Persetujuan Admin'}
            </h2>
            <p className="font-body text-body-md text-pretty text-light-on-surface-muted">
              {profileMissing
                ? 'Akun kamu aktif, namun data profil belum ditemukan. Hubungi Admin untuk aktivasi.'
                : isRejected
                  ? 'Pendaftaran akun kamu belum dapat disetujui Mentor saat ini. Hubungi Admin via WhatsApp jika ada kekeliruan data.'
                  : 'Pendaftaran akunmu sedang ditinjau oleh Admin Azrah Learning Space agar kamu masuk ke ruang kelas yang tepat.'}
            </p>
          </div>

          {/* Ringkasan Data Pendaftar */}
          {profile && (
            <div className="flex w-full flex-col gap-sm rounded-control bg-light-surface-muted p-md text-left">
              <div className="flex items-center justify-between gap-sm">
                <span className="font-caption text-caption text-light-on-surface-muted">
                  Nama Lengkap
                </span>
                <span className="font-label text-label-sm text-light-on-surface">
                  {profile.fullName}
                </span>
              </div>
              <div className="flex items-center justify-between gap-sm">
                <span className="font-caption text-caption text-light-on-surface-muted">Email</span>
                <span className="truncate font-label text-label-sm text-light-on-surface">
                  {profile.email}
                </span>
              </div>
              <div className="flex items-center justify-between gap-sm">
                <span className="font-caption text-caption text-light-on-surface-muted">
                  Pilihan Kelas
                </span>
                <span className="rounded-full bg-light-surface px-sm py-xs font-caption text-caption text-primary">
                  {getClassName(profile.classId)}
                </span>
              </div>
              {profile.phone && (
                <div className="flex items-center justify-between gap-sm">
                  <span className="font-caption text-caption text-light-on-surface-muted">
                    WhatsApp
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface">
                    {profile.phone}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="flex w-full flex-col gap-sm pt-xs">
            <button
              type="button"
              onClick={handleCheckStatus}
              disabled={checking}
              className="flex w-full items-center justify-center gap-xs rounded-full bg-primary px-lg py-md font-label text-label-md text-on-primary transition-opacity duration-state-change hover:opacity-90 disabled:opacity-60"
            >
              <MaterialIcon name="refresh" className="text-title-md" />
              <span>{checking ? 'Memeriksa Status...' : 'Periksa Status Persetujuan'}</span>
            </button>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-xs rounded-full bg-accent-sage px-lg py-sm font-label text-label-sm text-primary transition-opacity duration-state-change hover:opacity-90"
            >
              <MaterialIcon name="chat" className="text-title-md" />
              <span>Konfirmasi ke Admin via WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={() => logoutCurrentUser()}
              className="flex w-full items-center justify-center gap-xs rounded-full border border-light-outline px-lg py-sm font-label text-label-sm text-light-on-surface transition-colors duration-state-change hover:bg-light-surface-muted"
            >
              <MaterialIcon name="logout" className="text-label-md" />
              <span>Kembali ke Halaman Masuk</span>
            </button>
          </div>
        </section>
      </main>

      {/* Required Copyright Footer */}
      <footer className="pb-safe px-screen-x py-lg text-center">
        <CopyrightFooter className="py-0" />
      </footer>
    </div>
  );
}
