import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { Avatar } from '../../components/common/Avatar';
import { CopyrightFooter } from '../../components/common/CopyrightFooter';
import { EmptyState } from '../../components/common/EmptyState';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { ATTENDANCE_META, CLASS_LIST, getClassName } from '../../constants/classes';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  saveMentorFeedback,
  subscribeAllAssignmentsAdmin,
  subscribeAllSubmissionsAdmin,
} from '../../services/assignmentService';
import { logoutCurrentUser } from '../../services/authService';
import { isProMembershipActive, subscribeAllProMemberships } from '../../services/proService';
import { subscribeSessionRsvpsAdmin } from '../../services/rsvpService';
import {
  recordAttendance,
  subscribeAllSessionsAdmin,
  subscribeSessionAttendances,
} from '../../services/sessionService';
import { subscribeAllStudents } from '../../services/userService';
import type {
  Assignment,
  AttendanceRecord,
  AttendanceStatus,
  ClassId,
  ClassSession,
  ProMembership,
  SessionRsvp,
  Submission,
  UserProfile,
} from '../../types';
import { formatDateTimeID, formatTimeShortID } from '../../utils/format';

/**
 * Compact Admin UI rendered automatically on Native Android APK
 * (Capacitor.isNativePlatform() === true).
 */
export function AdminMobileFieldApp() {
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'attendance' | 'tasks'>('attendance');
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [proMap, setProMap] = useState<Record<string, ProMembership>>({});
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);

  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [sessionAttendances, setSessionAttendances] = useState<Record<string, AttendanceRecord>>(
    {}
  );
  const [sessionRsvps, setSessionRsvps] = useState<Record<string, SessionRsvp>>({});

  const [taskClassFilter, setTaskClassFilter] = useState<'all' | ClassId>('all');
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('');
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    const unsubs = [
      subscribeAllSessionsAdmin((list) => {
        setSessions(list);
        setSelectedSessionId((prev) => prev || list[0]?.id || '');
      }),
      subscribeAllStudents(setStudents),
      subscribeAllProMemberships(setProMap),
      subscribeAllAssignmentsAdmin((list) => {
        setAssignments(list);
        setSelectedAssignmentId((prev) => prev || list[0]?.id || '');
      }),
      subscribeAllSubmissionsAdmin(setSubmissions),
    ];
    return () => unsubs.forEach((u) => u());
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

  const fieldMetrics = useMemo(() => {
    let rsvpAttending = 0;
    let rsvpExcused = 0;
    let rsvpNone = 0;
    let actualHadir = 0;
    let actualIzin = 0;
    let actualSakit = 0;
    let actualAlpha = 0;

    for (const st of eligibleStudents) {
      const rsvp = sessionRsvps[st.uid];
      if (rsvp?.status === 'attending') rsvpAttending += 1;
      else if (rsvp?.status === 'excused') rsvpExcused += 1;
      else rsvpNone += 1;

      const att = sessionAttendances[st.uid];
      if (att?.status === 'hadir') actualHadir += 1;
      else if (att?.status === 'izin') actualIzin += 1;
      else if (att?.status === 'sakit') actualSakit += 1;
      else if (att?.status === 'alpha') actualAlpha += 1;
    }

    return {
      rsvpAttending,
      rsvpExcused,
      rsvpNone,
      actualHadir,
      actualIzin,
      actualSakit,
      actualAlpha,
    };
  }, [eligibleStudents, sessionRsvps, sessionAttendances]);

  const filteredAssignments = useMemo(
    () =>
      taskClassFilter === 'all'
        ? assignments
        : assignments.filter((a) => a.classId === taskClassFilter),
    [assignments, taskClassFilter]
  );

  const selectedAssignment = useMemo(
    () =>
      filteredAssignments.find((a) => a.id === selectedAssignmentId) ||
      filteredAssignments[0] ||
      null,
    [filteredAssignments, selectedAssignmentId]
  );

  const taskSubmissions = useMemo(() => {
    if (!selectedAssignment) return [];
    return submissions
      .filter((s) => s.assignmentId === selectedAssignment.id)
      .sort((a, b) => (a.submittedAt?.toMillis?.() ?? 0) - (b.submittedAt?.toMillis?.() ?? 0));
  }, [submissions, selectedAssignment]);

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

  const handleSaveFeedback = async (sub: Submission) => {
    const draft = (feedbackDrafts[sub.id] ?? sub.mentorFeedback ?? '').trim();
    try {
      await saveMentorFeedback(sub.id, draft);
      showToast(`Review untuk ${sub.studentName} tersimpan!`, 'success');
    } catch {
      showToast('Gagal menyimpan review.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface font-body antialiased">
      <div className="mx-auto flex min-h-screen max-w-md flex-col pb-24 sm:max-w-lg">
        {/* Compact Native Field Header */}
        <header className="pt-safe sticky top-0 z-30 border-b border-light-outline bg-reader-espresso px-screen-x py-lg text-on-reader-espresso">
          <div className="flex items-center justify-between gap-md">
            <div>
              <div className="flex items-center gap-sm">
                <span className="font-title text-headline-md text-on-reader-espresso">
                  Azrah Mentor
                </span>
                <span className="inline-flex items-center gap-xs rounded-full bg-accent-amber px-sm py-xs font-caption text-caption font-bold text-primary">
                  <MaterialIcon name="smartphone" className="text-caption" />
                  Mode Lapangan APK
                </span>
              </div>
              <p className="mt-xs font-caption text-caption text-reader-text-secondary">
                {profile?.fullName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => logoutCurrentUser()}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-light-surface/15 text-on-reader-espresso hover:bg-light-surface/25"
              aria-label="Keluar Admin"
            >
              <MaterialIcon name="logout" className="text-title-md" />
            </button>
          </div>
        </header>

        <main className="flex flex-1 flex-col gap-section-y px-screen-x pt-lg">
          {/* Desktop Master Settings Notice */}
          <div className="flex items-start gap-md rounded-card border border-light-outline bg-light-surface-muted p-md">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-pastel-lilac/40 text-primary">
              <MaterialIcon name="laptop_mac" className="text-title-md" />
            </span>
            <div>
              <p className="font-label text-label-sm text-primary">
                Mode Operasional Mentoring Lapangan
              </p>
              <p className="mt-xs font-caption text-caption text-light-on-surface-muted">
                Master Setting (ACC Akun, Buat Akun Murid, Mutasi Kelas, Reset Password, &amp; Pro
                Manager) dikelola melalui <strong className="text-primary">Web Browser Desktop</strong>.
              </p>
            </div>
          </div>

          {tab === 'attendance' ? (
            <section className="flex flex-col gap-md">
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">
                  Pilih Sesi Pertemuan (Reguler &amp; Pro)
                </label>
                <select
                  value={selectedSessionId}
                  onChange={(e) => setSelectedSessionId(e.target.value)}
                  className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-label text-label-sm text-primary focus:border-reader-terracotta focus:outline-none"
                >
                  {sessions.length === 0 && <option value="">Belum ada jadwal sesi</option>}
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.isProOnly ? '[PRO] ' : ''}
                      {s.title} — {getClassName(s.classId)} ({formatDateTimeID(s.sessionDate)})
                    </option>
                  ))}
                </select>
              </div>

              {selectedSession && (
                <div className="flex flex-col gap-sm">
                  <div className="rounded-card bg-reader-terracotta p-lg text-on-reader-terracotta">
                    <div className="flex items-center gap-sm">
                      <span className="rounded-full bg-primary/45 px-sm py-xs font-caption text-caption">
                        {getClassName(selectedSession.classId)}
                      </span>
                      {selectedSession.isProOnly && (
                        <span className="inline-flex items-center gap-xs rounded-full bg-accent-amber px-sm py-xs font-caption text-caption font-bold text-primary">
                          <MaterialIcon name="workspace_premium" filled className="text-caption" />
                          Kelas Pro
                        </span>
                      )}
                    </div>
                    <h2 className="mt-sm font-headline text-headline-md">
                      {selectedSession.title}
                    </h2>
                    <p className="mt-xs font-caption text-caption text-reader-text-secondary">
                      {formatDateTimeID(selectedSession.sessionDate)} • {eligibleStudents.length}{' '}
                      murid
                    </p>
                  </div>

                  {/* Separated RSVP vs Actual Attendance Summary Cards */}
                  <div className="grid grid-cols-2 gap-sm">
                    <div className="rounded-card border border-light-outline bg-light-surface-muted p-md">
                      <p className="flex items-center gap-xs font-caption text-caption font-bold text-reader-terracotta uppercase">
                        <MaterialIcon name="event_upcoming" className="text-label-sm" />
                        RSVP (Sebelum)
                      </p>
                      <p className="mt-xs font-label text-label-md text-primary">
                        {fieldMetrics.rsvpAttending} Ikut Hadir
                      </p>
                      <p className="mt-xs font-caption text-caption text-light-on-surface-muted">
                        {fieldMetrics.rsvpExcused} Izin • {fieldMetrics.rsvpNone} Belum
                      </p>
                    </div>

                    <div className="rounded-card border border-light-outline bg-accent-sage/25 p-md">
                      <p className="flex items-center gap-xs font-caption text-caption font-bold text-primary uppercase">
                        <MaterialIcon name="fact_check" className="text-label-sm" />
                        Absensi Aktual
                      </p>
                      <p className="mt-xs font-label text-label-md text-primary">
                        {fieldMetrics.actualHadir} Hadir Aktual
                      </p>
                      <p className="mt-xs font-caption text-caption text-light-on-surface-muted">
                        I:{fieldMetrics.actualIzin} • S:{fieldMetrics.actualSakit} • A:
                        {fieldMetrics.actualAlpha}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {eligibleStudents.length === 0 ? (
                <EmptyState
                  icon="event_available"
                  title="Belum ada murid pada sesi ini"
                  description="Pilih sesi lain atau tambahkan sesi baru melalui Web Browser Desktop."
                />
              ) : (
                <div className="flex flex-col gap-sm">
                  {eligibleStudents.map((st) => {
                    const currentStatus = sessionAttendances[st.uid]?.status;
                    const rsvp = sessionRsvps[st.uid];
                    const isPro = isProMembershipActive(proMap[st.uid]);
                    return (
                      <div
                        key={st.uid}
                        className="rounded-card border border-light-outline bg-light-surface p-md"
                      >
                        <div className="flex items-start gap-md">
                          <Avatar
                            name={st.fullName}
                            avatarColor={st.avatarColor}
                            size="sm"
                            isPro={isPro}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-label text-label-md text-primary">
                              {st.fullName}
                            </p>
                            <p className="font-caption text-caption text-light-on-surface-muted">
                              {getClassName(st.classId)}
                            </p>
                            <div className="mt-xs">
                              {rsvp?.status === 'attending' ? (
                                <span className="inline-flex items-center gap-xs rounded-full bg-accent-sage/35 px-sm py-0.5 font-caption text-caption font-bold text-primary">
                                  ✓ Konfirmasi Hadir
                                </span>
                              ) : rsvp?.status === 'excused' ? (
                                <span className="inline-flex items-center gap-xs rounded-full bg-accent-amber/30 px-sm py-0.5 font-caption text-caption font-bold text-primary">
                                  Izin{rsvp.excuseNote ? `: "${rsvp.excuseNote}"` : ''}
                                </span>
                              ) : (
                                <span className="inline-flex rounded-full bg-light-surface-muted px-sm py-0.5 font-caption text-caption text-light-on-surface-muted">
                                  Belum Konfirmasi RSVP
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="mt-md grid grid-cols-4 gap-xs">
                          {(['hadir', 'izin', 'sakit', 'alpha'] as AttendanceStatus[]).map((status) => {
                            const active = currentStatus === status;
                            const meta = ATTENDANCE_META[status];
                            return (
                              <button
                                key={status}
                                type="button"
                                onClick={() => handleMarkAttendance(st.uid, status)}
                                className={clsx(
                                  'rounded-full py-sm font-caption text-caption font-bold transition active:scale-95',
                                  active
                                    ? meta.activeBg
                                    : 'bg-light-surface-muted text-light-on-surface-muted'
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
            </section>
          ) : (
            <section className="flex flex-col gap-md">
              {/* Class Filter Chips */}
              <div className="no-scrollbar flex gap-xs overflow-x-auto pb-xs">
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    ...CLASS_LIST.map((c) => ({ id: c.id, label: c.shortName })),
                  ] as const
                ).map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setTaskClassFilter(chip.id)}
                    className={clsx(
                      'shrink-0 rounded-full px-md py-sm font-label text-label-sm transition-colors',
                      taskClassFilter === chip.id
                        ? 'bg-primary text-on-primary'
                        : 'bg-light-surface-muted text-light-on-surface-muted'
                    )}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">
                  Pilih Tugas untuk Direview
                </label>
                <select
                  value={selectedAssignment?.id || ''}
                  onChange={(e) => setSelectedAssignmentId(e.target.value)}
                  className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-label text-label-sm text-primary focus:border-reader-terracotta focus:outline-none"
                >
                  {filteredAssignments.length === 0 && (
                    <option value="">Belum ada tugas pada kelas ini</option>
                  )}
                  {filteredAssignments.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title} ({getClassName(a.classId)})
                    </option>
                  ))}
                </select>
              </div>

              {taskSubmissions.length === 0 ? (
                <EmptyState
                  icon="assignment_turned_in"
                  title="Belum ada pengumpulan"
                  description="Jawaban murid yang masuk akan muncul di sini sesuai urutan Podium."
                />
              ) : (
                <div className="flex flex-col gap-md">
                  {taskSubmissions.map((sub, idx) => {
                    const rank = idx + 1;
                    const topRank = rank <= 3 ? (rank as 1 | 2 | 3) : undefined;
                    const isLink =
                      sub.content.startsWith('http://') || sub.content.startsWith('https://');
                    const isImg =
                      sub.content.startsWith('data:image') ||
                      /\.(png|jpe?g|webp|gif)(\?|$)/i.test(sub.content);

                    return (
                      <div
                        key={sub.id}
                        className="rounded-card border border-light-outline bg-light-surface p-md"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-md">
                            <Avatar
                              name={sub.studentName}
                              avatarColor={sub.avatarColor}
                              size="sm"
                              isPro={sub.isProSnapshot}
                              showCrown={rank === 1 || rank === 2}
                              rankBadge={topRank}
                            />
                            <div>
                              <div className="flex flex-wrap items-center gap-xs">
                                <p className="font-label text-label-sm text-primary">
                                  {sub.studentName} (#{rank})
                                </p>
                                {(sub.submissionCount ?? 1) > 1 && (
                                  <span className="rounded-full bg-accent-amber/30 px-sm py-0.5 font-caption text-caption font-bold text-primary">
                                    Diunggah {sub.submissionCount}x
                                  </span>
                                )}
                              </div>
                              <p className="font-caption text-caption text-light-on-surface-muted">
                                {formatTimeShortID(sub.submittedAt)}
                              </p>
                            </div>
                          </div>
                          {sub.mentorFeedback && (
                            <MaterialIcon
                              name="check_circle"
                              filled
                              className="text-title-md text-reader-terracotta"
                            />
                          )}
                        </div>

                        <div className="mt-md rounded-control bg-light-surface-muted p-md font-body text-label-sm text-light-on-surface">
                          {isImg ? (
                            <img
                              src={sub.content}
                              alt={sub.studentName}
                              className="max-h-48 rounded-sm object-contain"
                            />
                          ) : isLink ? (
                            <a
                              href={sub.content}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-xs break-all font-label text-label-sm text-reader-terracotta underline"
                            >
                              {sub.fileName || sub.content}
                              <MaterialIcon name="open_in_new" className="shrink-0 text-label-md" />
                            </a>
                          ) : (
                            <p className="leading-relaxed whitespace-pre-wrap">{sub.content}</p>
                          )}
                        </div>

                        <div className="mt-md flex gap-sm">
                          <input
                            type="text"
                            value={feedbackDrafts[sub.id] ?? sub.mentorFeedback ?? ''}
                            onChange={(e) =>
                              setFeedbackDrafts((prev) => ({ ...prev, [sub.id]: e.target.value }))
                            }
                            placeholder="Catatan mentor..."
                            className="flex-1 rounded-full border border-light-outline bg-light-surface px-md py-sm font-body text-label-sm focus:border-primary focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveFeedback(sub)}
                            className="inline-flex items-center gap-xs rounded-full bg-primary px-md py-sm font-label text-label-sm text-on-primary"
                          >
                            <MaterialIcon name="save" className="text-label-md" />
                            <span>Simpan</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          <CopyrightFooter />
        </main>

        {/* Floating Dark Pill 2-Tab Bottom Dock for Field Mentoring */}
        <div className="pb-safe pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-screen-x">
          <nav className="pointer-events-auto grid w-full max-w-sm grid-cols-2 gap-sm rounded-full bg-primary p-sm shadow-lg">
            <button
              type="button"
              onClick={() => setTab('attendance')}
              className={clsx(
                'inline-flex items-center justify-center gap-xs rounded-full py-sm font-label text-label-sm transition-colors',
                tab === 'attendance'
                  ? 'bg-light-surface text-primary'
                  : 'text-on-primary/75 hover:text-on-primary'
              )}
            >
              <MaterialIcon
                name="event_available"
                filled={tab === 'attendance'}
                className="text-title-md"
              />
              <span>Presensi Sesi</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('tasks')}
              className={clsx(
                'inline-flex items-center justify-center gap-xs rounded-full py-sm font-label text-label-sm transition-colors',
                tab === 'tasks'
                  ? 'bg-light-surface text-primary'
                  : 'text-on-primary/75 hover:text-on-primary'
              )}
            >
              <MaterialIcon
                name="assignment_turned_in"
                filled={tab === 'tasks'}
                className="text-title-md"
              />
              <span>Review Tugas</span>
            </button>
          </nav>
        </div>
      </div>
    </div>
  );
}
