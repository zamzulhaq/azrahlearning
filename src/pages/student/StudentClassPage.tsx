import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { EmptyState } from '../../components/common/EmptyState';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { UpgradeProModal } from '../../components/common/UpgradeProModal';
import { ATTENDANCE_META, CLASS_MAP } from '../../constants/classes';
import { useAuth } from '../../contexts/AuthContext';
import { subscribeStudentAssignments } from '../../services/assignmentService';
import { subscribeRegularMaterialsForStudent } from '../../services/materialService';
import {
  subscribeProCatalogForStudent,
  subscribeProMaterialsForStudent,
} from '../../services/proService';
import { subscribeStudentRsvps } from '../../services/rsvpService';
import {
  calculateAttendanceStats,
  isSessionDone,
  subscribeProSessionPreviews,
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
  ProSessionPreview,
  RegularMaterial,
  SessionRsvp,
} from '../../types';
import { formatDateTimeID } from '../../utils/format';

type SessionFilter = 'all' | 'upcoming' | 'done';

export function StudentClassPage() {
  const { profile, isProActive } = useAuth();
  const [filter, setFilter] = useState<SessionFilter>('all');

  const [regularSessions, setRegularSessions] = useState<ClassSession[]>([]);
  const [proSessions, setProSessions] = useState<ClassSession[]>([]);
  const [lockedProPreviews, setLockedProPreviews] = useState<ProSessionPreview[]>([]);
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);
  const [rsvpMap, setRsvpMap] = useState<Record<string, SessionRsvp>>({});
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [regularMaterials, setRegularMaterials] = useState<RegularMaterial[]>([]);
  const [proMaterials, setProMaterials] = useState<ProMaterial[]>([]);
  const [proCatalog, setProCatalog] = useState<ProCatalogItem[]>([]);

  const [upgradeModal, setUpgradeModal] = useState<{ open: boolean; title?: string }>({
    open: false,
  });

  useEffect(() => {
    if (!profile) return;
    const unsubs: Array<() => void> = [
      subscribeStudentRegularSessions(profile.classId, setRegularSessions),
      subscribeStudentAttendances(profile.uid, setAttendances),
      subscribeStudentRsvps(profile.uid, setRsvpMap),
      subscribeStudentAssignments(profile.classId, setAssignments),
      subscribeRegularMaterialsForStudent(profile.classId, setRegularMaterials),
    ];

    if (isProActive) {
      unsubs.push(subscribeStudentProSessions(profile.classId, setProSessions));
      unsubs.push(subscribeProMaterialsForStudent(profile.classId, setProMaterials));
      setLockedProPreviews([]);
      setProCatalog([]);
    } else {
      setProSessions([]);
      setProMaterials([]);
      unsubs.push(subscribeProSessionPreviews(profile.classId, setLockedProPreviews));
      unsubs.push(subscribeProCatalogForStudent(profile.classId, setProCatalog));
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

  const attendanceBySessionId = useMemo(() => {
    const map: Record<string, AttendanceRecord> = {};
    for (const a of attendances) {
      map[a.sessionId] = a;
    }
    return map;
  }, [attendances]);

  const attendanceStats = useMemo(
    () => calculateAttendanceStats(allAccessibleSessions, attendances),
    [allAccessibleSessions, attendances]
  );

  const sessionCounts = useMemo(() => {
    let upcoming = 0;
    let done = 0;
    for (const s of allAccessibleSessions) {
      if (isSessionDone(s)) done += 1;
      else upcoming += 1;
    }
    let lockedUpcoming = 0;
    let lockedDone = 0;
    if (!isProActive) {
      for (const s of lockedProPreviews) {
        if (isSessionDone(s)) lockedDone += 1;
        else lockedUpcoming += 1;
      }
    }
    return {
      total: allAccessibleSessions.length,
      upcoming,
      done,
      filterAll: allAccessibleSessions.length + lockedUpcoming + lockedDone,
      filterUpcoming: upcoming + lockedUpcoming,
      filterDone: done + lockedDone,
    };
  }, [allAccessibleSessions, isProActive, lockedProPreviews]);

  const progressPct =
    sessionCounts.total > 0 ? Math.round((sessionCounts.done / sessionCounts.total) * 100) : 0;

  const filteredSessions = useMemo(() => {
    return allAccessibleSessions.filter((s) => {
      const done = isSessionDone(s);
      if (filter === 'upcoming') return !done;
      if (filter === 'done') return done;
      return true;
    });
  }, [allAccessibleSessions, filter]);

  const filteredLockedPro = useMemo(() => {
    if (isProActive) return [];
    return lockedProPreviews.filter((s) => {
      const done = isSessionDone(s);
      if (filter === 'upcoming') return !done;
      if (filter === 'done') return done;
      return true;
    });
  }, [isProActive, lockedProPreviews, filter]);

  const proMaterialsList = isProActive ? proMaterials : proCatalog;
  const classMeta = profile ? CLASS_MAP[profile.classId] : undefined;

  return (
    <div className="flex flex-col gap-section-y">
      {/* Section 1: Hero Kelas & Progres Pertemuan */}
      <section className="flex flex-col gap-md rounded-card bg-reader-terracotta p-lg text-on-reader-terracotta">
        <span className="self-start rounded-full bg-primary/45 px-md py-xs font-caption text-caption text-on-reader-terracotta">
          Ruang Kelas Saya
        </span>
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg text-on-reader-terracotta">
            {classMeta?.name}
          </h1>
          <p className="font-label text-label-sm text-pretty text-on-reader-terracotta">
            {classMeta?.description}
          </p>
        </div>
        <div className="flex flex-col gap-xs pt-xs">
          <div className="flex items-center justify-between">
            <span className="font-caption text-caption text-on-reader-terracotta">
              Progres Pertemuan Kelas
            </span>
            <span className="font-label text-label-sm text-on-reader-terracotta tabular-nums">
              {sessionCounts.done} / {sessionCounts.total} Selesai ({progressPct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-primary/35">
            <div
              className="h-full rounded-full bg-accent-amber transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Section 2: Kartu Ringkasan Absensi Pribadi Murid */}
      <section className="flex flex-col gap-md rounded-card border border-light-outline bg-light-surface p-lg">
        <div className="flex items-center justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <h2 className="font-title text-title-md text-light-on-surface">
              Absensi Pribadi Kamu
            </h2>
            <span className="font-caption text-caption text-light-on-surface-muted tabular-nums">
              {attendanceStats.hadirCount} hadir dari {attendanceStats.totalSessions} total sesi
              kelas
            </span>
          </div>
          <span className="font-title text-brand-title text-primary tabular-nums">
            {attendanceStats.percentage}%
          </span>
        </div>

        <div className="grid grid-cols-4 gap-sm">
          {(
            [
              { label: 'Hadir', count: attendanceStats.hadirCount },
              { label: 'Izin', count: attendanceStats.izinCount },
              { label: 'Sakit', count: attendanceStats.sakitCount },
              { label: 'Alpha', count: attendanceStats.alphaCount },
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
      </section>

      {/* Section 3: Filter Chip Status Pertemuan */}
      <section
        aria-label="Filter status pertemuan"
        className="no-scrollbar flex items-center gap-sm overflow-x-auto"
      >
        {(
          [
            { id: 'all', label: `Semua (${sessionCounts.filterAll})` },
            { id: 'upcoming', label: `Akan Datang (${sessionCounts.filterUpcoming})` },
            { id: 'done', label: `Sudah Selesai (${sessionCounts.filterDone})` },
          ] as const
        ).map((chip) => {
          const active = filter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(chip.id)}
              className={clsx(
                'shrink-0 rounded-full px-lg py-sm font-label text-label-sm transition-colors duration-state-change',
                active
                  ? 'bg-primary text-on-primary'
                  : 'bg-light-surface-muted text-light-on-surface-muted hover:bg-light-outline'
              )}
            >
              {chip.label}
            </button>
          );
        })}
      </section>

      {/* Section 4: Daftar Kartu Pertemuan (Timeline Sesi) */}
      <section className="flex flex-col gap-md">
        {filteredSessions.length === 0 && filteredLockedPro.length === 0 ? (
          <EmptyState
            icon="calendar_month"
            title="Belum ada pertemuan pada filter ini"
            description={
              filter === 'upcoming'
                ? 'Semua sesi kelas saat ini sudah selesai. Nantikan jadwal pertemuan berikutnya dari Mentor.'
                : 'Jadwal pertemuan kelasmu akan muncul di sini per sesi.'
            }
          />
        ) : (
          <>
            {filteredSessions.map((session) => {
              const orderNumber =
                allAccessibleSessions.findIndex((s) => s.id === session.id) + 1;
              const done = isSessionDone(session);
              const myAtt = attendanceBySessionId[session.id];
              const myRsvp = rsvpMap[session.id];

              const linkedMaterialsCount =
                regularMaterials.filter((m) => m.sessionId === session.id).length +
                proMaterialsList.filter((m) => m.sessionId === session.id).length;
              const linkedTasksCount = assignments.filter(
                (a) => a.sessionId === session.id
              ).length;

              return (
                <Link
                  key={session.id}
                  to={`/student/kelas/${session.id}`}
                  className="flex flex-col gap-sm rounded-card border border-light-outline bg-light-surface p-lg transition-colors duration-state-change hover:border-primary"
                >
                  {/* Top Badges Row */}
                  <div className="flex flex-wrap items-center justify-between gap-sm">
                    <div className="flex flex-wrap items-center gap-sm">
                      <span className="rounded-full bg-light-surface-muted px-sm py-xs font-caption text-caption text-light-on-surface">
                        Pertemuan {orderNumber}
                      </span>
                      {done ? (
                        <span className="rounded-full bg-light-surface-muted px-sm py-xs font-caption text-caption text-light-on-surface-muted">
                          Sudah Selesai
                        </span>
                      ) : (
                        <span className="rounded-full bg-accent-sky/20 px-sm py-xs font-caption text-caption text-primary">
                          Akan Datang
                        </span>
                      )}
                      {session.isProOnly && (
                        <span className="rounded-full bg-accent-amber px-sm py-xs font-caption text-caption text-primary">
                          Pro
                        </span>
                      )}
                    </div>

                    {/* Right RSVP / Actual Attendance Badge */}
                    {myAtt ? (
                      <span
                        className={`rounded-full px-sm py-xs font-caption text-caption ${
                          myAtt.status === 'hadir'
                            ? 'bg-accent-sage/25 text-primary'
                            : `${ATTENDANCE_META[myAtt.status].bg} ${ATTENDANCE_META[myAtt.status].text}`
                        }`}
                      >
                        Absensi: {ATTENDANCE_META[myAtt.status].label}
                      </span>
                    ) : done ? (
                      <span className="rounded-full bg-light-surface-muted px-sm py-xs font-caption text-caption text-light-on-surface-muted">
                        Menunggu Absen
                      </span>
                    ) : myRsvp?.status === 'attending' ? (
                      <span className="rounded-full bg-accent-sage/25 px-sm py-xs font-caption text-caption text-primary">
                        RSVP: Ikut Hadir
                      </span>
                    ) : myRsvp?.status === 'excused' ? (
                      <span className="rounded-full bg-accent-amber/30 px-sm py-xs font-caption text-caption text-primary">
                        RSVP: Izin
                      </span>
                    ) : (
                      <span className="rounded-full bg-light-surface-muted px-sm py-xs font-caption text-caption text-light-on-surface-muted">
                        Belum RSVP
                      </span>
                    )}
                  </div>

                  {/* Title & Date */}
                  <h3 className="font-title text-title-md text-light-on-surface">
                    {session.title}
                  </h3>
                  <span className="font-caption text-caption text-light-on-surface-muted">
                    {formatDateTimeID(session.sessionDate)}
                  </span>

                  {session.spoilerText && (
                    <p className="line-clamp-2 font-label text-label-sm text-light-on-surface-muted">
                      {session.spoilerText}
                    </p>
                  )}

                  {/* Footer Row */}
                  <div className="flex items-center justify-between border-t border-light-outline pt-xs">
                    <span className="font-caption text-caption text-light-on-surface-muted">
                      {linkedMaterialsCount} Materi • {linkedTasksCount} Tugas
                    </span>
                    <MaterialIcon
                      name="chevron_right"
                      className="text-title-md text-light-on-surface-muted"
                    />
                  </div>
                </Link>
              );
            })}

            {/* Locked Pro Extra Classes for Free Users */}
            {filteredLockedPro.map((preview) => {
              const done = isSessionDone(preview);
              return (
                <button
                  key={preview.id}
                  type="button"
                  onClick={() => setUpgradeModal({ open: true, title: preview.title })}
                  className="flex w-full cursor-pointer flex-col gap-sm rounded-card border border-light-outline bg-light-surface-muted/60 p-lg text-left transition-colors duration-state-change hover:border-primary"
                >
                  <div className="flex items-center justify-between gap-sm">
                    <div className="flex items-center gap-sm">
                      <span className="rounded-full bg-accent-amber px-sm py-xs font-caption text-caption text-primary">
                        Pro
                      </span>
                      <span className="rounded-full bg-light-surface px-sm py-xs font-caption text-caption text-light-on-surface-muted">
                        {done ? 'Sudah Selesai' : 'Akan Datang'}
                      </span>
                    </div>
                    <MaterialIcon name="lock" className="text-title-md text-primary" />
                  </div>
                  <h3 className="font-title text-title-md text-light-on-surface">
                    {preview.title}
                  </h3>
                  <span className="font-caption text-caption text-light-on-surface-muted">
                    {formatDateTimeID(preview.sessionDate)} • Khusus Anggota Pro
                  </span>
                </button>
              );
            })}
          </>
        )}
      </section>

      <UpgradeProModal
        open={upgradeModal.open}
        contextTitle={upgradeModal.title}
        onClose={() => setUpgradeModal({ open: false })}
      />
    </div>
  );
}
