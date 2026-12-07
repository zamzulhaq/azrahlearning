import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import clsx from 'clsx';
import { EmptyState } from '../../components/common/EmptyState';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { NotificationBell } from '../../components/common/NotificationBell';
import { UpgradeProModal } from '../../components/common/UpgradeProModal';
import { DriveVideoModal } from '../../components/reader/DriveVideoModal';
import { EditorialReaderView } from '../../components/reader/EditorialReaderView';
import { RegularMaterialModal } from '../../components/reader/RegularMaterialModal';
import { SessionRsvpPanel } from '../../components/session/SessionRsvpPanel';
import { ATTENDANCE_META, getClassName } from '../../constants/classes';
import { useAuth } from '../../contexts/AuthContext';
import {
  subscribeOwnAllSubmissions,
  subscribeStudentAssignments,
} from '../../services/assignmentService';
import { subscribeRegularMaterialsForStudent } from '../../services/materialService';
import {
  subscribeProCatalogForStudent,
  subscribeProMaterialsForStudent,
} from '../../services/proService';
import { subscribeStudentRsvps } from '../../services/rsvpService';
import {
  isSessionDone,
  subscribeSessionById,
  subscribeStudentAttendances,
  subscribeStudentProSessions,
  subscribeStudentRegularSessions,
} from '../../services/sessionService';
import type {
  Assignment,
  AttendanceRecord,
  ClassSession,
  ProCatalogItem,
  ProMaterial,
  RegularMaterial,
  SessionRsvp,
  Submission,
} from '../../types';
import { formatDateID, formatDateTimeID, formatTimeShortID, isPastDeadline } from '../../utils/format';

