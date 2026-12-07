import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { CLASS_LIST, getClassName } from '../../constants/classes';
import { useToast } from '../../contexts/ToastContext';
import {
  subscribeAllAssignmentsAdmin,
  subscribeAllSubmissionsAdmin,
} from '../../services/assignmentService';
import { createNotification } from '../../services/notificationService';
import { isProMembershipActive, subscribeAllProMemberships } from '../../services/proService';
import { isSessionDone, subscribeAllSessionsAdmin } from '../../services/sessionService';
import { subscribeAllStudents, updateStudentApproval } from '../../services/userService';
import type {
  Assignment,
  ClassId,
  ClassSession,
  ProMembership,
  Submission,
  TargetClassId,
  UserProfile,
} from '../../types';
import { formatDateTimeID } from '../../utils/format';

const CLASS_BADGE_STYLE: Record<ClassId, string> = {
  pengusaha: 'bg-reader-terracotta text-on-reader-terracotta',
  anak_sd: 'bg-accent-sage/40 text-primary',
  smp_sma: 'bg-accent-sky/35 text-primary',
};

export function AdminOverviewPage() {
  const { showToast } = useToast();
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [proMap, setProMap] = useState<Record<string, ProMembership>>({});
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [busyUid, setBusyUid] = useState<string | null>(null);

  // Broadcast notification state
  const [notifTarget, setNotifTarget] = useState<TargetClassId>('all');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMsg, setNotifMsg] = useState('');
  const [sendingNotif, setSendingNotif] = useState(false);

  useEffect(() => {
    const unsubs = [
      subscribeAllStudents(setStudents),
      subscribeAllProMemberships(setProMap),
      subscribeAllSessionsAdmin(setSessions),
      subscribeAllAssignmentsAdmin(setAssignments),
      subscribeAllSubmissionsAdmin(setSubmissions),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  const stats = useMemo(() => {
    const pending = students.filter((s) => s.approvalStatus === 'pending');
    const approved = students.filter((s) => s.approvalStatus === 'approved');
    const activePro = approved.filter((s) => isProMembershipActive(proMap[s.uid]));
    return { pending, approved, activePro };
  }, [students, proMap]);

  const filteredPending = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return stats.pending;
    return stats.pending.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        getClassName(u.classId).toLowerCase().includes(q)
    );
  }, [stats.pending, searchQuery]);

  const upcomingSessions = useMemo(() => {
    return [...sessions]
      .filter((s) => !isSessionDone(s))
      .sort((a, b) => (a.sessionDate?.toMillis?.() ?? 0) - (b.sessionDate?.toMillis?.() ?? 0))
      .slice(0, 4);
  }, [sessions]);

  const handleApprove = async (user: UserProfile) => {
    setBusyUid(user.uid);
    try {
      await updateStudentApproval(user, 'approved');
      showToast(`${user.fullName} berhasil disetujui (ACC)!`, 'success');
    } catch {
      showToast('Gagal menyetujui akun.', 'error');
    } finally {
      setBusyUid(null);
    }
  };

  const handleReject = async (user: UserProfile) => {
    setBusyUid(user.uid);
    try {
      await updateStudentApproval(user, 'rejected');
      showToast(`Pendaftaran ${user.fullName} ditolak.`, 'info');
    } catch {
      showToast('Gagal menolak pendaftaran.', 'error');
    } finally {
      setBusyUid(null);
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifMsg.trim()) return;
    setSendingNotif(true);
    try {
      await createNotification({
        targetClassId: notifTarget,
        title: notifTitle.trim(),
        message: notifMsg.trim(),
        type: 'system',
      });
      setNotifTitle('');
      setNotifMsg('');
      showToast('Pengumuman in-app berhasil dikirim ke murid!', 'success');
    } catch {
      showToast('Gagal mengirim pengumuman.', 'error');
    } finally {
      setSendingNotif(false);
    }
  };

  return (
    <div className="flex flex-col gap-xl">
      {/* Top Header */}
      <header className="flex flex-col justify-between gap-md md:flex-row md:items-center">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg text-primary">Dashboard Admin</h1>
          <p className="font-body text-body-md text-light-on-surface-muted">
            Kelola persetujuan peserta baru, progres kelas, dan jadwal sesi Azrah Learning Space.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-md">
          <div className="relative flex items-center">
            <MaterialIcon
              name="search"
              className="pointer-events-none absolute left-md text-title-md text-light-on-surface-muted"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Cari peserta"
              placeholder="Cari nama atau email..."
              className="rounded-full border border-light-outline bg-light-surface py-sm pr-md pl-10 font-body text-label-sm text-light-on-surface placeholder:text-light-on-surface-muted focus:border-reader-terracotta focus:ring-1 focus:ring-reader-terracotta focus:outline-none"
            />
          </div>
          <Link
            to="/admin/sessions"
            className="inline-flex items-center gap-xs rounded-full bg-primary px-lg py-sm font-label text-label-md text-on-primary transition-opacity duration-state-change hover:opacity-90"
          >
            <MaterialIcon name="add" className="text-title-md" />
            <span>Buat Sesi Baru</span>
          </Link>
        </div>
      </header>

      {/* 4 Glanceable Metric Cards */}
      <section
        aria-label="Ringkasan Statistik"
        className="grid grid-cols-1 gap-md sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="flex flex-col gap-sm rounded-card border border-light-outline bg-light-surface p-lg">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-light-on-surface-muted">
              Peserta Aktif
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-control bg-accent-sage/30 text-primary">
              <MaterialIcon name="school" className="text-title-md" />
            </span>
          </div>
          <span className="font-headline text-headline-lg text-primary tabular-nums">
            {stats.approved.length}
          </span>
          <span className="font-caption text-caption text-light-on-surface-muted">
            {stats.activePro.length} anggota Pro aktif
          </span>
        </div>

        <div className="flex flex-col gap-sm rounded-card border border-light-outline bg-light-surface p-lg">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-light-on-surface-muted">
              Menunggu Persetujuan
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-control bg-accent-amber/30 text-primary">
              <MaterialIcon name="pending_actions" className="text-title-md" />
            </span>
          </div>
          <span className="font-headline text-headline-lg text-primary tabular-nums">
            {stats.pending.length}
          </span>
          <span className="font-caption text-caption text-reader-terracotta">
            {stats.pending.length > 0 ? 'Perlu tinjauan admin' : 'Semua pendaftar terproses'}
          </span>
        </div>

        <div className="flex flex-col gap-sm rounded-card border border-light-outline bg-light-surface p-lg">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-light-on-surface-muted">
              Karya Terkumpul
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-control bg-accent-sky/30 text-primary">
              <MaterialIcon name="task_alt" className="text-title-md" />
            </span>
          </div>
          <span className="font-headline text-headline-lg text-primary tabular-nums">
            {submissions.length}
          </span>
          <span className="font-caption text-caption text-light-on-surface-muted">
            Dari {assignments.length} tugas kelas
          </span>
        </div>

        <div className="flex flex-col gap-sm rounded-card border border-light-outline bg-light-surface p-lg">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-light-on-surface-muted">
              Total Sesi Kelas
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-control bg-reader-terracotta text-on-reader-terracotta">
              <MaterialIcon name="layers" className="text-title-md" />
            </span>
          </div>
          <span className="font-headline text-headline-lg text-primary tabular-nums">
            {sessions.length}
          </span>
          <span className="font-caption text-caption text-light-on-surface-muted">
            {sessions.filter((s) => s.isProOnly).length} sesi khusus Pro
          </span>
        </div>
      </section>

      {/* Main 2-Column Content */}
      <div className="grid grid-cols-1 items-start gap-lg xl:grid-cols-12">
        {/* Left Column: Approval Queue & Class Summary */}
        <div className="flex flex-col gap-lg xl:col-span-8">
          {/* Antrean Persetujuan Akun Baru */}
          <section className="flex flex-col gap-md rounded-card border border-light-outline bg-light-surface p-lg">
            <div className="flex flex-col justify-between gap-sm sm:flex-row sm:items-center">
              <div className="flex flex-col gap-xs">
                <h2 className="font-title text-title-md text-primary">
                  Antrean Persetujuan Akun Baru
                </h2>
                <p className="font-caption text-caption text-light-on-surface-muted">
                  Setujui peserta baru agar akun dapat langsung masuk ke ruang belajar.
                </p>
              </div>
              <span className="self-start rounded-full bg-accent-amber/30 px-md py-xs font-caption text-caption text-primary sm:self-center">
                {stats.pending.length} Pendaftar Baru
              </span>
            </div>

            {filteredPending.length === 0 ? (
              <div className="rounded-control bg-light-surface-muted/70 p-lg text-center">
                <p className="font-label text-label-sm text-primary">
                  {searchQuery
                    ? 'Tidak ada pendaftar yang cocok dengan pencarian.'
                    : 'Tidak ada pendaftar yang menunggu persetujuan saat ini.'}
                </p>
                <Link
                  to="/admin/users"
                  className="mt-xs inline-block font-caption text-caption text-reader-terracotta hover:underline"
                >
                  Kelola semua murid di Murid &amp; Kelas →
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-light-outline text-light-on-surface-muted">
                      <th className="py-sm pr-md font-caption text-caption">Peserta</th>
                      <th className="px-md py-sm font-caption text-caption">Kelas</th>
                      <th className="px-md py-sm font-caption text-caption">WhatsApp</th>
                      <th className="py-sm pl-md text-right font-caption text-caption">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline">
                    {filteredPending.map((u) => (
                      <tr key={u.uid} className="hover:bg-light-surface-muted/50">
                        <td className="py-md pr-md">
                          <div className="flex flex-col">
                            <span className="font-label text-label-md text-primary">
                              {u.fullName}
                            </span>
                            <span className="font-caption text-caption text-light-on-surface-muted">
                              {u.email}
                            </span>
                          </div>
                        </td>
                        <td className="px-md py-md">
                          <span
                            className={`rounded-full px-sm py-xs font-caption text-caption ${CLASS_BADGE_STYLE[u.classId]}`}
                          >
                            {getClassName(u.classId)}
                          </span>
                        </td>
                        <td className="px-md py-md font-caption text-caption text-light-on-surface tabular-nums">
                          {u.phone || '-'}
                        </td>
                        <td className="py-md pl-md text-right">
                          <div className="inline-flex items-center gap-xs">
                            <button
                              type="button"
                              disabled={busyUid === u.uid}
                              onClick={() => handleApprove(u)}
                              className="rounded-full bg-primary px-md py-xs font-label text-label-sm text-on-primary transition-opacity hover:opacity-90 disabled:opacity-50"
                            >
                              Setujui
                            </button>
                            <button
                              type="button"
                              disabled={busyUid === u.uid}
                              onClick={() => handleReject(u)}
                              className="rounded-full border border-light-outline px-md py-xs font-label text-label-sm text-light-on-surface-muted hover:text-primary disabled:opacity-50"
                            >
                              Tolak
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Ringkasan 3 Kelas Utama */}
          <section className="grid grid-cols-1 gap-md sm:grid-cols-3">
            {CLASS_LIST.map((cls) => {
              const clsStudents = stats.approved.filter((s) => s.classId === cls.id);
              const clsPro = clsStudents.filter((s) => isProMembershipActive(proMap[s.uid]));
              const clsTasks = assignments.filter((a) => a.classId === cls.id);
              return (
                <div
                  key={cls.id}
                  className="flex flex-col gap-sm rounded-card border border-light-outline bg-light-surface p-lg"
                >
                  <div className="flex items-center justify-between gap-xs">
                    <span className="truncate font-title text-title-md text-primary">
                      {cls.shortName}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-sm py-xs font-caption text-caption tabular-nums ${CLASS_BADGE_STYLE[cls.id]}`}
                    >
                      {clsStudents.length} Murid
                    </span>
                  </div>
                  <p className="font-caption text-caption text-light-on-surface-muted">
                    {clsTasks.length} tugas aktif • {clsPro.length} member Pro
                  </p>
                </div>
              );
            })}
          </section>
        </div>

        {/* Right Column: Schedule, Pintasan Mentor, & Broadcast Notification */}
        <div className="flex flex-col gap-lg xl:col-span-4">
          {/* Jadwal Sesi Terdekat */}
          <section className="flex flex-col gap-md rounded-card border border-light-outline bg-light-surface p-lg">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-primary">Jadwal Sesi Terdekat</h2>
              <Link
                to="/admin/sessions"
                className="font-caption text-caption text-reader-terracotta hover:underline"
              >
                Kelola →
              </Link>
            </div>
            {upcomingSessions.length === 0 ? (
              <p className="rounded-control bg-light-surface-muted p-md font-caption text-caption text-light-on-surface-muted">
                Belum ada jadwal sesi mendatang.
              </p>
            ) : (
              <div className="flex flex-col gap-sm">
                {upcomingSessions.map((s) => (
                  <Link
                    key={s.id}
                    to="/admin/sessions"
                    className="flex flex-col gap-xs rounded-control bg-light-surface-muted p-md transition-colors hover:bg-light-outline/50"
                  >
                    <div className="flex items-center justify-between gap-xs">
                      <span className="truncate font-label text-label-sm text-primary">
                        {s.title}
                      </span>
                      <span className="shrink-0 font-caption text-caption text-reader-terracotta">
                        {s.isProOnly ? 'Pro' : getClassName(s.classId).replace('Kelas ', '')}
                      </span>
                    </div>
                    <span className="font-caption text-caption text-light-on-surface-muted">
                      {formatDateTimeID(s.sessionDate)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Pintasan Mentor */}
          <section className="flex flex-col gap-md rounded-card bg-reader-espresso p-lg text-on-reader-espresso">
            <span className="self-start rounded-full bg-accent-amber px-sm py-xs font-caption text-caption text-primary">
              Pintasan Mentor
            </span>
            <h2 className="font-title text-title-md text-on-reader-espresso">
              Siap Memandu Sesi Hari Ini?
            </h2>
            <p className="font-caption text-caption text-pretty text-reader-text-secondary">
              Kelola keanggotaan Pro Trial 7 Hari / 1 Bulan, review tugas kelas, atau unggah materi
              `.md` terbaru.
            </p>
            <Link
              to="/admin/pro"
              className="inline-flex w-full items-center justify-center gap-xs rounded-full bg-accent-amber px-md py-sm font-label text-label-md text-primary transition-opacity duration-state-change hover:opacity-90"
            >
              <span>Buka Pro Manager</span>
              <MaterialIcon name="arrow_forward" className="text-title-md" />
            </Link>
          </section>

          {/* Kirim Pengumuman In-App */}
          <section className="flex flex-col gap-md rounded-card border border-light-outline bg-light-surface p-lg">
            <div className="flex items-center gap-xs">
              <MaterialIcon name="campaign" className="text-title-md text-reader-terracotta" />
              <h2 className="font-title text-title-md text-primary">Pengumuman In-App</h2>
            </div>

            <form onSubmit={handleBroadcast} className="flex flex-col gap-sm">
              <select
                value={notifTarget}
                onChange={(e) => setNotifTarget(e.target.value as TargetClassId)}
                className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-label text-label-sm text-primary focus:border-reader-terracotta focus:outline-none"
              >
                <option value="all">Semua Kelas</option>
                {CLASS_LIST.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={notifTitle}
                onChange={(e) => setNotifTitle(e.target.value)}
                placeholder="Judul pengumuman..."
                required
                className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-label-sm text-light-on-surface focus:border-reader-terracotta focus:outline-none"
              />
              <textarea
                rows={2}
                value={notifMsg}
                onChange={(e) => setNotifMsg(e.target.value)}
                placeholder="Tulis pesan untuk lonceng notifikasi murid..."
                required
                className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-label-sm text-light-on-surface focus:border-reader-terracotta focus:outline-none"
              />
              <button
                type="submit"
                disabled={sendingNotif}
                className="inline-flex w-full items-center justify-center gap-xs rounded-full bg-primary px-md py-sm font-label text-label-sm text-on-primary transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                <MaterialIcon name="send" className="text-label-md" />
                <span>{sendingNotif ? 'Mengirim...' : 'Kirim Notifikasi'}</span>
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
