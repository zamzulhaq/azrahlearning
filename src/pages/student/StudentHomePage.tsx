import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '../../components/common/Avatar';
import { EmptyState } from '../../components/common/EmptyState';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { UpgradeProModal } from '../../components/common/UpgradeProModal';
import { RegularMaterialModal } from '../../components/reader/RegularMaterialModal';
import { SessionDetailModal } from '../../components/session/SessionDetailModal';
import { CLASS_MAP } from '../../constants/classes';
import { useAuth } from '../../contexts/AuthContext';
import {
  calculateDiligencePercentage,
  subscribeOwnAllSubmissions,
  subscribeStudentAssignments,
} from '../../services/assignmentService';
import { subscribeRegularMaterialsForStudent } from '../../services/materialService';
import { getProRemainingText } from '../../services/proService';
import {
  computeUpcomingAttendingReminders,
  ensureRsvpReminderNotifications,
  subscribeStudentRsvps,
} from '../../services/rsvpService';
import {
  calculateAttendanceStats,
  subscribeProSessionPreviews,
  subscribeStudentAttendances,
  subscribeStudentProSessions,
  subscribeStudentRegularSessions,
} from '../../services/sessionService';
import type {
  Assignment,
  AttendanceRecord,
  ClassSession,
  ProSessionPreview,
  RegularMaterial,
  SessionRsvp,
  Submission,
} from '../../types';
import { formatDateID, formatDateTimeID, isPastDeadline } from '../../utils/format';

const SESSION_COVERS = [
  '/stitch-assets/detail_pertemuan_img_1.png',
  '/stitch-assets/onboarding_apk_3_slide_azrah_learning_space_img_1.png',
  '/stitch-assets/landing_page_playful_editorial_azrah_store_img_1.png',
];

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return 'Selamat pagi,';
  if (hour < 15) return 'Selamat siang,';
  if (hour < 18) return 'Selamat sore,';
  return 'Selamat malam,';
}

