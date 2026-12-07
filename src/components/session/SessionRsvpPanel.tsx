import React, { useEffect, useState } from 'react';
import clsx from 'clsx';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { isSessionUpcoming, saveSessionRsvp } from '../../services/rsvpService';
import type { ClassSession, RsvpStatus, SessionRsvp } from '../../types';
import { formatTimeShortID } from '../../utils/format';
import { MaterialIcon } from '../common/MaterialIcon';

interface SessionRsvpPanelProps {
  session: ClassSession;
  currentRsvp?: SessionRsvp | null;
  showMaterialsShortcut?: boolean;
  compact?: boolean;
}

export function SessionRsvpPanel({
  session,
  currentRsvp = null,
  showMaterialsShortcut = false,
  compact = false,
}: SessionRsvpPanelProps) {
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [isEditing, setIsEditing] = useState(false);
  const [draftStatus, setDraftStatus] = useState<RsvpStatus | null>(currentRsvp?.status ?? null);
  const [excuseNote, setExcuseNote] = useState(currentRsvp?.excuseNote ?? '');
  const [saving, setSaving] = useState(false);

  const canEditRsvp = isSessionUpcoming(session) && !session.isCompleted;
  const isLocked = Boolean(currentRsvp) && !isEditing;

  useEffect(() => {
    setIsEditing(false);
    setDraftStatus(currentRsvp?.status ?? null);
    setExcuseNote(currentRsvp?.excuseNote ?? '');
  }, [session.id]);

  useEffect(() => {
    if (!isEditing) {
      setDraftStatus(currentRsvp?.status ?? null);
      setExcuseNote(currentRsvp?.excuseNote ?? '');
    }
  }, [currentRsvp, isEditing]);

  const handleEnterEdit = () => {
    if (!canEditRsvp) return;
    setDraftStatus(currentRsvp?.status ?? null);
    setExcuseNote(currentRsvp?.excuseNote ?? '');
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setDraftStatus(currentRsvp?.status ?? null);
    setExcuseNote(currentRsvp?.excuseNote ?? '');
    setIsEditing(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !canEditRsvp || !draftStatus || saving) return;

    setSaving(true);
    try {
      await saveSessionRsvp({
        sessionId: session.id,
        classId: session.classId,
        uid: profile.uid,
        studentName: profile.fullName,
        status: draftStatus,
        excuseNote: draftStatus === 'excused' ? excuseNote : '',
      });
      if (draftStatus === 'attending') {
        setExcuseNote('');
        showToast('Konfirmasi "Ikut Hadir" tersimpan & dikunci!', 'success');
      } else {
        showToast(
          'Konfirmasi "Izin / Tidak Hadir" tersimpan & dikunci. Materi sesi tetap bisa kamu akses.',
          'info'
        );
      }
      setIsEditing(false);
    } catch {
      showToast('Gagal menyimpan konfirmasi kehadiran. Pastikan sesi belum dimulai.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className={clsx(
        'flex flex-col gap-md rounded-card border border-light-outline bg-light-surface',
        compact ? 'p-md' : 'p-lg'
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-sm">
        <div className="flex flex-col gap-xs">
          <h2
            className={clsx(
              'text-light-on-surface',
              compact ? 'font-label text-label-md' : 'font-title text-title-md'
            )}
          >
            Konfirmasi Kehadiran (RSVP)
          </h2>
          <p className="font-caption text-caption text-light-on-surface-muted">
            {!canEditRsvp
              ? 'Waktu kelas telah dimulai/selesai. Konfirmasi RSVP terkunci permanen.'
              : isLocked
                ? 'Pilihanmu sudah terkunci agar tidak berubah tidak sengaja.'
                : 'Baik ikut hadir maupun izin, semua materi & tugas sesi ini tetap bisa kamu lihat.'}
          </p>
        </div>

        {(isLocked || !canEditRsvp) && (
          <span className="inline-flex shrink-0 items-center gap-xs rounded-full bg-light-surface-muted px-sm py-xs font-caption text-caption text-light-on-surface-muted">
            <MaterialIcon name="lock" className="text-caption" />
            Terkunci
          </span>
        )}
        {isEditing && canEditRsvp && (
          <span className="inline-flex shrink-0 items-center gap-xs rounded-full bg-accent-amber/25 px-sm py-xs font-caption text-caption font-bold text-primary">
            <MaterialIcon name="edit" className="text-caption" />
            Mode Ubah
          </span>
        )}
      </div>

      {/* STATE 1: Locked summary after student saved RSVP */}
      {isLocked && currentRsvp ? (
        <div className="flex flex-col gap-md">
          <div
            className={clsx(
              'flex items-start gap-md rounded-card border p-md',
              currentRsvp.status === 'attending'
                ? 'border-accent-sage/60 bg-accent-sage/20'
                : 'border-accent-amber/50 bg-accent-amber/15'
            )}
          >
            <span
              className={clsx(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-control text-primary',
                currentRsvp.status === 'attending' ? 'bg-accent-sage/50' : 'bg-accent-amber/40'
              )}
            >
              <MaterialIcon
                name={currentRsvp.status === 'attending' ? 'check_circle' : 'event_busy'}
                className="text-title-md"
              />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-xs">
              <span className="font-label text-label-md text-light-on-surface">
                {currentRsvp.status === 'attending'
                  ? 'Terkonfirmasi: Ikut Hadir'
                  : 'Terkonfirmasi: Izin / Tidak Hadir'}
              </span>

              {currentRsvp.status === 'excused' && (
                <p className="font-caption text-caption text-light-on-surface">
                  Alasan:{' '}
                  <span className="text-light-on-surface-muted">
                    {currentRsvp.excuseNote?.trim()
                      ? `"${currentRsvp.excuseNote.trim()}"`
                      : 'Tanpa catatan tambahan'}
                  </span>
                </p>
              )}

              <p className="font-caption text-caption text-light-on-surface-muted">
                {currentRsvp.status === 'excused'
                  ? 'Meski sedang izin, semua materi dan tugas pada pertemuan ini tetap terbuka untukmu.'
                  : 'Pengingat otomatis akan muncul sebelum kelas dimulai. Materi sesi tetap bisa kamu pelajari kapan saja.'}
              </p>

              {currentRsvp.updatedAt && (
                <span className="font-caption text-caption text-light-text-secondary">
                  Disimpan pukul {formatTimeShortID(currentRsvp.updatedAt)}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-sm">
            {showMaterialsShortcut && (
              <a
                href="#materi-sesi"
                className="inline-flex items-center gap-xs rounded-full bg-light-surface-muted px-md py-sm font-label text-label-sm text-primary transition-colors hover:bg-light-outline"
              >
                <MaterialIcon name="menu_book" className="text-label-md" />
                <span>Lihat Materi Sesi</span>
              </a>
            )}

            {canEditRsvp && (
              <button
                type="button"
                onClick={handleEnterEdit}
                className={clsx(
                  'inline-flex items-center justify-center gap-xs rounded-full border border-light-outline bg-light-surface px-lg py-sm font-label text-label-sm text-primary transition-colors duration-state-change hover:border-primary hover:bg-light-surface-muted',
                  !showMaterialsShortcut && 'w-full'
                )}
              >
                <MaterialIcon name="edit" className="text-label-md" />
                <span>Ganti Konfirmasi</span>
              </button>
            )}
          </div>
        </div>
      ) : !canEditRsvp ? (
        /* STATE 2: Session already passed/completed and student never submitted RSVP */
        <div className="flex items-start gap-md rounded-card border border-light-outline bg-light-surface-muted/70 p-md">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-light-surface text-light-on-surface-muted">
            <MaterialIcon name="lock" className="text-title-md" />
          </span>
          <div className="flex flex-col gap-xs">
            <span className="font-label text-label-md text-light-on-surface">
              Konfirmasi Kehadiran Ditutup
            </span>
            <p className="font-caption text-caption text-light-on-surface-muted">
              Kamu belum sempat mengirim konfirmasi sebelum sesi dimulai. Materi dan tugas pertemuan
              ini tetap dapat kamu akses kapan saja.
            </p>
          </div>
        </div>
      ) : (
        /* STATE 3: Unlocked form (first time choosing OR explicitly clicked "Ganti Konfirmasi") */
        <form onSubmit={handleSave} className="flex flex-col gap-md">
          <div
            role="tablist"
            aria-label="Status RSVP"
            className="grid grid-cols-2 gap-xs rounded-full bg-light-surface-muted p-xs"
          >
            <button
              type="button"
              role="tab"
              disabled={saving}
              aria-selected={draftStatus === 'attending'}
              onClick={() => setDraftStatus('attending')}
              className={clsx(
                'rounded-full px-md py-sm font-label text-label-sm transition-colors duration-state-change',
                draftStatus === 'attending'
                  ? 'bg-primary text-on-primary'
                  : 'text-light-on-surface-muted hover:text-light-on-surface'
              )}
            >
              Ikut Hadir
            </button>
            <button
              type="button"
              role="tab"
              disabled={saving}
              aria-selected={draftStatus === 'excused'}
              onClick={() => setDraftStatus('excused')}
              className={clsx(
                'rounded-full px-md py-sm font-label text-label-sm transition-colors duration-state-change',
                draftStatus === 'excused'
                  ? 'bg-primary text-on-primary'
                  : 'text-light-on-surface-muted hover:text-light-on-surface'
              )}
            >
              Izin / Tidak Hadir
            </button>
          </div>

          {draftStatus === 'excused' && (
            <div className="flex flex-col gap-xs">
              <input
                type="text"
                value={excuseNote}
                disabled={saving}
                onChange={(e) => setExcuseNote(e.target.value)}
                placeholder="Tulis alasan singkat izin... (opsional)"
                maxLength={140}
                className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
              <span className="font-caption text-caption text-light-on-surface-muted">
                Tenang, meski izin kamu tetap bisa membuka seluruh materi &amp; tugas sesi ini.
              </span>
            </div>
          )}

          <div className="flex items-center justify-end gap-sm">
            {isEditing && (
              <button
                type="button"
                disabled={saving}
                onClick={handleCancelEdit}
                className="rounded-full border border-light-outline bg-light-surface px-lg py-sm font-label text-label-sm text-light-on-surface-muted transition-colors hover:bg-light-surface-muted hover:text-primary"
              >
                Batal
              </button>
            )}
            <button
              type="submit"
              disabled={!draftStatus || saving}
              className={clsx(
                'rounded-full bg-primary px-lg py-sm font-label text-label-sm text-on-primary transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45',
                !isEditing && 'w-full'
              )}
            >
              {saving
                ? 'Menyimpan...'
                : !draftStatus
                  ? 'Pilih Ikut Hadir atau Izin'
                  : isEditing
                    ? 'Simpan Perubahan'
                    : draftStatus === 'attending'
                      ? 'Simpan: Ikut Hadir'
                      : 'Simpan: Izin / Tidak Hadir'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
