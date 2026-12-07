import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { EmptyState } from '../../components/common/EmptyState';
import { getClassName } from '../../constants/classes';
import { useAuth } from '../../contexts/AuthContext';
import {
  subscribeOwnAllSubmissions,
  subscribeStudentAssignments,
} from '../../services/assignmentService';
import type { Assignment, Submission, SubmissionType } from '../../types';
import { formatDateID, isPastDeadline } from '../../utils/format';

type TaskFilter = 'all' | 'pending' | 'done';

const TYPE_LABEL: Record<SubmissionType, string> = {
  text: 'Teks / Prompt',
  link: 'Link Drive / Karya',
  file: 'Upload File / Gambar',
};

export function StudentTasksPage() {
  const { profile } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [mySubmissions, setMySubmissions] = useState<Submission[]>([]);
  const [filter, setFilter] = useState<TaskFilter>('all');

  useEffect(() => {
    if (!profile) return;
    const unsub1 = subscribeStudentAssignments(profile.classId, setAssignments);
    const unsub2 = subscribeOwnAllSubmissions(profile.uid, setMySubmissions);
    return () => {
      unsub1();
      unsub2();
    };
  }, [profile]);

  const submittedMap = useMemo(() => {
    const map = new Map<string, Submission>();
    for (const s of mySubmissions) {
      map.set(s.assignmentId, s);
    }
    return map;
  }, [mySubmissions]);

  const counts = useMemo(() => {
    const done = assignments.filter((a) => submittedMap.has(a.id)).length;
    return {
      all: assignments.length,
      pending: assignments.length - done,
      done,
    };
  }, [assignments, submittedMap]);

  const filteredAssignments = useMemo(() => {
    return assignments.filter((item) => {
      const done = submittedMap.has(item.id);
      if (filter === 'done') return done;
      if (filter === 'pending') return !done;
      return true;
    });
  }, [assignments, submittedMap, filter]);

  return (
    <div className="flex flex-col gap-section-y">
      {/* Section 1: Header Halaman */}
      <section className="flex flex-col gap-xs">
        <h1 className="font-headline text-headline-lg text-light-on-surface">Tugas Harian Kelas</h1>
        <p className="font-label text-label-sm text-pretty text-light-on-surface-muted">
          Kumpulkan tugas tepat waktu untuk meraih posisi Podium 1, 2, dan 3 pengumpul tercepat di{' '}
          {getClassName(profile?.classId)}.
        </p>
      </section>

      {/* Section 2: Filter Chip Status Tugas */}
      <section
        aria-label="Filter status tugas"
        className="no-scrollbar flex items-center gap-sm overflow-x-auto"
      >
        {(
          [
            { id: 'all', label: `Semua (${counts.all})` },
            { id: 'pending', label: `Belum (${counts.pending})` },
            { id: 'done', label: `Selesai (${counts.done})` },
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

      {/* Section 3: Daftar Kartu Tugas (Terisolasi Per Kelas) */}
      <section className="flex flex-col gap-md">
        {filteredAssignments.length === 0 ? (
          <EmptyState
            icon="assignment"
            title="Tidak ada tugas pada filter ini"
            description={
              filter === 'pending'
                ? 'Mantap! Semua tugas kelasmu sudah selesai dikumpulkan.'
                : 'Belum ada tugas yang dibagikan Mentor untuk kelasmu.'
            }
          />
        ) : (
          filteredAssignments.map((task) => {
            const mySub = submittedMap.get(task.id);
            const isDone = Boolean(mySub);
            const overdue = !isDone && isPastDeadline(task.deadline);

            return (
              <Link
                key={task.id}
                to={`/student/tasks/${task.id}`}
                className="flex flex-col gap-sm rounded-card border border-light-outline bg-light-surface p-lg transition-colors duration-state-change hover:border-primary"
              >
                <div className="flex flex-wrap items-center justify-between gap-sm">
                  <span
                    className={clsx(
                      'rounded-full px-sm py-xs font-caption text-caption',
                      isDone
                        ? 'bg-accent-sage/35 text-primary'
                        : overdue
                          ? 'bg-reader-terracotta text-on-reader-terracotta'
                          : 'bg-accent-amber/25 text-primary'
                    )}
                  >
                    {isDone
                      ? 'Sudah Dikumpulkan'
                      : overdue
                        ? 'Lewat Tenggat'
                        : 'Belum Dikerjakan'}
                  </span>
                  <span className="rounded-full bg-light-surface-muted px-sm py-xs font-caption text-caption text-light-on-surface-muted">
                    {TYPE_LABEL[task.submissionType]}
                  </span>
                </div>

                <h2 className="font-title text-title-md text-light-on-surface">{task.title}</h2>
                <p className="line-clamp-2 font-label text-label-sm text-light-on-surface-muted">
                  {task.description}
                </p>

                <div className="flex items-center justify-between border-t border-light-outline pt-xs">
                  <span className="font-caption text-caption text-light-on-surface-muted">
                    {isDone && (mySub?.submissionCount ?? 1) > 1
                      ? `Dikumpulkan • Diunggah ${mySub?.submissionCount}x`
                      : `Tenggat: ${formatDateID(task.deadline)}`}
                  </span>
                  <span className="font-label text-label-sm text-primary">
                    Buka &amp; Lihat Podium →
                  </span>
                </div>
              </Link>
            );
          })
        )}
      </section>
    </div>
  );
}