export function SessionDetailPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { profile, isProActive } = useAuth();

  const [session, setSession] = useState<ClassSession | null>(null);
  const [regularSessions, setRegularSessions] = useState<ClassSession[]>([]);
  const [proSessions, setProSessions] = useState<ClassSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);
  const [rsvpMap, setRsvpMap] = useState<Record<string, SessionRsvp>>({});
  const [regularMaterials, setRegularMaterials] = useState<RegularMaterial[]>([]);
  const [proMaterials, setProMaterials] = useState<ProMaterial[]>([]);
  const [proCatalog, setProCatalog] = useState<ProCatalogItem[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [mySubmissions, setMySubmissions] = useState<Submission[]>([]);

  // Reader / Preview modals
  const [activeRegular, setActiveRegular] = useState<RegularMaterial | null>(null);
  const [activeReader, setActiveReader] = useState<ProMaterial | null>(null);
  const [activeVideo, setActiveVideo] = useState<ProMaterial | null>(null);
  const [upgradeModal, setUpgradeModal] = useState<{ open: boolean; title?: string }>({
    open: false,
  });

  useEffect(() => {
    if (!sessionId || !profile) return;
    setLoading(true);
    const unsubs: Array<() => void> = [
      subscribeSessionById(sessionId, (item) => {
        setSession(item);
        setLoading(false);
      }),
      subscribeStudentRegularSessions(profile.classId, setRegularSessions),
      subscribeStudentAttendances(profile.uid, setAttendances),
      subscribeStudentRsvps(profile.uid, setRsvpMap),
      subscribeRegularMaterialsForStudent(profile.classId, setRegularMaterials),
      subscribeStudentAssignments(profile.classId, setAssignments),
      subscribeOwnAllSubmissions(profile.uid, setMySubmissions),
    ];

    if (isProActive) {
      unsubs.push(subscribeStudentProSessions(profile.classId, setProSessions));
      unsubs.push(subscribeProMaterialsForStudent(profile.classId, setProMaterials));
      setProCatalog([]);
    } else {
      setProSessions([]);
      setProMaterials([]);
      unsubs.push(subscribeProCatalogForStudent(profile.classId, setProCatalog));
    }

    return () => unsubs.forEach((u) => u());
  }, [sessionId, profile, isProActive]);

  const currentRsvp = sessionId ? rsvpMap[sessionId] || null : null;

  const myAttendance = useMemo(
    () => attendances.find((a) => a.sessionId === sessionId) || null,
    [attendances, sessionId]
  );

  const sessionRegularMaterials = useMemo(
    () => regularMaterials.filter((m) => m.sessionId === sessionId),
    [regularMaterials, sessionId]
  );

  const sessionProItems = useMemo(() => {
    const source: Array<ProMaterial | ProCatalogItem> = isProActive ? proMaterials : proCatalog;
    return source.filter((m) => m.sessionId === sessionId);
  }, [isProActive, proMaterials, proCatalog, sessionId]);

  const sessionAssignments = useMemo(
    () => assignments.filter((a) => a.sessionId === sessionId),
    [assignments, sessionId]
  );

  const submittedIds = useMemo(
    () => new Set(mySubmissions.map((s) => s.assignmentId)),
    [mySubmissions]
  );

  const totalMaterialsCount = sessionRegularMaterials.length + sessionProItems.length;

  const sessionOrderNumber = useMemo(() => {
    if (!sessionId) return 0;
    const sorted = [...regularSessions, ...proSessions].sort(
      (a, b) => (a.sessionDate?.toMillis?.() ?? 0) - (b.sessionDate?.toMillis?.() ?? 0)
    );
    const idx = sorted.findIndex((s) => s.id === sessionId);
    return idx >= 0 ? idx + 1 : 0;
  }, [regularSessions, proSessions, sessionId]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center font-body text-body-md text-light-on-surface-muted">
        Memuat detail pertemuan...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="px-screen-x pt-lg">
        <button
          type="button"
          onClick={() => navigate('/student/kelas')}
          className="mb-lg inline-flex items-center gap-xs rounded-full bg-light-surface-muted px-md py-sm font-label text-label-sm text-primary"
        >
          <MaterialIcon name="arrow_back" className="text-title-md" />
          Kembali ke Kelas
        </button>
        <EmptyState
          icon="lock"
          title="Pertemuan tidak tersedia"
          description="Sesi ini mungkin sudah dihapus atau khusus anggota Pro."
        />
      </div>
    );
  }

  const done = isSessionDone(session);

  return (
    <div className="flex flex-col pb-lg">
      {/* Minimal Contextual Top Bar (Matches Stitch detail_pertemuan.html) */}
      <header className="pt-safe flex items-center justify-between px-screen-x pt-lg pb-md">
        <button
          type="button"
          onClick={() => navigate('/student/kelas')}
          aria-label="Kembali ke Ruang Kelas"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-light-surface-muted text-light-on-surface transition-colors duration-state-change hover:bg-light-outline"
        >
          <MaterialIcon name="arrow_back" className="text-title-md" />
        </button>
        <span className="font-label text-label-md text-light-on-surface">Detail Pertemuan</span>
        <NotificationBell compact />
      </header>

      <div className="flex flex-col gap-section-y px-screen-x">
        {/* Section 1: Framed Hero Image Card + Title + Metadata Chips */}
        <section className="flex flex-col gap-md">
          <div className="relative h-56 overflow-hidden rounded-card bg-light-surface-muted">
            <img
              src="/stitch-assets/detail_pertemuan_img_1.png"
              alt={session.title}
              className="h-full w-full object-cover"
            />
            <span className="absolute top-md right-md flex h-10 w-10 items-center justify-center rounded-full bg-light-surface text-primary shadow-sm">
              <MaterialIcon
                name={session.isProOnly ? 'workspace_premium' : 'school'}
                className="text-title-md"
              />
            </span>
            <span className="absolute bottom-md left-md rounded-full bg-light-surface px-md py-sm font-caption text-caption text-light-on-surface shadow-sm">
              {formatDateTimeID(session.sessionDate)}
            </span>
            <div className="absolute right-md bottom-md flex items-center gap-sm">
              <a
                href="#materi-sesi"
                aria-label="Lihat materi sesi"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-amber text-primary shadow-sm hover:opacity-90"
              >
                <MaterialIcon name="menu_book" className="text-title-md" />
              </a>
              <a
                href="#tugas-sesi"
                aria-label="Lihat tugas sesi"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-amber text-primary shadow-sm hover:opacity-90"
              >
                <MaterialIcon name="assignment" className="text-title-md" />
              </a>
            </div>
          </div>

          <h1 className="font-headline text-headline-lg text-balance text-light-on-surface">
            {session.title}
          </h1>

          <div className="flex flex-wrap items-center gap-sm">
            {sessionOrderNumber > 0 && (
              <span className="rounded-full bg-light-surface-muted px-md py-xs font-caption text-caption text-light-on-surface-muted">
                Pertemuan {sessionOrderNumber}
              </span>
            )}
            {session.isProOnly && (
              <span className="rounded-full bg-accent-amber px-md py-xs font-caption text-caption font-bold text-primary">
                Kelas Pro
              </span>
            )}
            <span
              className={`rounded-full px-md py-xs font-caption text-caption ${
                done
                  ? 'bg-accent-sage/25 text-primary'
                  : 'bg-accent-amber/25 text-primary'
              }`}
            >
              {done ? 'Sudah Selesai' : 'Akan Datang'}
            </span>
            <span className="rounded-full bg-light-surface-muted px-md py-xs font-caption text-caption text-light-on-surface-muted">
              {getClassName(session.classId)}
            </span>
            <span className="rounded-full bg-light-surface-muted px-md py-xs font-caption text-caption text-light-on-surface-muted">
              {totalMaterialsCount} Materi
            </span>
            <span className="rounded-full bg-light-surface-muted px-md py-xs font-caption text-caption text-light-on-surface-muted">
              {sessionAssignments.length} Tugas
            </span>
          </div>

          <div className="flex flex-col gap-xs pt-xs">
            <h2 className="font-title text-title-md text-light-on-surface">
              Spoiler &amp; Ringkasan
            </h2>
            <p className="whitespace-pre-line font-label text-label-sm text-pretty text-light-on-surface-muted">
              {session.spoilerText || 'Ringkasan materi belum ditambahkan oleh Mentor.'}
            </p>
          </div>
        </section>

        {/* Section 2: Absensi Aktual & Konfirmasi Kehadiran (RSVP) */}
        <section className="flex flex-col gap-md">
          {(myAttendance || done) && (
            <div className="flex items-center justify-between gap-md rounded-card border border-light-outline bg-light-surface p-lg">
              <div className="flex items-center gap-md">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-accent-sage/35 text-primary">
                  <MaterialIcon name="fact_check" className="text-title-md" />
                </span>
                <div className="flex flex-col">
                  <span className="font-label text-label-md text-light-on-surface">
                    Absensi Aktual Pertemuan Ini
                  </span>
                  <span className="font-caption text-caption text-light-on-surface-muted">
                    {myAttendance
                      ? `Dicatat Mentor pada ${formatTimeShortID(myAttendance.recordedAt)}`
                      : 'Mentor belum mencatat absensi aktual untuk sesi ini.'}
                  </span>
                </div>
              </div>
              {myAttendance ? (
                <span
                  className={`shrink-0 rounded-full px-md py-xs font-caption text-caption font-bold ${ATTENDANCE_META[myAttendance.status].bg} ${ATTENDANCE_META[myAttendance.status].text}`}
                >
                  {ATTENDANCE_META[myAttendance.status].label}
                </span>
              ) : (
                <span className="shrink-0 rounded-full bg-light-surface-muted px-md py-xs font-caption text-caption text-light-on-surface-muted">
                  Belum Diabsen
                </span>
              )}
            </div>
          )}

          {/* Konfirmasi RSVP Card (Locked-first flow) */}
          <SessionRsvpPanel
            session={session}
            currentRsvp={currentRsvp}
            showMaterialsShortcut
          />
        </section>

        {/* Section 3: Materi di Pertemuan Ini */}
        <section id="materi-sesi" className="flex scroll-mt-6 flex-col gap-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface">
              Materi di Pertemuan Ini
            </h2>
            <Link
              to="/student/pro"
              className="font-label text-label-sm text-primary hover:underline"
            >
              Semua Materi →
            </Link>
          </div>

          {sessionRegularMaterials.length === 0 && sessionProItems.length === 0 ? (
            <EmptyState
              icon="menu_book"
              title="Belum ada materi ditautkan ke sesi ini"
              description="Materi yang dikirim Mentor khusus untuk pertemuan ini akan langsung muncul di sini."
            />
          ) : (
            <div className="flex flex-col gap-sm">
              {/* Regular Materials (Free & Pro) */}
              {sessionRegularMaterials.map((mat) => (
                <button
                  key={mat.id}
                  type="button"
                  onClick={() => setActiveRegular(mat)}
                  className="flex w-full cursor-pointer items-center justify-between gap-md rounded-card border border-light-outline bg-light-surface p-md text-left transition-colors duration-state-change hover:border-primary"
                >
                  <div className="flex min-w-0 items-center gap-md">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-light-surface-muted text-primary">
                      <MaterialIcon name="article" className="text-title-md" />
                    </span>
                    <div className="flex min-w-0 flex-col">
                      <span className="font-caption text-caption text-primary">
                        Materi Reguler (Gratis)
                      </span>
                      <h3 className="truncate font-label text-label-md text-light-on-surface">
                        {mat.title}
                      </h3>
                    </div>
                  </div>
                  <MaterialIcon
                    name="chevron_right"
                    className="shrink-0 text-title-md text-light-on-surface-muted"
                  />
                </button>
              ))}

              {/* Pro Materials (.md Prompt & Drive Video) */}
              {sessionProItems.map((item) => {
                const isPrompt = item.category === 'markdown_prompt';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (!isProActive) {
                        setUpgradeModal({ open: true, title: item.title });
                        return;
                      }
                      const full = item as ProMaterial;
                      if (isPrompt) setActiveReader(full);
                      else setActiveVideo(full);
                    }}
                    className={clsx(
                      'flex w-full cursor-pointer items-center justify-between gap-md rounded-card border border-light-outline p-md text-left transition-colors duration-state-change hover:border-primary',
                      isProActive ? 'bg-light-surface' : 'bg-light-surface-muted/60'
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-md">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-accent-amber/25 text-primary">
                        <MaterialIcon
                          name={!isProActive ? 'lock' : isPrompt ? 'menu_book' : 'play_circle'}
                          className="text-title-md"
                        />
                      </span>
                      <div className="flex min-w-0 flex-col">
                        <span className="font-caption text-caption text-light-on-surface-muted">
                          {isPrompt ? 'Pro • Prompt .md' : 'Pro • Video Drive'}
                          {!isProActive ? ' (Terkunci)' : ''}
                        </span>
                        <h3 className="truncate font-label text-label-md text-light-on-surface">
                          {item.title}
                        </h3>
                      </div>
                    </div>
                    <MaterialIcon
                      name={isProActive ? 'chevron_right' : 'lock'}
                      className="shrink-0 text-title-md text-primary"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 4: Tugas di Pertemuan Ini */}
        <section id="tugas-sesi" className="flex scroll-mt-6 flex-col gap-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface">
              Tugas di Pertemuan Ini
            </h2>
            <Link
              to="/student/tasks"
              className="font-label text-label-sm text-primary hover:underline"
            >
              Semua Tugas →
            </Link>
          </div>

          {sessionAssignments.length === 0 ? (
            <EmptyState
              icon="assignment"
              title="Tidak ada tugas khusus di sesi ini"
              description="Jika Mentor menautkan tugas ke pertemuan ini, tugasnya akan tampil di sini."
            />
          ) : (
            <div className="flex flex-col gap-sm">
              {sessionAssignments.map((task) => {
                const isDone = submittedIds.has(task.id);
                const overdue = !isDone && isPastDeadline(task.deadline);
                return (
                  <Link
                    key={task.id}
                    to={`/student/tasks/${task.id}`}
                    className="flex flex-col gap-xs rounded-card border border-light-outline bg-light-surface p-lg transition-colors duration-state-change hover:border-primary"
                  >
                    <div className="flex items-center justify-between gap-sm">
                      <span
                        className={`rounded-full px-sm py-xs font-caption text-caption ${
                          isDone
                            ? 'bg-accent-sage/35 text-primary'
                            : overdue
                              ? 'bg-pastel-pink/35 text-primary'
                              : 'bg-accent-amber/25 text-primary'
                        }`}
                      >
                        {isDone ? 'Sudah Dikumpulkan' : overdue ? 'Lewat Tenggat' : 'Aktif'}
                      </span>
                      <span className="font-caption text-caption text-light-on-surface-muted">
                        Tenggat: {formatDateID(task.deadline)}
                      </span>
                    </div>
                    <h3 className="font-label text-label-md text-light-on-surface">{task.title}</h3>
                    <p className="line-clamp-2 font-caption text-caption text-light-on-surface-muted">
                      {task.description}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Modals */}
      {activeRegular && (
        <RegularMaterialModal material={activeRegular} onClose={() => setActiveRegular(null)} />
      )}
      {activeReader && (
        <EditorialReaderView material={activeReader} onClose={() => setActiveReader(null)} />
      )}
      {activeVideo && (
        <DriveVideoModal material={activeVideo} onClose={() => setActiveVideo(null)} />
      )}
      <UpgradeProModal
        open={upgradeModal.open}
        contextTitle={upgradeModal.title}
        onClose={() => setUpgradeModal({ open: false })}
      />
    </div>
  );
}
