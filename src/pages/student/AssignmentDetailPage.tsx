import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { Avatar } from '../../components/common/Avatar';
import { EmptyState } from '../../components/common/EmptyState';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { NotificationBell } from '../../components/common/NotificationBell';
import { getClassName } from '../../constants/classes';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  submitStudentAssignment,
  subscribeAssignmentById,
  subscribeAssignmentPodium,
  subscribeOwnSubmission,
} from '../../services/assignmentService';
import type { Assignment, PodiumEntry, Submission } from '../../types';
import {
  formatDateID,
  formatDateTimeID,
  formatTimeShortID,
  isPastDeadline,
} from '../../utils/format';

type TaskViewMode = 'detail' | 'submit' | 'podium';

function getDeadlineCountdown(deadline: Assignment['deadline']): string {
  if (!deadline?.toMillis) return 'Aktif';
  const diffMs = deadline.toMillis() - Date.now();
  if (diffMs <= 0) return 'Lewat tenggat';
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours < 24) return `Sisa ${Math.max(1, hours)} jam lagi`;
  const days = Math.ceil(hours / 24);
  return `Sisa waktu: ${days} hari lagi`;
}

export function AssignmentDetailPage() {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { profile, isProActive } = useAuth();
  const { showToast } = useToast();

  const rawView = searchParams.get('view');
  const activeView: TaskViewMode =
    rawView === 'submit' || rawView === 'podium' ? rawView : 'detail';

  const setView = (next: TaskViewMode) => {
    if (next === 'detail') {
      setSearchParams({}, { replace: false });
    } else {
      setSearchParams({ view: next }, { replace: false });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [loading, setLoading] = useState(true);
  const [mySubmission, setMySubmission] = useState<Submission | null>(null);
  const [podium, setPodium] = useState<PodiumEntry[]>([]);

  // Form & Lock states
  const [content, setContent] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!assignmentId || !profile) return;
    setLoading(true);
    setIsEditing(false);
    const unsub1 = subscribeAssignmentById(assignmentId, (item) => {
      setAssignment(item);
      setLoading(false);
    });
    const unsub2 = subscribeOwnSubmission(assignmentId, profile.uid, (sub) => {
      setMySubmission(sub);
    });
    const unsub3 = subscribeAssignmentPodium(assignmentId, profile.classId, setPodium);

    return () => {
      unsub1();
      unsub2();
      unsub3();
    };
  }, [assignmentId, profile]);

  useEffect(() => {
    if (!isEditing && mySubmission?.content && !mySubmission.content.startsWith('data:')) {
      setContent(mySubmission.content);
    }
  }, [mySubmission, isEditing]);

  const isLocked = Boolean(mySubmission) && !isEditing;

  const handleEnterEditMode = () => {
    if (mySubmission?.content && !mySubmission.content.startsWith('data:')) {
      setContent(mySubmission.content);
    }
    setSelectedFile(null);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    if (mySubmission?.content && !mySubmission.content.startsWith('data:')) {
      setContent(mySubmission.content);
    } else {
      setContent('');
    }
    setSelectedFile(null);
    setIsEditing(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignment || !profile || isLocked) return;

    if (assignment.submissionType === 'link') {
      try {
        const parsed = new URL(content.trim());
        if (!['http:', 'https:'].includes(parsed.protocol)) {
          throw new Error();
        }
      } catch {
        showToast('Masukkan URL link yang valid (diawali https://).', 'error');
        return;
      }
    }

    if (assignment.submissionType === 'file' && !selectedFile) {
      showToast(
        mySubmission
          ? 'Pilih file atau gambar baru terlebih dahulu untuk memperbarui lampiran.'
          : 'Pilih file atau gambar yang ingin diunggah.',
        'error'
      );
      return;
    }

    setSubmitting(true);
    try {
      const wasUpdating = Boolean(mySubmission);
      await submitStudentAssignment({
        assignmentId: assignment.id,
        classId: profile.classId,
        user: profile,
        isProActive,
        content: assignment.submissionType === 'file' ? '' : content,
        file: selectedFile,
      });
      setSelectedFile(null);
      setIsEditing(false);
      showToast(
        wasUpdating
          ? 'Tugas berhasil diperbarui! Waktu kirim & posisi podium telah diperbarui.'
          : 'Tugas terkumpul! Cek posisimu di Podium.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal mengumpulkan tugas.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center font-body text-body-md text-light-on-surface-muted">
        Memuat detail tugas...
      </div>
    );
  }

  if (!assignment || (profile && assignment.classId !== profile.classId)) {
    return (
      <div className="px-screen-x pt-lg">
        <button
          type="button"
          onClick={() => navigate('/student/tasks')}
          className="mb-lg inline-flex items-center gap-xs rounded-full bg-light-surface-muted px-md py-sm font-label text-label-sm text-primary"
        >
          <MaterialIcon name="arrow_back" className="text-title-md" />
          Kembali ke Tugas
        </button>
        <EmptyState
          icon="lock"
          title="Tugas tidak ditemukan"
          description="Tugas ini tidak tersedia atau berada di luar kelas kamu."
        />
      </div>
    );
  }

  const formatLabel =
    assignment.submissionType === 'text'
      ? 'Teks / Prompt'
      : assignment.submissionType === 'link'
        ? 'Link Drive / Karya'
        : 'Upload File / Gambar';
  const formatIcon =
    assignment.submissionType === 'text'
      ? 'edit_note'
      : assignment.submissionType === 'link'
        ? 'link'
        : 'upload_file';

  const topBarTitle =
    activeView === 'submit'
      ? 'Pengumpulan Tugas'
      : activeView === 'podium'
        ? 'Podium Tugas'
        : 'Detail Tugas';

  const handleBack = () => {
    if (activeView === 'detail') {
      navigate('/student/tasks');
    } else {
      setView('detail');
    }
  };

  const myRankIndex = profile ? podium.findIndex((p) => p.uid === profile.uid) : -1;
  const myRank = myRankIndex >= 0 ? myRankIndex + 1 : null;

  // Visual podium ordering: 2nd (left), 1st (center), 3rd (right)
  const top3 = podium.slice(0, 3);
  const podiumVisualOrder: Array<{ entry: PodiumEntry; rank: 1 | 2 | 3 }> = [];
  if (top3[1]) podiumVisualOrder.push({ entry: top3[1], rank: 2 });
  if (top3[0]) podiumVisualOrder.push({ entry: top3[0], rank: 1 });
  if (top3[2]) podiumVisualOrder.push({ entry: top3[2], rank: 3 });

  // Split multiline description cleanly into steps for Detail Pengerjaan
  const instructionLines = assignment.description
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="flex flex-col pb-lg">
      {/* Minimal Contextual Top Bar */}
      <header className="pt-safe flex items-center justify-between px-screen-x pt-lg pb-md">
        <button
          type="button"
          onClick={handleBack}
          aria-label="Kembali"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-light-surface-muted text-light-on-surface transition-colors duration-state-change hover:bg-light-outline"
        >
          <MaterialIcon name="arrow_back" className="text-title-md" />
        </button>
        <span className="font-label text-label-md text-light-on-surface">{topBarTitle}</span>
        <NotificationBell compact />
      </header>

      <div className="flex flex-col gap-section-y px-screen-x">
        {/* ====================================================================
            VIEW 1: DETAIL TUGAS & DEADLINE (detail_tugas_deadline.html)
        ===================================================================== */}
        {activeView === 'detail' && (
          <>
            {/* Section 1: Info Tugas & Tenggat */}
            <section className="flex flex-col gap-md rounded-card bg-reader-terracotta p-lg text-on-reader-terracotta">
              <div className="flex flex-wrap items-center justify-between gap-sm">
                <span className="rounded-full bg-primary/45 px-md py-xs font-caption text-caption text-on-reader-terracotta">
                  {getClassName(assignment.classId)}
                </span>
                <span className="inline-flex items-center gap-xs rounded-full bg-accent-amber px-md py-xs font-label text-label-sm text-primary">
                  <MaterialIcon name="schedule" className="text-label-sm" />
                  Deadline: {formatDateID(assignment.deadline)}
                </span>
              </div>

              <h1 className="font-headline text-headline-lg text-balance text-on-reader-terracotta">
                {assignment.title}
              </h1>

              <p className="font-label text-label-sm text-pretty text-on-reader-terracotta/95">
                {instructionLines[0] || assignment.description}
              </p>

              <div className="flex flex-wrap items-center gap-sm pt-xs">
                <span className="inline-flex items-center gap-xs rounded-full bg-primary/45 px-md py-xs font-caption text-caption text-on-reader-terracotta">
                  <MaterialIcon name={formatIcon} className="text-label-sm" />
                  Format: {formatLabel}
                </span>
                <span className="inline-flex items-center gap-xs rounded-full bg-primary/45 px-md py-xs font-caption text-caption text-on-reader-terracotta">
                  <MaterialIcon name="timer" className="text-label-sm" />
                  {mySubmission ? 'Sudah Dikumpulkan' : getDeadlineCountdown(assignment.deadline)}
                </span>
              </div>
            </section>

            {/* Section 2: Instruksi & Kriteria Tugas */}
            <section className="flex flex-col gap-md rounded-card border border-light-outline bg-light-surface p-lg">
              <div className="flex items-center justify-between gap-sm">
                <h2 className="font-title text-title-md text-light-on-surface">
                  Detail Pengerjaan
                </h2>
                {mySubmission && (
                  <span className="rounded-full bg-accent-sage/35 px-sm py-xs font-caption text-caption text-primary">
                    {myRank ? `Peringkat #${myRank}` : 'Terkumpul'}
                  </span>
                )}
              </div>

              {instructionLines.length > 1 ? (
                <ol className="flex flex-col gap-sm">
                  {instructionLines.map((line, i) => (
                    <li key={i} className="flex items-start gap-sm">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-light-surface-muted font-label text-label-sm text-primary">
                        {i + 1}
                      </span>
                      <p className="font-label text-label-sm text-pretty text-light-on-surface-muted">
                        {line.replace(/^\d+[.)]\s*/, '')}
                      </p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="whitespace-pre-line font-body text-body-md text-pretty text-light-on-surface-muted">
                  {assignment.description}
                </p>
              )}

              <div className="flex items-center justify-between gap-sm rounded-control bg-light-surface-muted p-md">
                <div className="flex min-w-0 items-center gap-sm">
                  <MaterialIcon name="event" className="shrink-0 text-title-md text-primary" />
                  <span className="truncate font-label text-label-sm text-light-on-surface">
                    Batas Waktu: {formatDateTimeID(assignment.deadline)}
                  </span>
                </div>
                <span className="shrink-0 font-caption text-caption text-light-on-surface-muted">
                  {isPastDeadline(assignment.deadline) ? 'Berakhir' : 'Aktif'}
                </span>
              </div>

              {mySubmission?.mentorFeedback && (
                <div className="rounded-control bg-accent-sage/25 p-md">
                  <p className="flex items-center gap-xs font-caption text-caption font-bold text-primary uppercase">
                    <MaterialIcon name="chat" className="text-label-sm" />
                    Catatan Review Mentor
                  </p>
                  <p className="mt-xs font-label text-label-sm text-light-on-surface">
                    {mySubmission.mentorFeedback}
                  </p>
                </div>
              )}
            </section>

            {/* Section 3: Aksi Lanjutan (Ke Pengumpulan & Podium) */}
            <section className="flex flex-col gap-sm">
              <button
                type="button"
                onClick={() => setView('submit')}
                className="flex w-full items-center justify-center gap-xs rounded-full bg-primary px-lg py-md font-label text-label-md text-on-primary transition-opacity duration-state-change hover:opacity-90"
              >
                <MaterialIcon name="upload_file" className="text-title-md" />
                <span>
                  {mySubmission ? 'Lihat / Perbarui Pengumpulan' : 'Buka Tempat Pengumpulan'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setView('podium')}
                className="flex w-full items-center justify-center gap-xs rounded-full border border-primary px-lg py-md font-label text-label-md text-primary transition-colors duration-state-change hover:bg-light-surface-muted"
              >
                <MaterialIcon name="workspace_premium" filled className="text-title-md" />
                <span>Lihat Podium Pengumpul Tercepat ({podium.length})</span>
              </button>
            </section>
          </>
        )}

        {/* ====================================================================
            VIEW 2: PENGUMPULAN TUGAS & LOCK STATE (pengumpulan_tugas.html)
        ===================================================================== */}
        {activeView === 'submit' && (
          <>
            {/* Ringkasan Tugas & Status */}
            <section className="flex items-center justify-between gap-sm rounded-card bg-light-surface-muted p-md">
              <div className="flex min-w-0 flex-col gap-xs">
                <span className="truncate font-label text-label-md text-light-on-surface">
                  {assignment.title}
                </span>
                <span className="font-caption text-caption text-light-on-surface-muted">
                  {mySubmission?.submittedAt
                    ? `Dikirim: ${formatTimeShortID(mySubmission.submittedAt)}`
                    : `Batas: ${formatDateTimeID(assignment.deadline)}`}
                </span>
              </div>

              <div className="flex shrink-0 flex-wrap items-center justify-end gap-xs">
                {(mySubmission?.submissionCount ?? 1) > 1 && (
                  <span className="rounded-full bg-accent-amber/30 px-sm py-xs font-caption text-caption font-bold text-primary">
                    Diunggah {mySubmission?.submissionCount}x
                  </span>
                )}
                <span
                  className={clsx(
                    'rounded-full px-sm py-xs font-caption text-caption',
                    isLocked
                      ? 'bg-accent-sage/40 text-primary'
                      : 'bg-accent-amber/30 text-primary'
                  )}
                >
                  {isLocked
                    ? 'Terkumpul & Terkunci'
                    : mySubmission
                      ? 'Mode Pembaruan'
                      : 'Belum Dikumpulkan'}
                </span>
              </div>
            </section>

            {/* Kartu Utama Pengumpulan Tugas */}
            <section className="flex flex-col gap-md rounded-card border border-light-outline bg-light-surface p-lg">
              <div className="flex flex-col gap-xs">
                <h1 className="font-headline text-headline-md text-light-on-surface">
                  {isLocked ? 'Jawaban Kamu Tersimpan' : 'Kirim Jawaban Kamu'}
                </h1>
                <p className="font-caption text-caption text-pretty text-light-on-surface-muted">
                  {isLocked
                    ? 'Form terkunci otomatis setelah pengumpulan untuk menjaga urutan podium.'
                    : `Format yang diminta Mentor: ${formatLabel}.`}
                </p>
              </div>

              {mySubmission?.mentorFeedback && (
                <div className="rounded-control bg-accent-sage/25 p-md">
                  <p className="flex items-center gap-xs font-caption text-caption font-bold text-primary uppercase">
                    <MaterialIcon name="chat" className="text-label-sm" />
                    Catatan Review Mentor
                  </p>
                  <p className="mt-xs font-label text-label-sm text-light-on-surface">
                    {mySubmission.mentorFeedback}
                  </p>
                </div>
              )}

              {/* Banner Peringatan Edit (Reset Podium) */}
              {isEditing && mySubmission && (
                <div className="flex items-start gap-sm rounded-control bg-accent-amber/25 p-md text-primary">
                  <MaterialIcon name="warning" className="mt-0.5 shrink-0 text-title-md" />
                  <p className="font-caption text-caption text-pretty">
                    Memperbarui jawaban akan memperbarui waktu kirim terbaru dan mereset posisi
                    peringkatmu di podium.
                  </p>
                </div>
              )}

              {/* LOCKED READ-ONLY SUMMARY */}
              {isLocked && mySubmission ? (
                <div className="flex flex-col gap-md">
                  <div className="flex flex-col gap-sm rounded-control border border-light-outline bg-light-surface-muted p-md">
                    <div className="flex items-center justify-between gap-sm">
                      <span className="inline-flex items-center gap-xs font-label text-label-sm text-primary">
                        <MaterialIcon name="lock" className="text-label-md" />
                        {assignment.submissionType === 'text'
                          ? 'Jawaban Tersimpan (Read-only)'
                          : assignment.submissionType === 'link'
                            ? 'Tautan Terkirim (Read-only)'
                            : 'Lampiran Tersimpan (Read-only)'}
                      </span>
                      <MaterialIcon
                        name="verified"
                        filled
                        className="shrink-0 text-title-md text-primary"
                      />
                    </div>

                    {assignment.submissionType === 'text' && (
                      <p className="whitespace-pre-line font-body text-body-md text-light-on-surface">
                        {mySubmission.content}
                      </p>
                    )}

                    {assignment.submissionType === 'link' && (
                      <a
                        href={mySubmission.content}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-xs truncate font-label text-label-sm text-reader-terracotta hover:underline"
                      >
                        <span className="truncate">{mySubmission.content}</span>
                        <MaterialIcon name="open_in_new" className="shrink-0 text-label-md" />
                      </a>
                    )}

                    {assignment.submissionType === 'file' && (
                      <>
                        {mySubmission.content.startsWith('data:image') ||
                        /\.(png|jpe?g|webp|gif)(\?|$)/i.test(mySubmission.content) ? (
                          <img
                            src={mySubmission.content}
                            alt="Lampiran tugas"
                            className="mt-xs max-h-56 rounded-control object-cover"
                          />
                        ) : (
                          <a
                            href={mySubmission.content}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-xs font-label text-label-sm text-reader-terracotta underline"
                          >
                            <span>{mySubmission.fileName || 'Lihat file terkumpul'}</span>
                            <MaterialIcon name="open_in_new" className="text-label-md" />
                          </a>
                        )}
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleEnterEditMode}
                    className="flex w-full items-center justify-center gap-xs rounded-full border border-primary px-lg py-sm font-label text-label-sm text-primary transition-colors duration-state-change hover:bg-light-surface-muted"
                  >
                    <MaterialIcon name="edit" className="text-label-md" />
                    <span>Perbarui Pengumpulan</span>
                  </button>
                </div>
              ) : (
                /* EDITABLE SUBMISSION FORM */
                <form onSubmit={handleSubmit} className="flex flex-col gap-md">
                  {assignment.submissionType === 'text' && (
                    <div className="flex flex-col gap-xs">
                      <label className="font-label text-label-sm text-light-on-surface">
                        Tulis Jawaban / Tempel Prompt Kamu
                      </label>
                      <textarea
                        rows={5}
                        required
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder="Ketik jawaban tugas atau tempel hasil prompt kamu di sini..."
                        className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface placeholder:text-light-text-secondary focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      />
                    </div>
                  )}

                  {assignment.submissionType === 'link' && (
                    <div className="flex flex-col gap-xs">
                      <label className="font-label text-label-sm text-light-on-surface">
                        Tautan Tugas (Google Docs / Drive / Figma)
                      </label>
                      <input
                        type="url"
                        required
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder="https://docs.google.com/document/d/..."
                        className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface placeholder:text-light-text-secondary focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      />
                    </div>
                  )}

                  {assignment.submissionType === 'file' && (
                    <div className="flex flex-col gap-sm">
                      <label className="flex w-full cursor-pointer flex-col items-center gap-xs rounded-card border-2 border-dashed border-light-outline bg-light-surface-muted/60 p-lg text-center transition-colors duration-state-change hover:border-primary">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-light-surface text-primary">
                          <MaterialIcon name="upload_file" className="text-headline-md" />
                        </span>
                        <span className="font-label text-label-md text-light-on-surface">
                          {selectedFile
                            ? selectedFile.name
                            : mySubmission
                              ? 'Pilih File / Gambar Pengganti'
                              : 'Unggah File atau Gambar'}
                        </span>
                        <span className="font-caption text-caption text-light-on-surface-muted">
                          Mendukung PNG, JPG, PDF, atau dokumen karya
                        </span>
                        <input
                          type="file"
                          onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}

                  {isEditing && mySubmission ? (
                    <div className="flex gap-sm">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleCancelEdit}
                        className="flex-1 rounded-full border border-light-outline bg-light-surface-muted px-lg py-md font-label text-label-md text-primary transition-colors hover:bg-light-outline disabled:opacity-60"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="flex flex-[2] items-center justify-center gap-xs rounded-full bg-primary px-lg py-md font-label text-label-md text-on-primary transition-opacity hover:opacity-90 disabled:opacity-60"
                      >
                        <MaterialIcon name="send" className="text-title-md" />
                        <span>{submitting ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex w-full items-center justify-center gap-xs rounded-full bg-primary px-lg py-md font-label text-label-md text-on-primary transition-opacity duration-state-change hover:opacity-90 disabled:opacity-60"
                    >
                      <MaterialIcon name="send" className="text-title-md" />
                      <span>{submitting ? 'Mengirim...' : 'Kumpulkan Tugas'}</span>
                    </button>
                  )}
                </form>
              )}

              <p className="text-center font-caption text-caption text-light-on-surface-muted">
                Hanya kamu dan Mentor yang dapat melihat isi jawaban tugasmu.
              </p>
            </section>

            {/* Akses Cepat ke Podium */}
            <button
              type="button"
              onClick={() => setView('podium')}
              className="flex w-full items-center justify-between gap-sm rounded-card border border-light-outline bg-light-surface-muted p-md text-left transition-colors duration-state-change hover:bg-light-outline/40"
            >
              <div className="flex items-center gap-md">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-amber/30 text-primary">
                  <MaterialIcon name="workspace_premium" filled className="text-title-md" />
                </span>
                <div className="flex flex-col">
                  <span className="font-label text-label-md text-light-on-surface">
                    Podium Pengumpul Tercepat
                  </span>
                  <span className="font-caption text-caption text-light-on-surface-muted">
                    Lihat peringkat {podium.length} murid di kelasmu
                  </span>
                </div>
              </div>
              <MaterialIcon name="chevron_right" className="shrink-0 text-title-md text-primary" />
            </button>
          </>
        )}

        {/* ====================================================================
            VIEW 3: PODIUM PENGUMPUL TERCEPAT (podium_pengumpul_tercepat.html)
        ===================================================================== */}
        {activeView === 'podium' && (
          <>
            {/* Header Podium */}
            <section className="flex flex-col gap-sm rounded-card bg-reader-terracotta p-lg text-on-reader-terracotta">
              <div className="flex items-center justify-between gap-sm">
                <span className="rounded-full bg-primary/45 px-md py-xs font-caption text-caption text-on-reader-terracotta">
                  Khusus {getClassName(assignment.classId)}
                </span>
                <span className="rounded-full bg-primary/45 px-md py-xs font-caption text-caption text-on-reader-terracotta tabular-nums">
                  {podium.length} Murid
                </span>
              </div>
              <h1 className="font-headline text-headline-lg text-balance text-on-reader-terracotta">
                Podium Pengumpul Tercepat
              </h1>
              <p className="font-label text-label-sm text-pretty text-on-reader-terracotta">
                {assignment.title}
              </p>
            </section>

            {podium.length === 0 ? (
              <EmptyState
                icon="workspace_premium"
                title="Podium Kelas Masih Kosong"
                description="Belum ada teman sekelas yang mengumpulkan tugas ini. Jadilah yang pertama meraih Mahkota #1!"
              />
            ) : (
              <>
                {/* Visual Podium Top 3 (Rank 2 Left, Rank 1 Center, Rank 3 Right) */}
                <section className="grid grid-cols-3 items-end gap-sm">
                  {podiumVisualOrder.map(({ entry, rank }) => {
                    const isFirst = rank === 1;
                    const isMe = entry.uid === profile?.uid;
                    const revCount = entry.submissionCount ?? 1;

                    return (
                      <div
                        key={entry.id}
                        className={clsx(
                          'flex flex-col items-center gap-xs rounded-card border p-md text-center',
                          isFirst
                            ? 'border-accent-amber bg-accent-amber/20'
                            : isMe
                              ? 'border-primary bg-light-surface-muted'
                              : 'border-light-outline bg-light-surface'
                        )}
                      >
                        <Avatar
                          name={entry.studentName}
                          avatarColor={entry.avatarColor}
                          avatarUrl={entry.avatarUrl}
                          size={isFirst ? 'lg' : 'md'}
                          isPro={entry.isProSnapshot}
                          showCrown={rank === 1 || rank === 2}
                          rankBadge={rank}
                        />
                        <span className="mt-xs w-full truncate font-label text-label-sm text-light-on-surface">
                          {entry.studentName}
                          {isMe ? ' (Kamu)' : ''}
                        </span>
                        {revCount > 1 && (
                          <span className="rounded-full bg-accent-amber/30 px-sm py-0.5 font-caption text-caption font-bold text-primary">
                            Diunggah {revCount}x
                          </span>
                        )}
                        <span className="font-caption text-caption text-light-on-surface-muted tabular-nums">
                          {formatTimeShortID(entry.submittedAt)}
                        </span>
                      </div>
                    );
                  })}
                </section>

                {/* Daftar Kronologis Pengumpul (#4+) */}
                {podium.length > 3 && (
                  <section className="flex flex-col gap-sm">
                    <h2 className="font-title text-title-md text-light-on-surface">
                      Urutan Pengumpulan Lainnya
                    </h2>

                    {podium.slice(3).map((entry, idx) => {
                      const rank = idx + 4;
                      const isMe = entry.uid === profile?.uid;
                      const revCount = entry.submissionCount ?? 1;
                      const submittedLate =
                        assignment.deadline?.toMillis &&
                        entry.submittedAt?.toMillis &&
                        entry.submittedAt.toMillis() > assignment.deadline.toMillis();

                      return (
                        <div
                          key={entry.id}
                          className={clsx(
                            'flex items-center justify-between gap-sm rounded-card border p-md',
                            isMe
                              ? 'border-primary bg-light-surface-muted'
                              : 'border-light-outline bg-light-surface'
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-md">
                            <span className="font-label text-label-sm text-light-on-surface-muted tabular-nums">
                              #{rank}
                            </span>
                            <Avatar
                              name={entry.studentName}
                              avatarColor={entry.avatarColor}
                              avatarUrl={entry.avatarUrl}
                              size="sm"
                              isPro={entry.isProSnapshot}
                            />
                            <div className="flex min-w-0 flex-col">
                              <div className="flex flex-wrap items-center gap-xs">
                                <span className="truncate font-label text-label-sm text-light-on-surface">
                                  {entry.studentName}
                                  {isMe ? ' (Kamu)' : ''}
                                </span>
                                {revCount > 1 && (
                                  <span className="rounded-full bg-accent-amber/30 px-xs py-0.5 font-caption text-caption font-bold text-primary">
                                    Diunggah {revCount}x
                                  </span>
                                )}
                              </div>
                              <span className="font-caption text-caption text-light-on-surface-muted tabular-nums">
                                {formatTimeShortID(entry.submittedAt)}
                              </span>
                            </div>
                          </div>

                          <span
                            className={clsx(
                              'shrink-0 rounded-full px-sm py-xs font-caption text-caption',
                              submittedLate
                                ? 'bg-pastel-pink/35 text-primary'
                                : 'bg-light-surface-muted text-light-on-surface-muted'
                            )}
                          >
                            {submittedLate ? 'Terlambat' : 'Tepat Waktu'}
                          </span>
                        </div>
                      );
                    })}
                  </section>
                )}
              </>
            )}

            {/* CTA ke Pengumpulan */}
            <button
              type="button"
              onClick={() => setView('submit')}
              className="flex w-full items-center justify-center gap-xs rounded-full bg-primary px-lg py-md font-label text-label-md text-on-primary transition-opacity duration-state-change hover:opacity-90"
            >
              <MaterialIcon name="upload_file" className="text-title-md" />
              <span>Kumpulkan / Perbarui Tugas</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
