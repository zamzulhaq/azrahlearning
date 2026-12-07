import React, { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { Avatar } from '../../components/common/Avatar';
import { EmptyState } from '../../components/common/EmptyState';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { CLASS_LIST, getClassName } from '../../constants/classes';
import { useToast } from '../../contexts/ToastContext';
import {
  calculateDiligencePercentage,
  createAssignment,
  deleteAssignment,
  saveMentorFeedback,
  subscribeAllAssignmentsAdmin,
  subscribeAllSubmissionsAdmin,
} from '../../services/assignmentService';
import { isProMembershipActive, subscribeAllProMemberships } from '../../services/proService';
import { subscribeAllSessionsAdmin } from '../../services/sessionService';
import { subscribeAllStudents } from '../../services/userService';
import type {
  Assignment,
  ClassId,
  ClassSession,
  ProMembership,
  Submission,
  SubmissionType,
  UserProfile,
} from '../../types';
import { formatDateTimeID, formatTimeShortID, toDatetimeLocalValue } from '../../utils/format';

export function AdminAssignmentsPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'review' | 'diligence'>('review');
  const [classFilter, setClassFilter] = useState<'all' | ClassId>('all');

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [proMap, setProMap] = useState<Record<string, ProMembership>>({});
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>('');
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newClassId, setNewClassId] = useState<ClassId>('pengusaha');
  const [newSessionId, setNewSessionId] = useState<string>('');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newType, setNewType] = useState<SubmissionType>('text');
  const [newDeadline, setNewDeadline] = useState(() =>
    toDatetimeLocalValue(new Date(Date.now() + 3 * 24 * 60 * 60 * 1000))
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const u1 = subscribeAllAssignmentsAdmin((list) => {
      setAssignments(list);
      setSelectedAssignmentId((prev) => prev || list[0]?.id || '');
    });
    const u2 = subscribeAllSubmissionsAdmin(setSubmissions);
    const u3 = subscribeAllStudents(setStudents);
    const u4 = subscribeAllProMemberships(setProMap);
    const u5 = subscribeAllSessionsAdmin(setSessions);
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
    };
  }, []);

  const sessionMap = useMemo(() => {
    const map: Record<string, ClassSession> = {};
    for (const s of sessions) map[s.id] = s;
    return map;
  }, [sessions]);

  const matchingClassSessions = useMemo(
    () => sessions.filter((s) => s.classId === newClassId || s.classId === 'all'),
    [sessions, newClassId]
  );

  const filteredAssignments = useMemo(
    () =>
      classFilter === 'all'
        ? assignments
        : assignments.filter((a) => a.classId === classFilter),
    [assignments, classFilter]
  );

  const selectedAssignment = useMemo(
    () =>
      filteredAssignments.find((a) => a.id === selectedAssignmentId) ||
      filteredAssignments[0] ||
      null,
    [filteredAssignments, selectedAssignmentId]
  );

  const selectedSubmissions = useMemo(() => {
    if (!selectedAssignment) return [];
    return submissions
      .filter((s) => s.assignmentId === selectedAssignment.id)
      .sort((a, b) => (a.submittedAt?.toMillis?.() ?? 0) - (b.submittedAt?.toMillis?.() ?? 0));
  }, [submissions, selectedAssignment]);

  const approvedStudents = useMemo(
    () =>
      students.filter((s) => {
        if (s.approvalStatus !== 'approved') return false;
        if (classFilter !== 'all' && s.classId !== classFilter) return false;
        return true;
      }),
    [students, classFilter]
  );

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDeadline) return;
    setSaving(true);
    try {
      const id = await createAssignment({
        classId: newClassId,
        sessionId: newSessionId,
        title: newTitle,
        description: newDesc,
        submissionType: newType,
        deadline: new Date(newDeadline),
      });
      setSelectedAssignmentId(id);
      setNewSessionId('');
      setNewTitle('');
      setNewDesc('');
      setCreateOpen(false);
      showToast('Tugas harian baru berhasil dibagikan ke kelas!', 'success');
    } catch {
      showToast('Gagal membuat tugas baru.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    if (!window.confirm('Hapus tugas ini?')) return;
    try {
      await deleteAssignment(id);
      showToast('Tugas berhasil dihapus.', 'info');
    } catch {
      showToast('Gagal menghapus tugas.', 'error');
    }
  };

  const handleSaveFeedback = async (sub: Submission) => {
    const draft = (feedbackDrafts[sub.id] ?? sub.mentorFeedback ?? '').trim();
    try {
      await saveMentorFeedback(sub.id, draft);
      showToast(`Catatan review untuk ${sub.studentName} tersimpan.`, 'success');
    } catch {
      showToast('Gagal menyimpan catatan review.', 'error');
    }
  };

  return (
    <div className="flex flex-col gap-xl">
      <header className="flex flex-wrap items-start justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg text-primary">
            Tugas Harian, Review &amp; Kerajinan Murid
          </h1>
          <p className="font-body text-body-md text-light-on-surface-muted">
            Kelola tugas per kelas, periksa jawaban pengumpul, dan pantau persentase kerajinan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-xs rounded-full bg-primary px-lg py-sm font-label text-label-md text-on-primary transition-opacity hover:opacity-90"
        >
          <MaterialIcon name="add" className="text-title-md" />
          <span>Buat Tugas Baru</span>
        </button>
      </header>

      {/* Mode tabs + Class filter */}
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div className="inline-flex rounded-full border border-light-outline bg-light-surface p-xs">
          <button
            type="button"
            onClick={() => setActiveTab('review')}
            className={clsx(
              'rounded-full px-lg py-sm font-label text-label-sm transition-colors',
              activeTab === 'review' ? 'bg-primary text-on-primary' : 'text-light-on-surface-muted'
            )}
          >
            Review Pengumpulan
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('diligence')}
            className={clsx(
              'rounded-full px-lg py-sm font-label text-label-sm transition-colors',
              activeTab === 'diligence'
                ? 'bg-primary text-on-primary'
                : 'text-light-on-surface-muted'
            )}
          >
            Rekap Kerajinan (%)
          </button>
        </div>

        <div className="flex flex-wrap gap-xs">
          {(
            [
              { id: 'all', label: 'Semua Kelas' },
              ...CLASS_LIST.map((c) => ({ id: c.id, label: c.shortName })),
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setClassFilter(chip.id)}
              className={clsx(
                'rounded-full px-md py-xs font-label text-label-sm transition-colors',
                classFilter === chip.id
                  ? 'bg-reader-terracotta text-on-reader-terracotta'
                  : 'border border-light-outline bg-light-surface text-light-on-surface-muted hover:text-primary'
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'review' ? (
        <div className="grid gap-lg lg:grid-cols-12">
          {/* Assignment selector */}
          <section className="flex flex-col gap-sm lg:col-span-5">
            {filteredAssignments.length === 0 ? (
              <EmptyState
                icon="assignment"
                title="Belum ada tugas"
                description="Buat tugas baru untuk mulai memantau pengumpulan murid."
                className="bg-light-surface"
              />
            ) : (
              filteredAssignments.map((task) => {
                const subCount = submissions.filter((s) => s.assignmentId === task.id).length;
                const active = selectedAssignment?.id === task.id;
                return (
                  <div
                    key={task.id}
                    onClick={() => setSelectedAssignmentId(task.id)}
                    className={clsx(
                      'cursor-pointer rounded-card border p-lg transition-colors',
                      active
                        ? 'border-primary bg-light-surface shadow-sm'
                        : 'border-light-outline bg-light-surface hover:border-reader-terracotta/50'
                    )}
                  >
                    <div className="flex items-start justify-between gap-sm">
                      <span className="rounded-full bg-light-surface-muted px-sm py-xs font-caption text-caption text-primary">
                        {getClassName(task.classId)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteAssignment(task.id);
                        }}
                        className="rounded-full p-xs text-light-on-surface-muted hover:bg-pastel-pink/35 hover:text-primary"
                        aria-label="Hapus tugas"
                      >
                        <MaterialIcon name="delete" className="text-label-md" />
                      </button>
                    </div>
                    <h3 className="mt-sm font-label text-label-md text-primary">{task.title}</h3>
                    {task.sessionId && sessionMap[task.sessionId] && (
                      <p className="mt-xs inline-flex rounded-full bg-pastel-lilac/35 px-sm py-0.5 font-caption text-caption text-primary">
                        Pertemuan: {sessionMap[task.sessionId].title}
                      </p>
                    )}
                    <div className="mt-sm flex items-center justify-between font-caption text-caption text-light-on-surface-muted">
                      <span>Tenggat: {formatDateTimeID(task.deadline)}</span>
                      <span className="font-bold text-reader-terracotta">{subCount} terkumpul</span>
                    </div>
                  </div>
                );
              })
            )}
          </section>

          {/* Submissions Inspector */}
          <section className="rounded-card border border-light-outline bg-light-surface p-lg lg:col-span-7">
            {!selectedAssignment ? (
              <EmptyState
                icon="workspace_premium"
                title="Pilih Tugas"
                description="Pilih tugas di sebelah kiri untuk memeriksa jawaban & urutan podium murid."
              />
            ) : (
              <div className="flex flex-col gap-lg">
                <div className="border-b border-light-outline pb-md">
                  <span className="rounded-full bg-pastel-lilac/40 px-md py-xs font-caption text-caption font-bold text-primary">
                    {getClassName(selectedAssignment.classId)} • Format:{' '}
                    {selectedAssignment.submissionType.toUpperCase()}
                  </span>
                  <h2 className="mt-sm font-headline text-headline-md text-primary">
                    {selectedAssignment.title}
                  </h2>
                  <p className="mt-xs font-body text-label-sm text-light-on-surface-muted">
                    {selectedAssignment.description}
                  </p>
                </div>

                {selectedSubmissions.length === 0 ? (
                  <EmptyState
                    icon="assignment"
                    title="Belum ada yang mengumpulkan"
                    description="Jawaban murid akan tampil di sini urut dari pengumpul tercepat (Podium #1)."
                  />
                ) : (
                  <div className="flex flex-col gap-md">
                    {selectedSubmissions.map((sub, idx) => {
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
                          className="rounded-card border border-light-outline bg-light-surface-muted/60 p-md"
                        >
                          <div className="flex items-center justify-between gap-sm">
                            <div className="flex items-center gap-md">
                              <Avatar
                                name={sub.studentName}
                                avatarColor={sub.avatarColor}
                                avatarUrl={sub.avatarUrl}
                                size="sm"
                                isPro={sub.isProSnapshot}
                                showCrown={rank === 1 || rank === 2}
                                rankBadge={topRank}
                              />
                              <div>
                                <div className="flex flex-wrap items-center gap-xs">
                                  <p className="font-label text-label-sm text-primary">
                                    {sub.studentName}{' '}
                                    <span className="text-reader-terracotta">(#{rank})</span>
                                  </p>
                                  {(sub.submissionCount ?? 1) > 1 && (
                                    <span className="rounded-full bg-accent-amber/30 px-sm py-0.5 font-caption text-caption font-bold text-primary">
                                      Diunggah {sub.submissionCount}x
                                    </span>
                                  )}
                                </div>
                                <p className="font-caption text-caption text-light-on-surface-muted">
                                  Dikumpulkan {formatTimeShortID(sub.submittedAt)}
                                </p>
                              </div>
                            </div>
                            {sub.mentorFeedback && (
                              <span className="inline-flex items-center gap-xs rounded-full bg-accent-sage/35 px-sm py-xs font-caption text-caption text-primary">
                                <MaterialIcon name="check_circle" className="text-caption" />
                                Direview
                              </span>
                            )}
                          </div>

                          {/* Answer Content */}
                          <div className="mt-md rounded-control border border-light-outline bg-light-surface p-md font-body text-label-sm text-light-on-surface">
                            {isImg ? (
                              <img
                                src={sub.content}
                                alt={`Lampiran ${sub.studentName}`}
                                className="max-h-56 rounded-sm object-contain"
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

                          {/* Mentor Feedback Input */}
                          <div className="mt-md flex gap-sm">
                            <input
                              type="text"
                              value={feedbackDrafts[sub.id] ?? sub.mentorFeedback ?? ''}
                              onChange={(e) =>
                                setFeedbackDrafts((prev) => ({
                                  ...prev,
                                  [sub.id]: e.target.value,
                                }))
                              }
                              placeholder="Tulis catatan review / apresiasi mentor..."
                              className="flex-1 rounded-full border border-light-outline bg-light-surface px-md py-sm font-body text-label-sm focus:border-reader-terracotta focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveFeedback(sub)}
                              className="inline-flex items-center gap-xs rounded-full bg-primary px-lg py-sm font-label text-label-sm text-on-primary hover:opacity-90"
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
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Rekap Kerajinan Pengumpulan Tugas (%) */
        <section className="flex flex-col gap-md rounded-card border border-light-outline bg-light-surface p-lg">
          <div>
            <h2 className="font-title text-title-md text-primary">
              Rekapitulasi Kerajinan Pengumpulan Tugas
            </h2>
            <p className="mt-xs font-caption text-caption text-light-on-surface-muted">
              Rumus otomatis: (Tugas Dikumpulkan ÷ Total Tugas Kelas) × 100%
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left">
              <thead>
                <tr className="border-b border-light-outline text-light-on-surface-muted">
                  <th className="pb-md font-caption text-caption">Murid</th>
                  <th className="pb-md font-caption text-caption">Kelas</th>
                  <th className="pb-md font-caption text-caption">Progress Tugas</th>
                  <th className="pb-md text-right font-caption text-caption">Persentase</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline">
                {approvedStudents.map((st) => {
                  const classAssignments = assignments.filter((a) => a.classId === st.classId);
                  const classAssignmentIds = new Set(classAssignments.map((a) => a.id));
                  const submittedCount = submissions.filter(
                    (s) => s.uid === st.uid && classAssignmentIds.has(s.assignmentId)
                  ).length;
                  const pct = calculateDiligencePercentage(
                    submittedCount,
                    classAssignments.length
                  );
                  const isPro = isProMembershipActive(proMap[st.uid]);

                  return (
                    <tr key={st.uid} className="hover:bg-light-surface-muted/50">
                      <td className="py-md pr-md">
                        <div className="flex items-center gap-md">
                          <Avatar
                            name={st.fullName}
                            avatarColor={st.avatarColor}
                            size="sm"
                            isPro={isPro}
                          />
                          <div>
                            <p className="font-label text-label-md text-primary">{st.fullName}</p>
                            <p className="font-caption text-caption text-light-on-surface-muted">
                              {st.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-md pr-md font-label text-label-sm text-light-on-surface">
                        {getClassName(st.classId)}
                      </td>
                      <td className="py-md pr-md">
                        <div className="flex items-center gap-md">
                          <div className="h-2 w-28 overflow-hidden rounded-full bg-light-surface-muted">
                            <div
                              className="h-full rounded-full bg-accent-sage"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-caption text-caption text-light-on-surface-muted tabular-nums">
                            {submittedCount}/{classAssignments.length} tugas
                          </span>
                        </div>
                      </td>
                      <td className="py-md text-right">
                        <span className="rounded-full bg-accent-sage/35 px-md py-xs font-label text-label-sm text-primary tabular-nums">
                          {pct}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Create Assignment Modal */}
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
              <h2 className="font-headline text-headline-md text-primary">Buat Tugas Harian Baru</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-light-surface-muted text-primary"
              >
                <MaterialIcon name="close" className="text-title-md" />
              </button>
            </div>

            <form onSubmit={handleCreateAssignment} className="mt-lg flex flex-col gap-md">
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">
                  Target Kelas (Terisolasi)
                </label>
                <select
                  value={newClassId}
                  onChange={(e) => {
                    setNewClassId(e.target.value as ClassId);
                    setNewSessionId('');
                  }}
                  className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md focus:border-reader-terracotta focus:outline-none"
                >
                  {CLASS_LIST.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">
                  Tautkan ke Pertemuan / Sesi (Opsional)
                </label>
                <select
                  value={newSessionId}
                  onChange={(e) => setNewSessionId(e.target.value)}
                  className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-label-sm focus:border-reader-terracotta focus:outline-none"
                >
                  <option value="">Umum (hanya tampil di daftar Tugas)</option>
                  {matchingClassSessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.isProOnly ? '[PRO] ' : ''}
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">Judul Tugas</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Contoh: Latihan Membuat Prompt Copywriting Produk"
                  required
                  className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md focus:border-reader-terracotta focus:outline-none"
                />
              </div>
              <div className="grid gap-md sm:grid-cols-2">
                <div className="flex flex-col gap-xs">
                  <label className="font-label text-label-sm text-primary">
                    Format Pengumpulan
                  </label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as SubmissionType)}
                    className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-label-sm focus:border-reader-terracotta focus:outline-none"
                  >
                    <option value="text">Teks / Copy-Paste Prompt</option>
                    <option value="link">Link Google Drive / URL Karya</option>
                    <option value="file">Upload Gambar / File</option>
                  </select>
                </div>
                <div className="flex flex-col gap-xs">
                  <label className="font-label text-label-sm text-primary">
                    Tenggat Waktu (Deadline)
                  </label>
                  <input
                    type="datetime-local"
                    value={newDeadline}
                    onChange={(e) => setNewDeadline(e.target.value)}
                    required
                    className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-label-sm focus:border-reader-terracotta focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">Instruksi Tugas</label>
                <textarea
                  rows={4}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Jelaskan langkah pengerjaan tugas dengan jelas..."
                  required
                  className="w-full rounded-control border border-light-outline bg-light-surface p-md font-body text-body-md focus:border-reader-terracotta focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-full bg-primary py-md font-label text-label-md text-on-primary transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Terbitkan Tugas'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
