import React, { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { Avatar } from '../../components/common/Avatar';
import { EmptyState } from '../../components/common/EmptyState';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { DriveVideoModal } from '../../components/reader/DriveVideoModal';
import { EditorialReaderView } from '../../components/reader/EditorialReaderView';
import { CLASS_LIST, getClassName } from '../../constants/classes';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import {
  deleteProMaterial,
  getProPlanLabel,
  getProRemainingText,
  isProMembershipActive,
  isProMembershipExpired,
  revokeProMembership,
  saveProMaterial,
  startProMembership,
  subscribeAllProMaterialsAdmin,
  subscribeAllProMemberships,
} from '../../services/proService';
import { saveAppSettings, subscribeAllStudents } from '../../services/userService';
import type {
  ProMaterial,
  ProMaterialCategory,
  ProMembership,
  TargetClassId,
  UserProfile,
} from '../../types';
import { formatDateTimeID } from '../../utils/format';

export function AdminProManagerPage() {
  const { appSettings } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'members' | 'materials' | 'settings'>('members');
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [proMap, setProMap] = useState<Record<string, ProMembership>>({});
  const [materials, setMaterials] = useState<ProMaterial[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [busyUid, setBusyUid] = useState<string | null>(null);

  // Material modal & preview states
  const [materialModalOpen, setMaterialModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [matTitle, setMatTitle] = useState('');
  const [matCategory, setMatCategory] = useState<ProMaterialCategory>('markdown_prompt');
  const [matTargetClass, setMatTargetClass] = useState<TargetClassId>('all');
  const [matTeaser, setMatTeaser] = useState('');
  const [matCoverVariant, setMatCoverVariant] = useState(0);
  const [matMarkdown, setMatMarkdown] = useState('');
  const [matDriveUrl, setMatDriveUrl] = useState('');
  const [savingMat, setSavingMat] = useState(false);

  const [previewReader, setPreviewReader] = useState<ProMaterial | null>(null);
  const [previewVideo, setPreviewVideo] = useState<ProMaterial | null>(null);

  // WhatsApp settings state
  const [waNumber, setWaNumber] = useState(appSettings.adminWhatsApp);
  const [adminName, setAdminName] = useState(appSettings.adminName);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setWaNumber(appSettings.adminWhatsApp);
    setAdminName(appSettings.adminName);
  }, [appSettings]);

  useEffect(() => {
    const u1 = subscribeAllStudents(setStudents);
    const u2 = subscribeAllProMemberships(setProMap);
    const u3 = subscribeAllProMaterialsAdmin(setMaterials);
    return () => {
      u1();
      u2();
      u3();
    };
  }, []);

  const approvedStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students
      .filter((s) => s.approvalStatus === 'approved')
      .filter((s) => {
        if (!q) return true;
        return s.fullName.toLowerCase().includes(q) || s.email.toLowerCase().includes(q);
      });
  }, [students, searchQuery]);

  const activeProCount = useMemo(
    () => approvedStudents.filter((s) => isProMembershipActive(proMap[s.uid])).length,
    [approvedStudents, proMap]
  );

  const handleStartPro = async (student: UserProfile, planType: 'trial_7d' | 'monthly_30d') => {
    setBusyUid(student.uid);
    try {
      await startProMembership(student.uid, student.fullName, planType);
      showToast(
        `Pro (${getProPlanLabel(planType)}) diaktifkan untuk ${student.fullName}!`,
        'success'
      );
    } catch {
      showToast('Gagal mengaktifkan membership Pro.', 'error');
    } finally {
      setBusyUid(null);
    }
  };

  const handleRevokePro = async (student: UserProfile) => {
    if (!window.confirm(`Lepas paksa status Pro milik ${student.fullName}?`)) return;
    setBusyUid(student.uid);
    try {
      await revokeProMembership(student.uid, student.fullName);
      showToast(`Status Pro ${student.fullName} telah dilepas paksa.`, 'info');
    } catch {
      showToast('Gagal mencabut status Pro.', 'error');
    } finally {
      setBusyUid(null);
    }
  };

  const openCreateMaterial = () => {
    setEditingId(undefined);
    setMatTitle('');
    setMatCategory('markdown_prompt');
    setMatTargetClass('all');
    setMatTeaser('');
    setMatCoverVariant(materials.length % 5);
    setMatMarkdown(
      `Selamat datang di panduan private prompt eksklusif Azrah Learning Space.\n\n## Struktur Prompt Utama\n\n\`\`\`text\nPeran: Bertindaklah sebagai mentor bisnis digital profesional.\nKonteks: [Jelaskan produk atau target kelasmu]\nTugas: Buat 5 ide konten edukatif yang hangat dan persuasif.\n\`\`\`\n`
    );
    setMatDriveUrl('');
    setMaterialModalOpen(true);
  };

  const openEditMaterial = (item: ProMaterial) => {
    setEditingId(item.id);
    setMatTitle(item.title);
    setMatCategory(item.category);
    setMatTargetClass(item.targetClassId);
    setMatTeaser(item.teaser || '');
    setMatCoverVariant(item.coverVariant ?? 0);
    setMatMarkdown(item.markdownContent || '');
    setMatDriveUrl(item.driveEmbedUrl || '');
    setMaterialModalOpen(true);
  };

  const handleSaveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matTitle.trim()) return;
    setSavingMat(true);
    try {
      await saveProMaterial(
        {
          id: editingId,
          title: matTitle,
          category: matCategory,
          targetClassId: matTargetClass,
          teaser: matTeaser,
          coverVariant: matCoverVariant,
          markdownContent: matMarkdown,
          driveEmbedUrl: matDriveUrl,
        },
        !editingId
      );
      setMaterialModalOpen(false);
      showToast(editingId ? 'Materi Pro diperbarui.' : 'Materi Pro baru diterbitkan!', 'success');
    } catch {
      showToast('Gagal menyimpan materi Pro.', 'error');
    } finally {
      setSavingMat(false);
    }
  };

  const handleDeleteMaterial = async (id: string) => {
    if (!window.confirm('Hapus materi Pro ini secara permanen?')) return;
    try {
      await deleteProMaterial(id);
      showToast('Materi Pro dihapus.', 'info');
    } catch {
      showToast('Gagal menghapus materi Pro.', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveAppSettings({
        adminWhatsApp: waNumber.trim(),
        adminName: adminName.trim() || 'Kak Azzam',
      });
      showToast('Pengaturan WhatsApp aktivasi Pro tersimpan!', 'success');
    } catch {
      showToast('Gagal menyimpan pengaturan.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="flex flex-col gap-xl">
      {/* Dedicated Modular Pro Header */}
      <section className="rounded-screen bg-reader-espresso p-xl text-on-reader-espresso">
        <div className="flex flex-wrap items-start justify-between gap-lg">
          <div className="flex flex-col gap-sm">
            <span className="inline-flex items-center gap-xs self-start rounded-full bg-accent-amber px-md py-xs font-caption text-caption font-bold text-primary">
              <MaterialIcon name="workspace_premium" filled className="text-label-sm" />
              Modul Terpisah • Koleksi pro_memberships
            </span>
            <h1 className="font-headline text-headline-lg text-on-reader-espresso">
              Pro Membership Manager
            </h1>
            <p className="max-w-xl font-body text-label-sm text-reader-text-secondary">
              Kontrol aktivasi paket Trial 7 Hari / 1 Bulan, pencabutan paksa Pro, pengelolaan
              perpustakaan Prompt (.md) &amp; Video Rekaman Google Drive secara modular.
            </p>
          </div>

          <div className="flex items-center gap-md rounded-card bg-light-surface/10 px-lg py-md">
            <MaterialIcon name="auto_awesome" filled className="text-headline-lg text-accent-amber" />
            <div>
              <p className="font-headline text-headline-lg text-on-reader-espresso tabular-nums">
                {activeProCount}
              </p>
              <p className="font-caption text-caption text-reader-text-secondary">
                Pro Aktif Sekarang
              </p>
            </div>
          </div>
        </div>

        {/* Modular Sub-Navigation Pills */}
        <div className="mt-lg flex flex-wrap gap-sm">
          {(
            [
              { id: 'members', label: 'Aktivasi & Lepas Pro Murid' },
              { id: 'materials', label: `Materi Pro & Video (${materials.length})` },
              { id: 'settings', label: 'Pengaturan WhatsApp Pro' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={clsx(
                'rounded-full px-lg py-sm font-label text-label-sm transition-colors',
                tab === item.id
                  ? 'bg-light-surface text-primary'
                  : 'bg-light-surface/15 text-on-reader-espresso hover:bg-light-surface/25'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {/* TAB 1: Manage Student Pro Status */}
      {tab === 'members' && (
        <section className="flex flex-col gap-md rounded-card border border-light-outline bg-light-surface p-lg">
          <div className="flex flex-wrap items-center justify-between gap-md">
            <div>
              <h2 className="font-title text-title-md text-primary">Kontrol Masa Aktif Pro Murid</h2>
              <p className="mt-xs font-caption text-caption text-light-on-surface-muted">
                Masa aktif berjalan otomatis sejak tombol ditekan dan otomatis kembali ke Free saat
                melewati proExpiresAt.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <MaterialIcon
                name="search"
                className="pointer-events-none absolute top-1/2 left-md -translate-y-1/2 text-title-md text-light-on-surface-muted"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari murid..."
                className="w-full rounded-full border border-light-outline bg-light-surface py-sm pr-md pl-10 font-body text-label-sm focus:border-reader-terracotta focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-light-outline text-light-on-surface-muted">
                  <th className="pb-md font-caption text-caption">Murid</th>
                  <th className="pb-md font-caption text-caption">Status Pro</th>
                  <th className="pb-md font-caption text-caption">Sisa Waktu / Kedaluwarsa</th>
                  <th className="pb-md text-right font-caption text-caption">Kontrol Pro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline">
                {approvedStudents.map((st) => {
                  const membership = proMap[st.uid];
                  const active = isProMembershipActive(membership);
                  const expired = isProMembershipExpired(membership);

                  return (
                    <tr key={st.uid} className="hover:bg-light-surface-muted/50">
                      <td className="py-md pr-md">
                        <div className="flex items-center gap-md">
                          <Avatar
                            name={st.fullName}
                            avatarColor={st.avatarColor}
                            size="sm"
                            isPro={active}
                          />
                          <div>
                            <p className="font-label text-label-md text-primary">{st.fullName}</p>
                            <p className="font-caption text-caption text-light-on-surface-muted">
                              {getClassName(st.classId)} • {st.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-md pr-md">
                        {active ? (
                          <span className="inline-flex items-center gap-xs rounded-full bg-accent-amber px-md py-xs font-caption text-caption font-bold text-primary">
                            <MaterialIcon name="workspace_premium" filled className="text-caption" />
                            {getProPlanLabel(membership?.planType)}
                          </span>
                        ) : expired ? (
                          <span className="inline-flex rounded-full bg-pastel-pink/35 px-md py-xs font-caption text-caption text-primary">
                            Auto-Expired (Free)
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-light-surface-muted px-md py-xs font-caption text-caption text-light-on-surface-muted">
                            Free
                          </span>
                        )}
                      </td>
                      <td className="py-md pr-md">
                        {active ? (
                          <div>
                            <p className="font-label text-label-sm text-primary">
                              {getProRemainingText(membership)}
                            </p>
                            <p className="font-caption text-caption text-light-on-surface-muted">
                              s.d. {formatDateTimeID(membership?.proExpiresAt)}
                            </p>
                          </div>
                        ) : (
                          <span className="font-caption text-caption text-light-on-surface-muted">
                            -
                          </span>
                        )}
                      </td>
                      <td className="py-md text-right">
                        <div className="inline-flex flex-wrap justify-end gap-xs">
                          <button
                            type="button"
                            disabled={busyUid === st.uid}
                            onClick={() => handleStartPro(st, 'trial_7d')}
                            className="rounded-full bg-accent-amber/35 px-md py-xs font-label text-label-sm text-primary hover:bg-accent-amber/55 disabled:opacity-50"
                          >
                            Trial 7 Hari
                          </button>
                          <button
                            type="button"
                            disabled={busyUid === st.uid}
                            onClick={() => handleStartPro(st, 'monthly_30d')}
                            className="rounded-full bg-primary px-md py-xs font-label text-label-sm text-on-primary hover:opacity-90 disabled:opacity-50"
                          >
                            Aktifkan 1 Bulan
                          </button>
                          {active && (
                            <button
                              type="button"
                              disabled={busyUid === st.uid}
                              onClick={() => handleRevokePro(st)}
                              className="inline-flex items-center gap-xs rounded-full bg-pastel-pink/40 px-md py-xs font-label text-label-sm text-primary hover:bg-pastel-pink/60 disabled:opacity-50"
                            >
                              <MaterialIcon name="block" className="text-label-sm" />
                              <span>Lepas Paksa</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2: Manage Pro Materials */}
      {tab === 'materials' && (
        <section className="flex flex-col gap-md">
          <div className="flex flex-wrap items-center justify-between gap-md">
            <div>
              <h2 className="font-title text-title-md text-primary">
                Perpustakaan Materi Pro (.md &amp; Video Drive)
              </h2>
              <p className="font-caption text-caption text-light-on-surface-muted">
                Konten penuh tersimpan aman di `pro_materials` (terkunci untuk akun Free).
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateMaterial}
              className="inline-flex items-center gap-xs rounded-full bg-primary px-lg py-sm font-label text-label-md text-on-primary hover:opacity-90"
            >
              <MaterialIcon name="add" className="text-title-md" />
              <span>Tambah Materi Pro</span>
            </button>
          </div>

          {materials.length === 0 ? (
            <EmptyState
              icon="auto_stories"
              title="Belum ada konten Pro"
              description="Tambahkan file Markdown (.md) private prompt atau link video rekaman Google Drive."
              className="bg-light-surface"
            />
          ) : (
            <div className="grid gap-md md:grid-cols-2">
              {materials.map((item) => {
                const isPrompt = item.category === 'markdown_prompt';
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-md rounded-card border border-light-outline bg-light-surface p-lg"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-sm">
                        <span
                          className={clsx(
                            'inline-flex items-center gap-xs rounded-full px-md py-xs font-caption text-caption font-bold',
                            isPrompt
                              ? 'bg-pastel-lilac/40 text-primary'
                              : 'bg-accent-sky/35 text-primary'
                          )}
                        >
                          <MaterialIcon
                            name={isPrompt ? 'auto_stories' : 'play_circle'}
                            className="text-label-sm"
                          />
                          {isPrompt ? 'Prompt / Markdown (.md)' : 'Video Google Drive'}
                        </span>
                        <span className="rounded-full bg-light-surface-muted px-sm py-xs font-caption text-caption text-light-on-surface-muted">
                          {getClassName(item.targetClassId)}
                        </span>
                      </div>
                      <h3 className="mt-md font-title text-title-md text-primary">{item.title}</h3>
                      <p className="mt-xs line-clamp-2 font-caption text-caption text-light-on-surface-muted">
                        {item.teaser || 'Materi eksklusif anggota Pro.'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-light-outline pt-md">
                      <button
                        type="button"
                        onClick={() =>
                          isPrompt ? setPreviewReader(item) : setPreviewVideo(item)
                        }
                        className="inline-flex items-center gap-xs rounded-full bg-reader-terracotta px-md py-xs font-label text-label-sm text-on-reader-terracotta hover:opacity-90"
                      >
                        <MaterialIcon name="visibility" className="text-label-md" />
                        <span>{isPrompt ? 'Preview Editorial Reader' : 'Preview Video'}</span>
                      </button>
                      <div className="flex items-center gap-xs">
                        <button
                          type="button"
                          onClick={() => openEditMaterial(item)}
                          className="rounded-full border border-light-outline bg-light-surface px-md py-xs font-label text-label-sm text-primary hover:bg-light-surface-muted"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMaterial(item.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-pastel-pink/35 text-primary"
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
        </section>
      )}

      {/* TAB 3: WhatsApp Configuration */}
      {tab === 'settings' && (
        <section className="max-w-lg rounded-card border border-light-outline bg-light-surface p-xl">
          <h2 className="flex items-center gap-xs font-title text-title-md text-primary">
            <MaterialIcon name="chat" className="text-title-md text-reader-terracotta" />
            Konfigurasi WhatsApp Aktivasi Pro
          </h2>
          <p className="mt-xs font-caption text-caption text-light-on-surface-muted">
            Nomor ini digunakan otomatis saat murid Free menekan tombol &quot;Hubungi Admin via
            WhatsApp&quot;.
          </p>

          <form onSubmit={handleSaveSettings} className="mt-lg flex flex-col gap-md">
            <div className="flex flex-col gap-xs">
              <label className="font-label text-label-sm text-primary">Nama Mentor / Admin</label>
              <input
                type="text"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="Kak Azzam"
                className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md focus:border-reader-terracotta focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-xs">
              <label className="font-label text-label-sm text-primary">
                Nomor WhatsApp Admin (format 628xxx)
              </label>
              <input
                type="tel"
                value={waNumber}
                onChange={(e) => setWaNumber(e.target.value)}
                placeholder="6281234567890"
                required
                className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md focus:border-reader-terracotta focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center justify-center gap-xs self-start rounded-full bg-primary px-xl py-sm font-label text-label-md text-on-primary hover:opacity-90 disabled:opacity-60"
            >
              <MaterialIcon name="save" className="text-title-md" />
              <span>{savingSettings ? 'Menyimpan...' : 'Simpan Nomor WhatsApp'}</span>
            </button>
          </form>
        </section>
      )}

      {/* Modal: Create / Edit Pro Material */}
      {materialModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary/45 p-lg"
          onClick={() => setMaterialModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-sheet bg-light-surface p-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-primary">
                {editingId ? 'Edit Materi Pro' : 'Tambah Materi Pro Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setMaterialModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-light-surface-muted text-primary"
              >
                <MaterialIcon name="close" className="text-title-md" />
              </button>
            </div>

            <form onSubmit={handleSaveMaterial} className="mt-lg flex flex-col gap-md">
              <div className="grid gap-md sm:grid-cols-2">
                <div className="flex flex-col gap-xs">
                  <label className="font-label text-label-sm text-primary">Kategori Konten</label>
                  <select
                    value={matCategory}
                    onChange={(e) => setMatCategory(e.target.value as ProMaterialCategory)}
                    className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-label-sm focus:border-reader-terracotta focus:outline-none"
                  >
                    <option value="markdown_prompt">File .md &amp; Private Prompt (Reader)</option>
                    <option value="drive_video">Rekaman Video Google Drive</option>
                  </select>
                </div>
                <div className="flex flex-col gap-xs">
                  <label className="font-label text-label-sm text-primary">Target Kelas</label>
                  <select
                    value={matTargetClass}
                    onChange={(e) => setMatTargetClass(e.target.value as TargetClassId)}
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
              </div>

              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">Judul Materi</label>
                <input
                  type="text"
                  value={matTitle}
                  onChange={(e) => setMatTitle(e.target.value)}
                  placeholder="Contoh: Playbook Prompt Riset Pasar UMKM"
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
                  value={matTeaser}
                  onChange={(e) => setMatTeaser(e.target.value)}
                  placeholder="Ringkasan 1 kalimat yang aman tampil pada kartu katalog"
                  className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md focus:border-reader-terracotta focus:outline-none"
                />
              </div>

              {matCategory === 'markdown_prompt' ? (
                <div className="flex flex-col gap-xs">
                  <label className="font-label text-label-sm text-primary">
                    Konten Markdown (.md) &amp; Private Prompt
                  </label>
                  <textarea
                    rows={10}
                    value={matMarkdown}
                    onChange={(e) => setMatMarkdown(e.target.value)}
                    placeholder="# Judul Bab&#10;&#10;Tulis paragraf editorial dan prompt dalam format Markdown..."
                    required
                    className="w-full rounded-control border border-light-outline bg-light-surface p-md font-mono text-label-sm leading-relaxed focus:border-reader-terracotta focus:outline-none"
                  />
                </div>
              ) : (
                <div className="flex flex-col gap-xs">
                  <label className="font-label text-label-sm text-primary">
                    Link Video Google Drive (Share / Preview URL)
                  </label>
                  <input
                    type="url"
                    value={matDriveUrl}
                    onChange={(e) => setMatDriveUrl(e.target.value)}
                    placeholder="https://drive.google.com/file/d/.../view"
                    required
                    className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md focus:border-reader-terracotta focus:outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={savingMat}
                className="w-full rounded-full bg-primary py-md font-label text-label-md text-on-primary transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {savingMat ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Terbitkan Materi Pro'}
              </button>
            </form>
          </div>
        </div>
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
