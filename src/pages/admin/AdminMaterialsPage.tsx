import React, { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { EmptyState } from '../../components/common/EmptyState';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { DriveVideoModal } from '../../components/reader/DriveVideoModal';
import { EditorialReaderView } from '../../components/reader/EditorialReaderView';
import { RegularMaterialModal } from '../../components/reader/RegularMaterialModal';
import { CLASS_LIST, getClassName } from '../../constants/classes';
import { useToast } from '../../contexts/ToastContext';
import {
  deleteRegularMaterial,
  saveRegularMaterial,
  subscribeAllRegularMaterialsAdmin,
} from '../../services/materialService';
import {
  deleteProMaterial,
  saveProMaterial,
  subscribeAllProMaterialsAdmin,
} from '../../services/proService';
import { subscribeAllSessionsAdmin } from '../../services/sessionService';
import type {
  ClassId,
  ClassSession,
  ProMaterial,
  ProMaterialCategory,
  RegularMaterial,
  TargetClassId,
} from '../../types';
import { formatDateID } from '../../utils/format';

type AccessTier = 'free' | 'pro';
type TierFilter = 'all' | 'free' | 'pro';

type UnifiedMaterialItem =
  | { tier: 'free'; createdMs: number; data: RegularMaterial }
  | { tier: 'pro'; createdMs: number; data: ProMaterial };

export function AdminMaterialsPage() {
  const { showToast } = useToast();
  const [regularMaterials, setRegularMaterials] = useState<RegularMaterial[]>([]);
  const [proMaterials, setProMaterials] = useState<ProMaterial[]>([]);
  const [sessions, setSessions] = useState<ClassSession[]>([]);

  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [classFilter, setClassFilter] = useState<'all' | ClassId>('all');

  // Preview modals
  const [previewRegular, setPreviewRegular] = useState<RegularMaterial | null>(null);
  const [previewReader, setPreviewReader] = useState<ProMaterial | null>(null);
  const [previewVideo, setPreviewVideo] = useState<ProMaterial | null>(null);

  // Unified Create / Edit modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [editingOriginalTier, setEditingOriginalTier] = useState<AccessTier | null>(null);

  const [accessTier, setAccessTier] = useState<AccessTier>('free');
  const [targetClassId, setTargetClassId] = useState<TargetClassId>('all');
  const [linkedSessionId, setLinkedSessionId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [teaser, setTeaser] = useState('');
  const [coverVariant, setCoverVariant] = useState(0);

  // Free/Regular fields
  const [bodyContent, setBodyContent] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');

  // Pro fields
  const [proCategory, setProCategory] = useState<ProMaterialCategory>('markdown_prompt');
  const [markdownContent, setMarkdownContent] = useState('');
  const [driveEmbedUrl, setDriveEmbedUrl] = useState('');

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const u1 = subscribeAllRegularMaterialsAdmin(setRegularMaterials);
    const u2 = subscribeAllProMaterialsAdmin(setProMaterials);
    const u3 = subscribeAllSessionsAdmin(setSessions);
    return () => {
      u1();
      u2();
      u3();
    };
  }, []);

  const sessionMap = useMemo(() => {
    const map: Record<string, ClassSession> = {};
    for (const s of sessions) map[s.id] = s;
    return map;
  }, [sessions]);

  const matchingSessionsForForm = useMemo(() => {
    return sessions.filter((s) => {
      if (targetClassId === 'all') return true;
      return s.classId === targetClassId || s.classId === 'all';
    });
  }, [sessions, targetClassId]);

  const unifiedList = useMemo<UnifiedMaterialItem[]>(() => {
    const items: UnifiedMaterialItem[] = [
      ...regularMaterials.map((data) => ({
        tier: 'free' as const,
        createdMs: data.createdAt?.toMillis?.() ?? 0,
        data,
      })),
      ...proMaterials.map((data) => ({
        tier: 'pro' as const,
        createdMs: data.createdAt?.toMillis?.() ?? 0,
        data,
      })),
    ];

    return items
      .filter((item) => {
        if (tierFilter !== 'all' && item.tier !== tierFilter) return false;
        if (
          classFilter !== 'all' &&
          item.data.targetClassId !== classFilter &&
          item.data.targetClassId !== 'all'
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.createdMs - a.createdMs);
  }, [regularMaterials, proMaterials, tierFilter, classFilter]);

  const openCreateModal = (defaultTier: AccessTier = 'free') => {
    setEditingId(undefined);
    setEditingOriginalTier(null);
    setAccessTier(defaultTier);
    setTargetClassId('all');
    setLinkedSessionId('');
    setTitle('');
    setTeaser('');
    setCoverVariant((regularMaterials.length + proMaterials.length) % 5);
    setBodyContent('');
    setReferenceUrl('');
    setProCategory('markdown_prompt');
    setMarkdownContent(
      `Selamat datang di panduan private prompt eksklusif Azrah Learning Space.\n\n## Struktur Prompt Utama\n\n\`\`\`text\nPeran: Bertindaklah sebagai mentor bisnis digital.\nTugas: Buat 5 ide konten hangat dan persuasif.\n\`\`\`\n`
    );
    setDriveEmbedUrl('');
    setModalOpen(true);
  };

  const openEditRegular = (item: RegularMaterial) => {
    setEditingId(item.id);
    setEditingOriginalTier('free');
    setAccessTier('free');
    setTargetClassId(item.targetClassId);
    setLinkedSessionId(item.sessionId || '');
    setTitle(item.title);
    setTeaser(item.teaser || '');
    setCoverVariant(item.coverVariant ?? 1);
    setBodyContent(item.bodyContent || '');
    setReferenceUrl(item.referenceUrl || '');
    setModalOpen(true);
  };

  const openEditPro = (item: ProMaterial) => {
    setEditingId(item.id);
    setEditingOriginalTier('pro');
    setAccessTier('pro');
    setTargetClassId(item.targetClassId);
    setLinkedSessionId(item.sessionId || '');
    setTitle(item.title);
    setTeaser(item.teaser || '');
    setCoverVariant(item.coverVariant ?? 0);
    setProCategory(item.category);
    setMarkdownContent(item.markdownContent || '');
    setDriveEmbedUrl(item.driveEmbedUrl || '');
    setModalOpen(true);
  };

  const handleImportMdFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setMarkdownContent(text);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.(md|markdown|txt)$/i, ''));
      }
      showToast(`File "${file.name}" berhasil dimuat ke editor Markdown!`, 'success');
    } catch {
      showToast('Gagal membaca file .md dari perangkat.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Judul materi wajib diisi.', 'error');
      return;
    }

    setSaving(true);
    try {
      if (accessTier === 'free') {
        if (!bodyContent.trim()) {
          showToast('Isi materi bacaan reguler tidak boleh kosong.', 'error');
          setSaving(false);
          return;
        }
        await saveRegularMaterial(
          {
            id: editingOriginalTier === 'free' ? editingId : undefined,
            title,
            targetClassId,
            sessionId: linkedSessionId,
            teaser,
            bodyContent,
            referenceUrl,
            coverVariant,
          },
          !editingId
        );
        if (editingId && editingOriginalTier === 'pro') {
          await deleteProMaterial(editingId);
        }
        showToast(
          editingId
            ? 'Materi Reguler (Free & Pro) diperbarui!'
            : 'Materi Reguler (Free & Pro) berhasil diterbitkan!',
          'success'
        );
      } else {
        if (proCategory === 'markdown_prompt' && !markdownContent.trim()) {
          showToast('Konten Markdown (.md) / Private Prompt tidak boleh kosong.', 'error');
          setSaving(false);
          return;
        }
        if (proCategory === 'drive_video' && !driveEmbedUrl.trim()) {
          showToast('Link video Google Drive wajib diisi.', 'error');
          setSaving(false);
          return;
        }
        await saveProMaterial(
          {
            id: editingOriginalTier === 'pro' ? editingId : undefined,
            title,
            category: proCategory,
            targetClassId,
            sessionId: linkedSessionId,
            teaser,
            coverVariant,
            markdownContent,
            driveEmbedUrl,
          },
          !editingId
        );
        if (editingId && editingOriginalTier === 'free') {
          await deleteRegularMaterial(editingId);
        }
        showToast(
          editingId ? 'Materi Pro diperbarui!' : 'Materi Eksklusif Pro berhasil diterbitkan!',
          'success'
        );
      }
      setModalOpen(false);
    } catch {
      showToast('Gagal menyimpan materi.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: UnifiedMaterialItem) => {
    if (!window.confirm(`Hapus materi "${item.data.title}" secara permanen?`)) return;
    try {
      if (item.tier === 'free') {
        await deleteRegularMaterial(item.data.id);
      } else {
        await deleteProMaterial(item.data.id);
      }
      showToast('Materi berhasil dihapus.', 'info');
    } catch {
      showToast('Gagal menghapus materi.', 'error');
    }
  };

  return (
    <div className="flex flex-col gap-xl">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg text-primary">
            Bank Materi Belajar (Free &amp; Pro)
          </h1>
          <p className="font-body text-body-md text-light-on-surface-muted">
            Kelola materi bacaan untuk seluruh murid (Free &amp; Pro) maupun konten eksklusif Pro
            (File `.md` Prompt &amp; Video Google Drive).
          </p>
        </div>
        <div className="flex flex-wrap gap-sm">
          <button
            type="button"
            onClick={() => openCreateModal('free')}
            className="inline-flex items-center gap-xs rounded-full bg-accent-sage px-lg py-sm font-label text-label-md text-primary transition-opacity hover:opacity-90"
          >
            <MaterialIcon name="add" className="text-title-md" />
            <span>Tambah Materi Free</span>
          </button>
          <button
            type="button"
            onClick={() => openCreateModal('pro')}
            className="inline-flex items-center gap-xs rounded-full bg-primary px-lg py-sm font-label text-label-md text-on-primary transition-opacity hover:opacity-90"
          >
            <MaterialIcon name="workspace_premium" filled className="text-title-md text-accent-amber" />
            <span>Tambah Materi Pro</span>
          </button>
        </div>
      </header>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex flex-wrap gap-xs">
          {(
            [
              { id: 'all', label: `Semua (${regularMaterials.length + proMaterials.length})` },
              { id: 'free', label: `Free & Pro (${regularMaterials.length})` },
              { id: 'pro', label: `Khusus Pro (${proMaterials.length})` },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setTierFilter(chip.id)}
              className={clsx(
                'rounded-full px-lg py-sm font-label text-label-sm transition-colors',
                tierFilter === chip.id
                  ? 'bg-primary text-on-primary'
                  : 'border border-light-outline bg-light-surface text-light-on-surface-muted hover:text-primary'
              )}
            >
              {chip.label}
            </button>
          ))}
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

      {/* Materials Grid */}
      {unifiedList.length === 0 ? (
        <EmptyState
          icon="menu_book"
          title="Belum ada materi pada filter ini"
          description="Klik Tambah Materi Free untuk materi kelas umum, atau Tambah Materi Pro untuk file .md prompt & rekaman video."
          className="bg-light-surface"
        />
      ) : (
        <div className="grid gap-md md:grid-cols-2">
          {unifiedList.map((item) => {
            const isFree = item.tier === 'free';
            const isPrompt = !isFree && item.data.category === 'markdown_prompt';

            return (
              <div
                key={`${item.tier}_${item.data.id}`}
                className="flex flex-col justify-between gap-md rounded-card border border-light-outline bg-light-surface p-lg"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-sm">
                    {isFree ? (
                      <span className="inline-flex items-center gap-xs rounded-full bg-accent-sage/35 px-md py-xs font-caption text-caption font-bold text-primary">
                        <MaterialIcon name="group" className="text-label-sm" />
                        Semua Murid (Free &amp; Pro)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-xs rounded-full bg-accent-amber px-md py-xs font-caption text-caption font-bold text-primary">
                        <MaterialIcon name="workspace_premium" filled className="text-label-sm" />
                        {isPrompt ? 'Pro • Prompt .md' : 'Pro • Video Drive'}
                      </span>
                    )}
                    <span className="rounded-full bg-light-surface-muted px-sm py-xs font-caption text-caption text-light-on-surface-muted">
                      {getClassName(item.data.targetClassId)}
                    </span>
                  </div>

                  <h3 className="mt-md font-title text-title-md text-primary">{item.data.title}</h3>
                  <p className="mt-xs line-clamp-2 font-caption text-caption text-light-on-surface-muted">
                    {item.data.teaser ||
                      (isFree ? item.data.bodyContent : 'Konten eksklusif anggota Pro aktif.')}
                  </p>
                  {item.data.sessionId && sessionMap[item.data.sessionId] && (
                    <p className="mt-sm inline-flex rounded-full bg-pastel-lilac/35 px-sm py-0.5 font-caption text-caption text-primary">
                      Pertemuan: {sessionMap[item.data.sessionId].title}
                    </p>
                  )}
                  {item.data.createdAt && (
                    <p className="mt-xs font-caption text-caption text-light-text-secondary">
                      Dibuat {formatDateID(item.data.createdAt)}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-light-outline pt-md">
                  <button
                    type="button"
                    onClick={() => {
                      if (item.tier === 'free') setPreviewRegular(item.data);
                      else if (item.data.category === 'markdown_prompt') setPreviewReader(item.data);
                      else setPreviewVideo(item.data);
                    }}
                    className={clsx(
                      'inline-flex items-center gap-xs rounded-full px-md py-xs font-label text-label-sm transition-opacity hover:opacity-90',
                      isFree
                        ? 'bg-accent-sage text-primary'
                        : 'bg-reader-terracotta text-on-reader-terracotta'
                    )}
                  >
                    <MaterialIcon name="visibility" className="text-label-md" />
                    <span>
                      {isFree
                        ? 'Preview Materi'
                        : isPrompt
                          ? 'Preview Editorial Reader'
                          : 'Preview Video'}
                    </span>
                  </button>

                  <div className="flex items-center gap-xs">
                    <button
                      type="button"
                      onClick={() =>
                        item.tier === 'free'
                          ? openEditRegular(item.data)
                          : openEditPro(item.data)
                      }
                      className="rounded-full border border-light-outline bg-light-surface px-md py-xs font-label text-label-sm text-primary hover:bg-light-surface-muted"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-pastel-pink/35 text-primary hover:bg-pastel-pink/55"
                      aria-label="Hapus materi"
                    >
                      <MaterialIcon name="delete" className="text-label-md" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Unified Create / Edit Material Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary/45 p-lg"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-sheet bg-light-surface p-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-sm">
              <div>
                <h2 className="font-headline text-headline-md text-primary">
                  {editingId ? 'Edit Materi Belajar' : 'Terbitkan Materi Belajar Baru'}
                </h2>
                <p className="mt-xs font-caption text-caption text-light-on-surface-muted">
                  Tentukan target akses (Semua Murid vs Khusus Pro) dan target kelas penerima.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-light-surface-muted text-primary"
              >
                <MaterialIcon name="close" className="text-title-md" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-lg flex flex-col gap-md">
              {/* 1. Target Akses Selector */}
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">
                  1. Target Akses Murid
                </label>
                <div className="grid grid-cols-1 gap-md sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setAccessTier('free')}
                    className={clsx(
                      'flex flex-col items-start rounded-card border-2 p-md text-left transition-colors',
                      accessTier === 'free'
                        ? 'border-primary bg-accent-sage/25'
                        : 'border-light-outline bg-light-surface-muted/50 hover:border-primary/40'
                    )}
                  >
                    <span className="inline-flex items-center gap-xs rounded-full bg-accent-sage px-sm py-0.5 font-caption text-caption font-bold text-primary">
                      Semua Murid (Free &amp; Pro)
                    </span>
                    <p className="mt-sm font-label text-label-sm text-primary">
                      Materi Bacaan Reguler
                    </p>
                    <p className="mt-xs font-caption text-caption text-light-on-surface-muted">
                      Catatan pelajaran / materi bacaan teks standar (tanpa file .md prompt &amp;
                      video rekaman Pro).
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAccessTier('pro')}
                    className={clsx(
                      'flex flex-col items-start rounded-card border-2 p-md text-left transition-colors',
                      accessTier === 'pro'
                        ? 'border-reader-terracotta bg-pastel-lilac/25'
                        : 'border-light-outline bg-light-surface-muted/50 hover:border-primary/40'
                    )}
                  >
                    <span className="inline-flex items-center gap-xs rounded-full bg-accent-amber px-sm py-0.5 font-caption text-caption font-bold text-primary">
                      Khusus Akun Pro
                    </span>
                    <p className="mt-sm font-label text-label-sm text-primary">
                      Prompt .md / Rekaman Video
                    </p>
                    <p className="mt-xs font-caption text-caption text-light-on-surface-muted">
                      Editorial Reader + Salin Prompt (.md) atau Video Google Drive. Terkunci bagi
                      akun Free.
                    </p>
                  </button>
                </div>
              </div>

              {/* 2. Target Class & Format */}
              <div className="grid gap-md sm:grid-cols-2">
                <div className="flex flex-col gap-xs">
                  <label className="font-label text-label-sm text-primary">2. Target Kelas</label>
                  <select
                    value={targetClassId}
                    onChange={(e) => setTargetClassId(e.target.value as TargetClassId)}
                    className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-label-sm focus:border-reader-terracotta focus:outline-none"
                  >
                    <option value="all">Semua Kelas</option>
                    {CLASS_LIST.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {accessTier === 'pro' ? (
                  <div className="flex flex-col gap-xs">
                    <label className="font-label text-label-sm text-primary">
                      Format Konten Pro
                    </label>
                    <select
                      value={proCategory}
                      onChange={(e) => setProCategory(e.target.value as ProMaterialCategory)}
                      className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-label-sm focus:border-reader-terracotta focus:outline-none"
                    >
                      <option value="markdown_prompt">File .md &amp; Private Prompt (Reader)</option>
                      <option value="drive_video">Rekaman Video Google Drive</option>
                    </select>
                  </div>
                ) : (
                  <div className="flex flex-col gap-xs">
                    <label className="font-label text-label-sm text-primary">
                      Format Konten Free
                    </label>
                    <div className="flex items-center gap-xs rounded-control bg-accent-sage/25 px-md py-sm font-label text-label-sm text-primary">
                      <MaterialIcon name="article" className="text-title-md" />
                      Materi Bacaan Kelas (Standar)
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Optional Session Linking */}
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">
                  3. Tautkan ke Pertemuan / Sesi (Opsional)
                </label>
                <select
                  value={linkedSessionId}
                  onChange={(e) => setLinkedSessionId(e.target.value)}
                  className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-label-sm focus:border-reader-terracotta focus:outline-none"
                >
                  <option value="">Umum (tidak terikat pertemuan tertentu)</option>
                  {matchingSessionsForForm.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.isProOnly ? '[PRO] ' : ''}
                      {s.title} — {getClassName(s.classId)}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4. Title & Teaser */}
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">Judul Materi</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    accessTier === 'free'
                      ? 'Contoh: Ringkasan Dasar AI & Etika Penggunaan untuk Pemula'
                      : 'Contoh: Playbook Prompt Riset Pasar UMKM (.md)'
                  }
                  required
                  className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md focus:border-reader-terracotta focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">
                  Ringkasan Singkat (Teaser)
                </label>
                <input
                  type="text"
                  value={teaser}
                  onChange={(e) => setTeaser(e.target.value)}
                  placeholder="Ringkasan 1 kalimat yang tampil pada kartu materi"
                  className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md focus:border-reader-terracotta focus:outline-none"
                />
              </div>

              {/* Conditional Content Fields */}
              {accessTier === 'free' ? (
                <>
                  <div className="flex flex-col gap-xs">
                    <label className="font-label text-label-sm text-primary">
                      Isi Materi Bacaan Kelas
                    </label>
                    <textarea
                      rows={8}
                      value={bodyContent}
                      onChange={(e) => setBodyContent(e.target.value)}
                      placeholder="Tulis penjelasan, poin-poin rangkuman pertemuan, atau catatan belajar..."
                      required
                      className="w-full rounded-control border border-light-outline bg-light-surface p-md font-body text-body-md leading-relaxed focus:border-reader-terracotta focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-xs">
                    <label className="font-label text-label-sm text-primary">
                      Tautan Referensi Tambahan (Opsional)
                    </label>
                    <input
                      type="url"
                      value={referenceUrl}
                      onChange={(e) => setReferenceUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md focus:border-reader-terracotta focus:outline-none"
                    />
                  </div>
                </>
              ) : proCategory === 'markdown_prompt' ? (
                <div className="flex flex-col gap-xs">
                  <div className="flex flex-wrap items-center justify-between gap-sm">
                    <label className="font-label text-label-sm text-primary">
                      Konten Markdown (.md) &amp; Private Prompt
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-xs rounded-full bg-pastel-lilac/40 px-md py-xs font-caption text-caption font-bold text-primary hover:bg-pastel-lilac/60">
                      <MaterialIcon name="upload_file" className="text-label-md" />
                      <span>Import File .md</span>
                      <input
                        type="file"
                        accept=".md,.markdown,.txt"
                        onChange={handleImportMdFile}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <textarea
                    rows={10}
                    value={markdownContent}
                    onChange={(e) => setMarkdownContent(e.target.value)}
                    placeholder="# Judul Materi&#10;&#10;Tulis atau import file .md di sini..."
                    required
                    className="w-full rounded-control border border-light-outline bg-light-surface p-md font-mono text-label-sm leading-relaxed focus:border-reader-terracotta focus:outline-none"
                  />
                </div>
              ) : (
                <div className="flex flex-col gap-xs">
                  <label className="font-label text-label-sm text-primary">
                    Link Video Rekaman Google Drive
                  </label>
                  <input
                    type="url"
                    value={driveEmbedUrl}
                    onChange={(e) => setDriveEmbedUrl(e.target.value)}
                    placeholder="https://drive.google.com/file/d/.../view"
                    required
                    className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md focus:border-reader-terracotta focus:outline-none"
                  />
                  <p className="font-caption text-caption text-light-on-surface-muted">
                    Link Google Drive otomatis dikonversi ke pemutar `/preview` khusus anggota Pro.
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-full bg-primary py-md font-label text-label-md text-on-primary transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {saving
                  ? 'Menyimpan...'
                  : editingId
                    ? 'Simpan Perubahan Materi'
                    : accessTier === 'free'
                      ? 'Terbitkan Materi untuk Semua Murid'
                      : 'Terbitkan Materi Khusus Pro'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Live Preview Modals */}
      {previewRegular && (
        <RegularMaterialModal
          material={previewRegular}
          onClose={() => setPreviewRegular(null)}
        />
      )}
      {previewReader && (
        <EditorialReaderView material={previewReader} onClose={() => setPreviewReader(null)} />
      )}
      {previewVideo && (
        <DriveVideoModal material={previewVideo} onClose={() => setPreviewVideo(null)} />
      )}
    </div>
  );
}
