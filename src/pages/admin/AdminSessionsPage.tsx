import React, { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { Avatar } from '../../components/common/Avatar';
import { EmptyState } from '../../components/common/EmptyState';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { ATTENDANCE_META, CLASS_LIST, getClassName } from '../../constants/classes';
import { useToast } from '../../contexts/ToastContext';
import { isProMembershipActive, subscribeAllProMemberships } from '../../services/proService';
import { subscribeAllRsvpsAdmin, subscribeSessionRsvpsAdmin } from '../../services/rsvpService';
import {
  deleteSession,
  isSessionDone,
  recordAttendance,
  saveSession,
  subscribeAllAttendancesAdmin,
  subscribeAllSessionsAdmin,
  subscribeSessionAttendances,
  toggleSessionCompleted,
} from '../../services/sessionService';
import { subscribeAllStudents } from '../../services/userService';
import type {
  AttendanceRecord,
  AttendanceStatus,
  ClassSession,
  ProMembership,
  SessionRsvp,
  TargetClassId,
  UserProfile,
} from '../../types';
import { formatDateTimeID, toDatetimeLocalValue } from '../../utils/format';

export function AdminSessionsPage() {
  const { showToast } = useToast();
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [proMap, setProMap] = useState<Record<string, ProMembership>>({});
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [sessionAttendances, setSessionAttendances] = useState<Record<string, AttendanceRecord>>(
    {}
  );
  const [sessionRsvps, setSessionRsvps] = useState<Record<string, SessionRsvp>>({});
  const [allAttendances, setAllAttendances] = useState<AttendanceRecord[]>([]);
  const [allRsvps, setAllRsvps] = useState<SessionRsvp[]>([]);

  // Create session modal
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [classId, setClassId] = useState<TargetClassId>('pengusaha');
  const [spoilerText, setSpoilerText] = useState('');
  const [dateStr, setDateStr] = useState(() =>
    toDatetimeLocalValue(new Date(Date.now() + 24 * 60 * 60 * 1000))
  );
  const [isProOnly, setIsProOnly] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const u1 = subscribeAllSessionsAdmin((list) => {
      setSessions(list);
      setSelectedSessionId((prev) => prev || list[0]?.id || '');
    });
    const u2 = subscribeAllStudents(setStudents);
    const u3 = subscribeAllProMemberships(setProMap);
    const u4 = subscribeAllAttendancesAdmin(setAllAttendances);
    const u5 = subscribeAllRsvpsAdmin(setAllRsvps);
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
    };
  }, []);

  useEffect(() => {
    if (!selectedSessionId) {
      setSessionAttendances({});
      setSessionRsvps({});
      return;
    }
    const u1 = subscribeSessionAttendances(selectedSessionId, setSessionAttendances);
    const u2 = subscribeSessionRsvpsAdmin(selectedSessionId, setSessionRsvps);
    return () => {
      u1();
      u2();
    };
  }, [selectedSessionId]);

  const selectedSession = useMemo(
    () => sessions.find((s) => s.id === selectedSessionId) || null,
    [sessions, selectedSessionId]
  );

  const eligibleStudents = useMemo(() => {
    if (!selectedSession) return [];
    return students.filter((st) => {
      if (st.approvalStatus !== 'approved') return false;
      if (selectedSession.classId !== 'all' && st.classId !== selectedSession.classId) {
        return false;
      }
      if (selectedSession.isProOnly && !isProMembershipActive(proMap[st.uid])) {
        return false;
      }
      return true;
    });
  }, [selectedSession, students, proMap]);

  const sessionMetrics = useMemo(() => {
    let rsvpAttending = 0;
    let rsvpExcused = 0;
    let rsvpNone = 0;
    const excusedList: Array<{ name: string; note: string }> = [];

    let actualHadir = 0;
    let actualIzin = 0;
    let actualSakit = 0;
    let actualAlpha = 0;
    let actualUnmarked = 0;

    for (const st of eligibleStudents) {
      const rsvp = sessionRsvps[st.uid];
      if (rsvp?.status === 'attending') {
        rsvpAttending += 1;
      } else if (rsvp?.status === 'excused') {
        rsvpExcused += 1;
        excusedList.push({
          name: st.fullName,
          note: rsvp.excuseNote || 'Tanpa keterangan tambahan',
        });
      } else {
        rsvpNone += 1;
      }

      const att = sessionAttendances[st.uid];
      if (!att) actualUnmarked += 1;
      else if (att.status === 'hadir') actualHadir += 1;
      else if (att.status === 'izin') actualIzin += 1;
      else if (att.status === 'sakit') actualSakit += 1;
      else if (att.status === 'alpha') actualAlpha += 1;
    }

    return {
      rsvpAttending,
      rsvpExcused,
      rsvpNone,
      excusedList,
      actualHadir,
      actualIzin,
      actualSakit,
      actualAlpha,
      actualUnmarked,
    };
  }, [eligibleStudents, sessionRsvps, sessionAttendances]);

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dateStr) return;
    setSaving(true);
    try {
      const newId = await saveSession({
        classId,
        title,
        spoilerText,
        sessionDate: new Date(dateStr),
        isProOnly,
      });
      setSelectedSessionId(newId);
      setTitle('');
      setSpoilerText('');
      setIsProOnly(false);
      setCreateOpen(false);
      showToast('Jadwal sesi & spoiler materi berhasil dibuat!', 'success');
    } catch {
      showToast('Gagal menyimpan sesi pertemuan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSession = async (id: string) => {
    if (!window.confirm('Hapus jadwal sesi ini?')) return;
    try {
      await deleteSession(id);
      if (selectedSessionId === id) setSelectedSessionId('');
      showToast('Sesi berhasil dihapus.', 'info');
    } catch {
      showToast('Gagal menghapus sesi.', 'error');
    }
  };

  const handleMarkAttendance = async (uid: string, status: AttendanceStatus) => {
    if (!selectedSession) return;
    try {
      await recordAttendance({
        sessionId: selectedSession.id,
        classId: selectedSession.classId,
        uid,
        status,
      });
    } catch {
      showToast('Gagal mencatat presensi.', 'error');
    }
  };

  const handleToggleCompleted = async (session: ClassSession) => {
    const nextState = !session.isCompleted;
    try {
      await toggleSessionCompleted(session, nextState);
      showToast(
        nextState
          ? `Sesi "${session.title}" ditandai Sudah Selesai.`
          : `Status selesai manual dibuka kembali untuk "${session.title}".`,
        'success'
      );
    } catch {
      showToast('Gagal memperbarui status sesi.', 'error');
    }
  };

  return (
    <div className="flex flex-col gap-xl">
      <header className="flex flex-wrap items-start justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg text-primary">
            Jadwal Sesi, Spoiler &amp; Presensi
          </h1>
          <p className="font-body text-body-md text-light-on-surface-muted">
            Buat sesi kelas reguler atau Kelas Tambahan Pro, lalu pantau RSVP dan catat presensi
            aktual.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-xs rounded-full bg-primary px-lg py-sm font-label text-label-md text-on-primary transition-opacity hover:opacity-90"
        >
          <MaterialIcon name="add" className="text-title-md" />
          <span>Buat Sesi Baru</span>
        </button>
      </header>

      <div className="grid gap-lg lg:grid-cols-12">
        {/* Session List */}
        <section className="flex flex-col gap-md lg:col-span-5">
          <h2 className="font-title text-title-md text-primary">Daftar Sesi ({sessions.length})</h2>
          {sessions.length === 0 ? (
            <EmptyState
              icon="calendar_month"
              title="Belum ada sesi"
              description="Klik Buat Sesi Baru untuk menjadwalkan pertemuan & spoiler materi."
              className="bg-light-surface"
            />
          ) : (
            <div className="flex flex-col gap-sm">
              {sessions.map((session) => {
                const active = session.id === selectedSessionId;
                return (
                  <div
                    key={session.id}
                    onClick={() => setSelectedSessionId(session.id)}
                    className={clsx(
                      'cursor-pointer rounded-card border p-lg transition-colors',
                      active
                        ? 'border-primary bg-light-surface shadow-sm'
                        : 'border-light-outline bg-light-surface hover:border-reader-terracotta/50'
                    )}
                  >
                    <div className="flex items-start justify-between gap-sm">
                      <div className="flex flex-wrap items-center gap-xs">
                        <span className="rounded-full bg-light-surface-muted px-sm py-xs font-caption text-caption text-primary">
                          {getClassName(session.classId)}
                        </span>
                        {isSessionDone(session) ? (
                          <span className="rounded-full bg-accent-sage/35 px-sm py-xs font-caption text-caption text-primary">
                            Selesai
                          </span>
                        ) : (
                          <span className="rounded-full bg-accent-sky/30 px-sm py-xs font-caption text-caption text-primary">
                            Akan Datang
                          </span>
                        )}
                        {session.isProOnly && (
                          <span className="rounded-full bg-accent-amber px-sm py-xs font-caption text-caption font-bold text-primary">
                            Khusus Pro
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSession(session.id);
                        }}
                        className="rounded-full p-xs text-light-on-surface-muted hover:bg-pastel-pink/35 hover:text-primary"
                        aria-label="Hapus sesi"
                      >
                        <MaterialIcon name="delete" className="text-label-md" />
                      </button>
                    </div>

                    <h3 className="mt-sm font-label text-label-md text-primary">{session.title}</h3>
                    <p className="mt-xs font-caption text-caption text-reader-terracotta">
                      {formatDateTimeID(session.sessionDate)}
                    </p>
                    {session.spoilerText && (
                      <p className="mt-xs line-clamp-2 font-caption text-caption text-light-on-surface-muted">
                        {session.spoilerText}
                      </p>
                    )}

                    <div className="mt-md flex flex-wrap items-center gap-xs border-t border-light-outline pt-sm font-caption text-caption">
                      <span className="rounded-full bg-light-surface-muted px-sm py-0.5 text-primary">
                        RSVP:{' '}
                        {
                          allRsvps.filter(
                            (r) => r.sessionId === session.id && r.status === 'attending'
                          ).length
                        }{' '}
                        Hadir •{' '}
                        {
                          allRsvps.filter(
                            (r) => r.sessionId === session.id && r.status === 'excused'
                          ).length
                        }{' '}
                        Izin
                      </span>
                      <span className="rounded-full bg-accent-sage/35 px-sm py-0.5 text-primary">
                        Aktual:{' '}
                        {
                          allAttendances.filter(
                            (a) => a.sessionId === session.id && a.status === 'hadir'
                          ).length
                        }{' '}
                        Hadir
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Attendance Recorder Panel */}
        <section className="rounded-card border border-light-outline bg-light-surface p-lg lg:col-span-7">
          {!selectedSession ? (
            <EmptyState
              icon="event_available"
              title="Pilih Sesi untuk Presensi"
              description="Pilih salah satu sesi di sebelah kiri untuk mencatat kehadiran murid."
            />
          ) : (
            <div className="flex flex-col gap-lg">
              <div className="flex flex-col gap-sm border-b border-light-outline pb-lg">
                <div className="flex flex-wrap items-center justify-between gap-sm">
                  <div className="flex flex-wrap items-center gap-xs">
                    <span className="rounded-full bg-pastel-lilac/40 px-md py-xs font-caption text-caption font-bold text-primary">
                      {getClassName(selectedSession.classId)}
                    </span>
                    {selectedSession.isProOnly && (
                      <span className="rounded-full bg-accent-amber px-md py-xs font-caption text-caption font-bold text-primary">
                        Kelas Tambahan Pro
                      </span>
                    )}
                    <span
                      className={`rounded-full px-md py-xs font-caption text-caption ${
                        isSessionDone(selectedSession)
                          ? 'bg-accent-sage/35 text-primary'
                          : 'bg-accent-sky/30 text-primary'
                      }`}
                    >
                      {isSessionDone(selectedSession) ? 'Sudah Selesai' : 'Akan Datang'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleCompleted(selectedSession)}
                    className={clsx(
                      'inline-flex items-center gap-xs rounded-full px-md py-xs font-label text-label-sm transition-colors',
                      selectedSession.isCompleted
                        ? 'border border-light-outline bg-light-surface-muted text-primary hover:bg-light-outline'
                        : 'bg-primary text-on-primary hover:opacity-90'
                    )}
                  >
                    <MaterialIcon name="check_circle" className="text-label-md" />
                    <span>
                      {selectedSession.isCompleted
                        ? 'Batalkan Tanda Selesai'
                        : 'Tandai Sesi Selesai'}
                    </span>
                  </button>
                </div>

                <div>
                  <h2 className="font-headline text-headline-md text-primary">
                    Presensi: {selectedSession.title}
                  </h2>
                  <p className="mt-xs font-caption text-caption text-light-on-surface-muted">
                    {formatDateTimeID(selectedSession.sessionDate)} • {eligibleStudents.length}{' '}
                    murid terdaftar
                  </p>
                </div>

                {/* Separated RSVP vs Actual Attendance Summary Cards */}
                <div className="mt-xs grid gap-md sm:grid-cols-2">
                  {/* Block 1: Pre-class RSVP */}
                  <div className="rounded-card border border-light-outline bg-light-surface-muted/70 p-md">
                    <p className="flex items-center gap-xs font-caption text-caption font-bold text-reader-terracotta uppercase">
                      <MaterialIcon name="event_upcoming" className="text-label-sm" />
                      Konfirmasi RSVP (Sebelum Kelas)
                    </p>
                    <div className="mt-sm grid grid-cols-3 gap-xs text-center">
                      <div className="rounded-control bg-accent-sage/35 py-sm">
                        <p className="font-headline text-title-md text-primary tabular-nums">
                          {sessionMetrics.rsvpAttending}
                        </p>
                        <p className="font-caption text-caption text-primary">Ikut Hadir</p>
                      </div>
                      <div className="rounded-control bg-accent-amber/30 py-sm">
                        <p className="font-headline text-title-md text-primary tabular-nums">
                          {sessionMetrics.rsvpExcused}
                        </p>
                        <p className="font-caption text-caption text-primary">Izin</p>
                      </div>
                      <div className="rounded-control bg-light-surface py-sm">
                        <p className="font-headline text-title-md text-primary tabular-nums">
                          {sessionMetrics.rsvpNone}
                        </p>
                        <p className="font-caption text-caption text-light-on-surface-muted">
                          Belum
                        </p>
                      </div>
                    </div>

                    {sessionMetrics.excusedList.length > 0 && (
                      <div className="mt-sm flex flex-col gap-xs border-t border-light-outline pt-sm">
                        <p className="font-caption text-caption font-bold text-primary uppercase">
                          Catatan Izin Murid:
                        </p>
                        {sessionMetrics.excusedList.map((ex, i) => (
                          <p
                            key={i}
                            className="truncate font-caption text-caption text-light-on-surface-muted"
                          >
                            <strong className="text-primary">{ex.name}:</strong> &ldquo;{ex.note}
                            &rdquo;
                          </p>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Block 2: Actual Class Attendance */}
                  <div className="rounded-card border border-light-outline bg-accent-sage/20 p-md">
                    <p className="flex items-center gap-xs font-caption text-caption font-bold text-primary uppercase">
                      <MaterialIcon name="fact_check" className="text-label-sm" />
                      Absensi Aktual (Saat Kelas)
                    </p>
                    <div className="mt-sm flex items-baseline justify-between">
                      <div>
                        <span className="font-headline text-headline-lg text-primary tabular-nums">
                          {sessionMetrics.actualHadir}
                        </span>
                        <span className="ml-xs font-label text-label-sm text-primary">
                          Hadir Aktual
                        </span>
                      </div>
                      <span className="font-caption text-caption text-light-on-surface-muted">
                        dari {eligibleStudents.length} murid
                      </span>
                    </div>
                    <div className="mt-sm flex flex-wrap gap-xs font-caption text-caption">
                      <span className="rounded-full bg-light-surface px-sm py-0.5 text-primary">
                        Izin: {sessionMetrics.actualIzin}
                      </span>
                      <span className="rounded-full bg-light-surface px-sm py-0.5 text-primary">
                        Sakit: {sessionMetrics.actualSakit}
                      </span>
                      <span className="rounded-full bg-light-surface px-sm py-0.5 text-primary">
                        Alpha: {sessionMetrics.actualAlpha}
                      </span>
                      <span className="rounded-full bg-light-surface/80 px-sm py-0.5 text-light-on-surface-muted">
                        Belum: {sessionMetrics.actualUnmarked}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {eligibleStudents.length === 0 ? (
                <EmptyState
                  icon="event_available"
                  title="Belum ada murid pada target sesi ini"
                  description={
                    selectedSession.isProOnly
                      ? 'Belum ada murid dengan status Pro aktif untuk kelas ini.'
                      : 'Belum ada murid disetujui pada kelas ini.'
                  }
                />
              ) : (
                <div className="flex flex-col gap-sm">
                  {eligibleStudents.map((student) => {
                    const currentStatus = sessionAttendances[student.uid]?.status;
                    const rsvp = sessionRsvps[student.uid];
                    const isPro = isProMembershipActive(proMap[student.uid]);
                    return (
                      <div
                        key={student.uid}
                        className="flex flex-col justify-between gap-md rounded-card border border-light-outline bg-light-surface-muted/50 p-md sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 items-start gap-md">
                          <Avatar
                            name={student.fullName}
                            avatarColor={student.avatarColor}
                            size="sm"
                            isPro={isPro}
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-xs">
                              <p className="truncate font-label text-label-sm text-primary">
                                {student.fullName}
                              </p>
                              {rsvp?.status === 'attending' ? (
                                <span className="rounded-full bg-accent-sage/35 px-sm py-0.5 font-caption text-caption font-bold text-primary">
                                  ✓ Konfirmasi Hadir
                                </span>
                              ) : rsvp?.status === 'excused' ? (
                                <span className="rounded-full bg-accent-amber/30 px-sm py-0.5 font-caption text-caption font-bold text-primary">
                                  Izin{rsvp.excuseNote ? `: "${rsvp.excuseNote}"` : ''}
                                </span>
                              ) : (
                                <span className="rounded-full bg-light-surface px-sm py-0.5 font-caption text-caption text-light-on-surface-muted">
                                  Belum RSVP
                                </span>
                              )}
                            </div>
                            <p className="mt-xs font-caption text-caption text-light-on-surface-muted">
                              {getClassName(student.classId)}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-xs">
                          {(['hadir', 'izin', 'sakit', 'alpha'] as AttendanceStatus[]).map((st) => {
                            const active = currentStatus === st;
                            const meta = ATTENDANCE_META[st];
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() => handleMarkAttendance(student.uid, st)}
                                className={clsx(
                                  'rounded-full px-md py-xs font-caption text-caption font-bold transition-colors',
                                  active
                                    ? meta.activeBg
                                    : 'border border-light-outline bg-light-surface text-light-on-surface-muted hover:text-primary'
                                )}
                              >
                                {meta.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Create Session Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary/45 p-lg"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-sheet bg-light-surface p-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-primary">
                Jadwalkan Sesi Pertemuan
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-light-surface-muted text-primary"
              >
                <MaterialIcon name="close" className="text-title-md" />
              </button>
            </div>

            <form onSubmit={handleCreateSession} className="mt-lg flex flex-col gap-md">
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">Target Kelas</label>
                <select
                  value={classId}
                  onChange={(e) => setClassId(e.target.value as TargetClassId)}
                  className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md focus:border-reader-terracotta focus:outline-none"
                >
                  {CLASS_LIST.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                  <option value="all">Semua Kelas</option>
                </select>
              </div>
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">Judul Sesi</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Pertemuan 4 — Prompt Engineering Bisnis"
                  required
                  className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md focus:border-reader-terracotta focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">
                  Tanggal &amp; Jam Sesi
                </label>
                <input
                  type="datetime-local"
                  value={dateStr}
                  onChange={(e) => setDateStr(e.target.value)}
                  required
                  className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md focus:border-reader-terracotta focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">
                  Spoiler / Ringkasan Materi
                </label>
                <textarea
                  rows={4}
                  value={spoilerText}
                  onChange={(e) => setSpoilerText(e.target.value)}
                  placeholder="Tulis bocoran topik menarik yang akan dipelajari pada pertemuan ini..."
                  required
                  className="w-full rounded-control border border-light-outline bg-light-surface p-md font-body text-body-md focus:border-reader-terracotta focus:outline-none"
                />
              </div>
              <label className="flex cursor-pointer items-center gap-md rounded-card border border-light-outline bg-light-surface-muted/70 p-md">
                <input
                  type="checkbox"
                  checked={isProOnly}
                  onChange={(e) => setIsProOnly(e.target.checked)}
                  className="h-4 w-4 accent-reader-terracotta"
                />
                <div>
                  <p className="font-label text-label-sm text-primary">
                    Jadikan Kelas Tambahan Khusus Pro
                  </p>
                  <p className="font-caption text-caption text-light-on-surface-muted">
                    Spoiler &amp; akses penuh hanya terbuka bagi akun Pro aktif; akun Free melihat
                    kartu terkunci.
                  </p>
                </div>
              </label>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-full bg-primary py-md font-label text-label-md text-on-primary transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Simpan & Umumkan Jadwal'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
