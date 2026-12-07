import React, { useEffect, useMemo, useState } from 'react';
import { Avatar } from '../../components/common/Avatar';
import { CopyrightFooter } from '../../components/common/CopyrightFooter';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { UpgradeProModal } from '../../components/common/UpgradeProModal';
import { ATTENDANCE_META, getClassName } from '../../constants/classes';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  changeOwnPassword,
  logoutCurrentUser,
  mapFirebaseAuthError,
} from '../../services/authService';
import { getProPlanLabel, getProRemainingText } from '../../services/proService';
import {
  calculateAttendanceStats,
  subscribeStudentAttendances,
  subscribeStudentProSessions,
  subscribeStudentRegularSessions,
} from '../../services/sessionService';
import { updateOwnProfile } from '../../services/userService';
import type { AttendanceRecord, ClassSession } from '../../types';
import { formatDateID, formatDateTimeID } from '../../utils/format';

export function StudentProfilePage() {
  const { profile, proMembership, isProActive } = useAuth();
  const { showToast } = useToast();

  const [regularSessions, setRegularSessions] = useState<ClassSession[]>([]);
  const [proSessions, setProSessions] = useState<ClassSession[]>([]);
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  // Edit profile state
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Change password state
  const [showPwdForm, setShowPwdForm] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName);
      setPhone(profile.phone);
    }
  }, [profile]);

  useEffect(() => {
    if (!profile) return;
    const unsubs: Array<() => void> = [
      subscribeStudentRegularSessions(profile.classId, setRegularSessions),
      subscribeStudentAttendances(profile.uid, setAttendances),
    ];
    if (isProActive) {
      unsubs.push(subscribeStudentProSessions(profile.classId, setProSessions));
    } else {
      setProSessions([]);
    }
    return () => unsubs.forEach((u) => u());
  }, [profile, isProActive]);

  const allSessions = useMemo(
    () =>
      [...regularSessions, ...proSessions].sort(
        (a, b) => (b.sessionDate?.toMillis?.() ?? 0) - (a.sessionDate?.toMillis?.() ?? 0)
      ),
    [regularSessions, proSessions]
  );

  const sessionMap = useMemo(() => {
    const map = new Map<string, ClassSession>();
    for (const s of allSessions) map.set(s.id, s);
    return map;
  }, [allSessions]);

  const stats = useMemo(
    () => calculateAttendanceStats(allSessions, attendances),
    [allSessions, attendances]
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !fullName.trim()) return;
    setSavingProfile(true);
    try {
      await updateOwnProfile(profile.uid, { fullName, phone });
      showToast('Biodata berhasil diperbarui.', 'success');
    } catch {
      showToast('Gagal menyimpan perubahan biodata.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd.length < 6) {
      showToast('Password baru minimal 6 karakter.', 'error');
      return;
    }
    setSavingPwd(true);
    try {
      await changeOwnPassword({ currentPassword: currentPwd, newPassword: newPwd });
      setCurrentPwd('');
      setNewPwd('');
      setShowPwdForm(false);
      showToast('Password berhasil diganti.', 'success');
    } catch (err) {
      showToast(mapFirebaseAuthError(err), 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="flex flex-col gap-section-y">
      {/* Section 1: Hero Profil */}
      <section className="flex flex-col items-center gap-sm text-center">
        <Avatar
          name={profile?.fullName || 'Murid'}
          avatarColor={profile?.avatarColor}
          avatarUrl={profile?.avatarUrl}
          size="xl"
          isPro={isProActive}
        />

        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            {profile?.fullName}
          </h1>
          <span className="font-label text-label-sm text-light-on-surface-muted">
            {profile?.email}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-sm pt-xs">
          <span className="rounded-full bg-light-surface-muted px-md py-xs font-caption text-caption text-light-on-surface">
            {getClassName(profile?.classId)}
          </span>
          {isProActive ? (
            <span className="inline-flex items-center gap-xs rounded-full bg-accent-amber px-md py-xs font-label text-label-sm text-primary">
              <MaterialIcon name="workspace_premium" filled className="text-label-md" />
              {getProPlanLabel(proMembership?.planType)} • {getProRemainingText(proMembership)}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setUpgradeOpen(true)}
              className="rounded-full bg-primary px-md py-xs font-label text-label-sm text-on-primary transition-opacity hover:opacity-90"
            >
              Upgrade ke Pro
            </button>
          )}
        </div>

        {isProActive && proMembership?.proExpiresAt && (
          <p className="font-caption text-caption text-reader-terracotta">
            Aktif hingga {formatDateTimeID(proMembership.proExpiresAt)}
          </p>
        )}
      </section>

      {/* Section 2: Statistik & Riwayat Presensi Lengkap */}
      <section className="flex flex-col gap-md rounded-card border border-light-outline bg-light-surface p-lg">
        <div className="flex items-center justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <h2 className="font-title text-title-md text-light-on-surface">
              Riwayat Presensi Lengkap
            </h2>
            <span className="font-caption text-caption text-light-on-surface-muted">
              Total Hadir ({stats.hadirCount}) ÷ Total Sesi Kelas ({stats.totalSessions})
            </span>
          </div>
          <span className="font-title text-brand-title text-primary tabular-nums">
            {stats.percentage}%
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-light-surface-muted">
          <div
            className="h-full rounded-full bg-accent-sage transition-all duration-300"
            style={{ width: `${stats.percentage}%` }}
          />
        </div>

        <div className="grid grid-cols-4 gap-sm">
          {(
            [
              { label: 'Hadir', count: stats.hadirCount },
              { label: 'Izin', count: stats.izinCount },
              { label: 'Sakit', count: stats.sakitCount },
              { label: 'Alpha', count: stats.alphaCount },
            ] as const
          ).map((item) => (
            <div
              key={item.label}
              className="flex flex-col rounded-control bg-light-surface-muted p-sm text-center"
            >
              <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                {item.count}
              </span>
              <span className="font-caption text-caption text-light-on-surface-muted">
                {item.label}
              </span>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-sm border-t border-light-outline pt-xs">
          {attendances.length === 0 ? (
            <p className="py-md text-center font-caption text-caption text-light-on-surface-muted">
              Belum ada catatan presensi yang masuk.
            </p>
          ) : (
            attendances.slice(0, 12).map((record) => {
              const session = sessionMap.get(record.sessionId);
              const meta = ATTENDANCE_META[record.status];
              return (
                <div key={record.id} className="flex items-center justify-between gap-sm">
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate font-label text-label-sm text-light-on-surface">
                      {session?.title || 'Sesi Pertemuan'}
                    </span>
                    <span className="font-caption text-caption text-light-on-surface-muted">
                      {formatDateID(session?.sessionDate || record.recordedAt)}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-sm py-xs font-caption text-caption ${meta.bg} ${meta.text}`}
                  >
                    {meta.label}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Section 3: Pengaturan Biodata & Keamanan */}
      <section className="flex flex-col gap-md rounded-card border border-light-outline bg-light-surface p-lg">
        <h2 className="font-title text-title-md text-light-on-surface">
          Pengaturan Biodata &amp; Keamanan
        </h2>

        <form onSubmit={handleSaveProfile} className="flex flex-col gap-md">
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-on-surface">Nama Lengkap</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-xs">
            <label className="font-label text-label-sm text-light-on-surface">
              Nomor Telepon / WhatsApp
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="w-full rounded-full bg-primary px-lg py-sm font-label text-label-sm text-on-primary transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {savingProfile ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setShowPwdForm((prev) => !prev)}
          className="w-full rounded-full border border-light-outline px-lg py-sm font-label text-label-sm text-light-on-surface transition-colors hover:bg-light-surface-muted"
        >
          {showPwdForm ? 'Tutup Form Ganti Password' : 'Ganti Password Akun'}
        </button>

        {showPwdForm && (
          <form
            onSubmit={handleChangePassword}
            className="flex flex-col gap-sm border-t border-light-outline pt-sm"
          >
            <input
              type="password"
              required
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
              placeholder="Password Saat Ini"
              className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface focus:border-primary focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              placeholder="Password Baru (min. 6 karakter)"
              className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={savingPwd}
              className="w-full rounded-full bg-reader-terracotta px-lg py-sm font-label text-label-sm text-on-reader-terracotta transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {savingPwd ? 'Memperbarui...' : 'Perbarui Password'}
            </button>
          </form>
        )}
      </section>

      {/* Section 4: Tombol Keluar & Footer Hak Cipta */}
      <section className="flex flex-col gap-md pb-md">
        <button
          type="button"
          onClick={() => logoutCurrentUser()}
          className="w-full rounded-full border border-reader-terracotta px-lg py-md text-center font-label text-label-sm text-reader-terracotta transition-colors hover:bg-reader-terracotta/10"
        >
          Keluar dari Azrah Learning Space
        </button>
        <CopyrightFooter className="py-0" />
      </section>

      <UpgradeProModal open={upgradeOpen} onClose={() => setUpgradeOpen(false)} />
    </div>
  );
}
