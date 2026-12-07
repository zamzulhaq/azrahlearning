import { Link } from 'react-router-dom';
import type { ClassSession, SessionRsvp } from '../../types';
import { formatDateTimeID } from '../../utils/format';
import { MaterialIcon } from '../common/MaterialIcon';
import { SessionRsvpPanel } from './SessionRsvpPanel';

interface SessionDetailModalProps {
  session: ClassSession;
  currentRsvp?: SessionRsvp | null;
  onClose: () => void;
}

export function SessionDetailModal({
  session,
  currentRsvp,
  onClose,
}: SessionDetailModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-primary/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-lg"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-sheet bg-light-surface text-light-on-surface shadow-2xl sm:rounded-screen"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Cover */}
        <div className="relative h-44 shrink-0 bg-reader-terracotta">
          <img
            src="/stitch-assets/detail_pertemuan_img_1.png"
            alt={session.title}
            className="h-full w-full object-cover"
          />
          <span
            className={`absolute bottom-md left-md rounded-full px-md py-xs font-caption text-caption font-bold shadow-sm ${
              session.isProOnly
                ? 'bg-accent-amber text-primary'
                : 'bg-light-surface text-primary'
            }`}
          >
            {session.isProOnly ? 'Kelas Tambahan Pro' : 'Spoiler Sesi Kelas'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="absolute top-md right-md flex h-9 w-9 items-center justify-center rounded-full bg-light-surface/90 text-primary shadow-sm hover:bg-light-surface"
            aria-label="Tutup detail sesi"
          >
            <MaterialIcon name="close" className="text-title-md" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="pb-safe flex-1 space-y-lg overflow-y-auto p-screen-x">
          <div className="flex flex-col gap-xs">
            <span className="inline-flex items-center gap-xs self-start rounded-full bg-light-surface-muted px-md py-xs font-caption text-caption text-primary">
              <MaterialIcon name="calendar_today" className="text-caption text-reader-terracotta" />
              {formatDateTimeID(session.sessionDate)}
            </span>
            <h3 className="font-headline text-headline-md text-light-on-surface">
              {session.title}
            </h3>
          </div>

          {/* Spoiler & Ringkasan Materi */}
          <div className="rounded-card bg-light-surface-muted p-md">
            <p className="font-caption text-caption font-bold tracking-wide text-reader-terracotta uppercase">
              Spoiler &amp; Ringkasan Materi
            </p>
            <p className="mt-xs whitespace-pre-line font-body text-body-md text-light-on-surface">
              {session.spoilerText || 'Spoiler materi akan segera diumumkan oleh Mentor.'}
            </p>
          </div>

          {/* Konfirmasi Kehadiran Kamu (Locked-first RSVP flow) */}
          <SessionRsvpPanel session={session} currentRsvp={currentRsvp} compact />

          <Link
            to={`/student/kelas/${session.id}`}
            onClick={onClose}
            className="flex w-full items-center justify-center gap-xs rounded-full bg-primary py-md font-label text-label-md text-on-primary transition-opacity hover:opacity-90"
          >
            <MaterialIcon name="menu_book" className="text-title-md" />
            <span>Lihat Materi &amp; Tugas Pertemuan</span>
            <MaterialIcon name="arrow_forward" className="text-title-md" />
          </Link>
        </div>
      </div>
    </div>
  );
}