export function StudentHomePage() {
  const { profile, proMembership, isProActive } = useAuth();
  const [regularSessions, setRegularSessions] = useState<ClassSession[]>([]);
  const [proSessions, setProSessions] = useState<ClassSession[]>([]);
  const [lockedProPreviews, setLockedProPreviews] = useState<ProSessionPreview[]>([]);
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [mySubmissions, setMySubmissions] = useState<Submission[]>([]);
  const [regularMaterials, setRegularMaterials] = useState<RegularMaterial[]>([]);
  const [rsvpMap, setRsvpMap] = useState<Record<string, SessionRsvp>>({});
  const [dismissedBannerIds, setDismissedBannerIds] = useState<string[]>([]);

  const [selectedSession, setSelectedSession] = useState<ClassSession | null>(null);
  const [activeRegularMaterial, setActiveRegularMaterial] = useState<RegularMaterial | null>(null);
  const [upgradeModal, setUpgradeModal] = useState<{ open: boolean; title?: string }>({
    open: false,
  });

  useEffect(() => {
    if (!profile) return;
    const unsubs: Array<() => void> = [
      subscribeStudentRegularSessions(profile.classId, setRegularSessions),
      subscribeStudentAttendances(profile.uid, setAttendances),
      subscribeStudentAssignments(profile.classId, setAssignments),
      subscribeOwnAllSubmissions(profile.uid, setMySubmissions),
      subscribeRegularMaterialsForStudent(profile.classId, setRegularMaterials),
      subscribeStudentRsvps(profile.uid, setRsvpMap),
    ];

    if (isProActive) {
      unsubs.push(subscribeStudentProSessions(profile.classId, setProSessions));
      setLockedProPreviews([]);
    } else {
      setProSessions([]);
      unsubs.push(subscribeProSessionPreviews(profile.classId, setLockedProPreviews));
    }

    return () => unsubs.forEach((u) => u());
  }, [profile, isProActive]);

  const allAccessibleSessions = useMemo(
    () =>
      [...regularSessions, ...proSessions].sort(
        (a, b) => (a.sessionDate?.toMillis?.() ?? 0) - (b.sessionDate?.toMillis?.() ?? 0)
      ),
    [regularSessions, proSessions]
  );

  const attendanceStats = useMemo(
    () => calculateAttendanceStats(allAccessibleSessions, attendances),
    [allAccessibleSessions, attendances]
  );

  const submittedAssignmentIds = useMemo(
    () => new Set(mySubmissions.map((s) => s.assignmentId)),
    [mySubmissions]
  );

  const classSubmittedCount = useMemo(
    () => assignments.filter((a) => submittedAssignmentIds.has(a.id)).length,
    [assignments, submittedAssignmentIds]
  );

  const diligencePct = calculateDiligencePercentage(classSubmittedCount, assignments.length);
  const classMeta = profile ? CLASS_MAP[profile.classId] : undefined;

  const activeReminders = useMemo(
    () => computeUpcomingAttendingReminders(allAccessibleSessions, rsvpMap),
    [allAccessibleSessions, rsvpMap]
  );

  useEffect(() => {
    if (!profile || activeReminders.length === 0) return;
    ensureRsvpReminderNotifications(profile.uid, activeReminders).catch(() => {});
  }, [profile, activeReminders]);

  const visibleBannerReminders = useMemo(
    () =>
      activeReminders.filter(
        (rem) => !dismissedBannerIds.includes(`${rem.sessionId}_${rem.phase}`)
      ),
    [activeReminders, dismissedBannerIds]
  );

  // Compute Donut Progress Ring percentage
  const donutPct =
    assignments.length > 0
      ? diligencePct
      : attendanceStats.totalSessions > 0
        ? attendanceStats.percentage
        : 0;
  const donutCircumference = 201;
  const donutOffset = Math.round(donutCircumference - (donutCircumference * donutPct) / 100);

  const progressHeadline =
    donutPct >= 80
      ? 'Hebat, progres belajarmu hampir tuntas!'
      : donutPct >= 40
        ? 'Terus konsisten ikuti sesi dan tugasmu!'
        : 'Yuk mulai progres belajarmu minggu ini!';

  return (
    <div className="flex flex-col gap-section-y">
      {/* Section 1: Kartu Sapaan & Identitas Murid */}
      <section className="flex items-center justify-between gap-md">
        <div className="flex min-w-0 items-center gap-md">
          <Avatar
            name={profile?.fullName || 'Murid'}
            avatarColor={profile?.avatarColor}
            avatarUrl={profile?.avatarUrl}
            size="md"
            isPro={isProActive}
          />
          <div className="flex min-w-0 flex-col">
            <span className="font-caption text-caption text-light-on-surface-muted">
              {getTimeGreeting()}
            </span>
            <h1 className="truncate font-headline text-headline-md text-light-on-surface">
              {profile?.fullName}
            </h1>
            <div className="flex flex-wrap items-center gap-xs">
              <span className="font-caption text-caption text-primary">{classMeta?.name}</span>
              {isProActive && (
                <span className="font-caption text-caption text-reader-terracotta">
                  • {getProRemainingText(proMembership)}
                </span>
              )}
            </div>
          </div>
        </div>

        {!isProActive && (
          <button
            type="button"
            onClick={() => setUpgradeModal({ open: true })}
            className="shrink-0 rounded-full bg-primary px-md py-sm font-label text-label-sm text-on-primary transition-transform duration-state-change hover:opacity-90 active:scale-95"
          >
            Upgrade Pro
          </button>
        )}
      </section>

      {/* Section 2: Banner Pengingat Kelas Otomatis (H-1 & <60 min) */}
      {visibleBannerReminders.length > 0 && (
        <section aria-label="Pengingat kelas otomatis" className="flex flex-col gap-sm">
          {visibleBannerReminders.map((rem) => {
            const key = `${rem.sessionId}_${rem.phase}`;
            const targetSession = allAccessibleSessions.find((s) => s.id === rem.sessionId);
            const isSoon = rem.phase === 'soon';
            return (
              <div
                key={key}
                className="flex items-start justify-between gap-md rounded-card bg-reader-terracotta p-lg text-on-reader-terracotta"
              >
                <button
                  type="button"
                  onClick={() => targetSession && setSelectedSession(targetSession)}
                  className="flex min-w-0 flex-1 flex-col gap-xs text-left"
                >
                  <span className="self-start rounded-full bg-primary/45 px-sm py-xs font-caption text-caption text-on-reader-terracotta">
                    {isSoon ? 'Mulai < 1 Jam Lagi' : 'Pengingat H-1'}
                  </span>
                  <p className="font-label text-label-sm text-pretty text-on-reader-terracotta">
                    {rem.message}
                  </p>
                </button>
                <button
                  type="button"
                  aria-label="Tutup pengingat"
                  onClick={() => setDismissedBannerIds((prev) => [...prev, key])}
                  className="rounded-full p-xs text-on-reader-terracotta/80 hover:text-on-reader-terracotta"
                >
                  <MaterialIcon name="close" className="text-title-md" />
                </button>
              </div>
            );
          })}
        </section>
      )}

      {/* Section 3: Kartu Progres Donut (Deep Indigo Card) */}
      <section
        aria-label="Ringkasan statistik belajar"
        className="relative flex items-center justify-between gap-md overflow-hidden rounded-card bg-reader-espresso p-lg text-on-reader-espresso"
      >
        {/* Decorative subtle ring */}
        <div
          className="pointer-events-none absolute -top-6 -left-6 h-24 w-24 rounded-full border-4 border-light-surface/10"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col items-start gap-sm">
          <div className="flex flex-col gap-xs">
            <h2 className="font-title text-title-md text-balance text-on-reader-espresso">
              {progressHeadline}
            </h2>
            <p className="font-caption text-caption text-reader-text-secondary tabular-nums">
              Kehadiran {attendanceStats.percentage}% ({attendanceStats.hadirCount}/
              {attendanceStats.totalSessions} sesi) • Tugas {diligencePct}% ({classSubmittedCount}/
              {assignments.length} selesai)
            </p>
          </div>
          <Link
            to="/student/tasks"
            className="inline-flex items-center justify-center rounded-full bg-accent-amber px-lg py-sm font-label text-label-sm text-primary transition-transform duration-state-change hover:opacity-90 active:scale-95"
          >
            Lihat Tugas
          </Link>
        </div>

        {/* Circular Donut Progress Ring */}
        <div className="relative z-10 flex h-20 w-20 shrink-0 items-center justify-center">
          <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" aria-hidden="true">
            <circle
              cx="40"
              cy="40"
              r="32"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              className="text-on-reader-espresso/20"
            />
            <circle
              cx="40"
              cy="40"
              r="32"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={donutCircumference}
              strokeDashoffset={donutOffset}
              className="text-accent-amber transition-all duration-500"
            />
          </svg>
          <span className="absolute font-label text-label-md text-on-reader-espresso tabular-nums">
            {donutPct}%
          </span>
        </div>
      </section>

      {/* Section 4: Carousel Horizontal Jadwal & Spoiler Sesi */}
      <section className="flex flex-col gap-md">
        <div className="flex items-center justify-between">
          <h2 className="font-title text-title-md text-light-on-surface">
            Jadwal &amp; Spoiler Sesi
          </h2>
          <Link
            to="/student/kelas"
            className="font-label text-label-sm text-primary hover:underline"
          >
            Ruang Kelas →
          </Link>
        </div>

        {allAccessibleSessions.length === 0 && lockedProPreviews.length === 0 ? (
          <EmptyState
            icon="calendar_month"
            title="Belum ada jadwal pertemuan"
            description="Jadwal sesi dan spoiler materi dari Mentor akan tampil di sini."
          />
        ) : (
          <div className="no-scrollbar -mx-screen-x flex gap-card-gap overflow-x-auto px-screen-x pb-xs">
            {allAccessibleSessions.map((session, idx) => {
              const rsvp = rsvpMap[session.id];
              const coverSrc = SESSION_COVERS[idx % SESSION_COVERS.length];
              return (
                <Link
                  key={session.id}
                  to={`/student/kelas/${session.id}`}
                  className="flex w-60 shrink-0 flex-col overflow-hidden rounded-card border border-light-outline bg-light-surface transition-colors duration-state-change hover:border-primary"
                >
                  <div className="relative h-28 bg-light-surface-muted">
                    <img
                      src={coverSrc}
                      alt={session.title}
                      className="h-full w-full object-cover"
                    />
                    <span
                      className={`absolute top-sm left-sm rounded-full px-sm py-xs font-caption text-caption ${
                        session.isProOnly
                          ? 'bg-accent-amber text-primary'
                          : 'bg-primary text-on-primary'
                      }`}
                    >
                      {session.isProOnly ? 'Kelas Pro' : 'Sesi Kelas'}
                    </span>

                    <span
                      className={`absolute bottom-sm left-sm rounded-full px-sm py-xs font-caption text-caption ${
                        rsvp?.status === 'attending'
                          ? 'bg-accent-sage text-primary'
                          : rsvp?.status === 'excused'
                            ? 'bg-accent-amber text-primary'
                            : 'bg-light-surface/95 text-primary'
                      }`}
                    >
                      {rsvp?.status === 'attending'
                        ? '✓ Ikut Hadir'
                        : rsvp?.status === 'excused'
                          ? 'Izin'
                          : 'Belum Konfirmasi'}
                    </span>
                  </div>
                  <div className="flex flex-col gap-xs p-md">
                    <h3 className="truncate font-label text-label-md text-light-on-surface">
                      {session.title}
                    </h3>
                    <p className="font-caption text-caption text-light-on-surface-muted">
                      {formatDateTimeID(session.sessionDate)}
                    </p>
                  </div>
                </Link>
              );
            })}

            {/* Locked Pro Extra Sessions for Free users */}
            {!isProActive &&
              lockedProPreviews.map((preview) => (
                <button
                  key={preview.id}
                  type="button"
                  onClick={() => setUpgradeModal({ open: true, title: preview.title })}
                  className="flex w-60 shrink-0 cursor-pointer flex-col overflow-hidden rounded-card border border-light-outline bg-light-surface text-left transition-colors duration-state-change hover:border-primary"
                >
                  <div className="relative h-28 bg-reader-terracotta">
                    <img
                      src="/stitch-assets/beranda_murid_img_1.png"
                      alt={preview.title}
                      className="h-full w-full object-cover opacity-50"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-primary/45">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-light-surface text-primary">
                        <MaterialIcon name="lock" className="text-title-md" />
                      </span>
                    </div>
                    <span className="absolute top-sm left-sm rounded-full bg-accent-amber px-sm py-xs font-caption text-caption text-primary">
                      Kelas Pro
                    </span>
                  </div>
                  <div className="flex flex-col gap-xs p-md">
                    <h3 className="truncate font-label text-label-md text-light-on-surface">
                      {preview.title}
                    </h3>
                    <p className="font-caption text-caption text-light-on-surface-muted">
                      Terkunci • {formatDateID(preview.sessionDate)}
                    </p>
                  </div>
                </button>
              ))}
          </div>
        )}
      </section>

      {/* Section 5: Daftar Materi Belajar Kelas */}
      <section className="flex flex-col gap-md">
        <div className="flex items-center justify-between">
          <h2 className="font-title text-title-md text-light-on-surface">Materi Belajar Kelas</h2>
          <Link to="/student/pro" className="font-label text-label-sm text-primary hover:underline">
            Semua Materi →
          </Link>
        </div>

        {regularMaterials.length === 0 ? (
          <EmptyState
            icon="menu_book"
            title="Belum ada materi bacaan reguler"
            description="Materi dan catatan pertemuan yang dibagikan Mentor untuk kelasmu akan tampil di sini."
          />
        ) : (
          <div className="flex flex-col gap-sm">
            {regularMaterials.slice(0, 3).map((mat) => (
              <button
                key={mat.id}
                type="button"
                onClick={() => setActiveRegularMaterial(mat)}
                className="flex w-full items-center justify-between gap-md rounded-card border border-light-outline bg-light-surface p-md text-left transition-colors duration-state-change hover:border-primary"
              >
                <div className="flex min-w-0 flex-col gap-xs">
                  <span className="self-start rounded-full bg-light-surface-muted px-sm py-xs font-caption text-caption text-light-on-surface-muted">
                    Materi Kelas
                  </span>
                  <h3 className="truncate font-label text-label-md text-light-on-surface">
                    {mat.title}
                  </h3>
                  <span className="truncate font-caption text-caption text-light-on-surface-muted">
                    {mat.teaser || formatDateID(mat.createdAt)}
                  </span>
                </div>
                <MaterialIcon
                  name="chevron_right"
                  className="shrink-0 text-title-md text-light-on-surface-muted"
                />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Section 6: Daftar Tugas Terbaru Kelasmu */}
      <section className="flex flex-col gap-md">
        <div className="flex items-center justify-between">
          <h2 className="font-title text-title-md text-light-on-surface">Tugas Terbaru Kelasmu</h2>
          <Link
            to="/student/tasks"
            className="font-label text-label-sm text-primary hover:underline"
          >
            Lihat Semua →
          </Link>
        </div>

        {assignments.length === 0 ? (
          <EmptyState
            icon="assignment"
            title="Belum ada tugas kelas"
            description="Saat Mentor membagikan tugas baru, kamu bisa langsung mengerjakannya dan mengejar Podium #1!"
          />
        ) : (
          <div className="flex flex-col gap-sm">
            {assignments.slice(0, 3).map((task) => {
              const isDone = submittedAssignmentIds.has(task.id);
              const overdue = !isDone && isPastDeadline(task.deadline);
              return (
                <Link
                  key={task.id}
                  to={`/student/tasks/${task.id}`}
                  className="flex items-center justify-between gap-md rounded-card border border-light-outline bg-light-surface p-md transition-colors duration-state-change hover:border-primary"
                >
                  <div className="flex min-w-0 flex-col gap-xs">
                    <div className="flex items-center gap-sm">
                      <span
                        className={`rounded-full px-sm py-xs font-caption text-caption ${
                          isDone
                            ? 'bg-accent-sage/35 text-primary'
                            : overdue
                              ? 'bg-pastel-pink/35 text-primary'
                              : 'bg-accent-amber/25 text-primary'
                        }`}
                      >
                        {isDone ? 'Terkumpul' : overdue ? 'Lewat Tenggat' : 'Aktif'}
                      </span>
                      <span className="font-caption text-caption text-light-on-surface-muted">
                        Tenggat: {formatDateID(task.deadline)}
                      </span>
                    </div>
                    <h3 className="truncate font-label text-label-md text-light-on-surface">
                      {task.title}
                    </h3>
                    <p className="truncate font-caption text-caption text-light-on-surface-muted">
                      {task.description}
                    </p>
                  </div>
                  <MaterialIcon
                    name="chevron_right"
                    className="shrink-0 text-title-md text-light-on-surface-muted"
                  />
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 7: Banner Promo Upgrade Pro */}
      {!isProActive && (
        <section className="flex flex-col gap-sm rounded-card bg-reader-espresso p-lg text-on-reader-espresso">
          <span className="self-start rounded-full bg-accent-amber px-sm py-xs font-caption text-caption text-primary">
            Eksklusif Anggota Pro
          </span>
          <h2 className="font-headline text-headline-md text-on-reader-espresso">
            Buka Akses Prompt .md &amp; Rekaman Kelas
          </h2>
          <p className="font-label text-label-sm text-pretty text-reader-text-secondary">
            Nikmati Editorial Reader, rekaman video Google Drive, kelas tambahan Pro, dan bingkai
            avatar pelangi.
          </p>
          <button
            type="button"
            onClick={() => setUpgradeModal({ open: true })}
            className="mt-xs self-start rounded-full bg-light-surface px-lg py-sm font-label text-label-sm text-primary transition-opacity hover:opacity-90"
          >
            Lihat Paket Pro
          </button>
        </section>
      )}

      {/* Modals */}
      {selectedSession && (
        <SessionDetailModal
          session={selectedSession}
          currentRsvp={rsvpMap[selectedSession.id]}
          onClose={() => setSelectedSession(null)}
        />
      )}

      {activeRegularMaterial && (
        <RegularMaterialModal
          material={activeRegularMaterial}
          onClose={() => setActiveRegularMaterial(null)}
        />
      )}

      <UpgradeProModal
        open={upgradeModal.open}
        contextTitle={upgradeModal.title}
        onClose={() => setUpgradeModal({ open: false })}
      />
    </div>
  );
}
