import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { EmptyState } from '../../components/common/EmptyState';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { UpgradeProModal } from '../../components/common/UpgradeProModal';
import { DriveVideoModal } from '../../components/reader/DriveVideoModal';
import { EditorialReaderView } from '../../components/reader/EditorialReaderView';
import { RegularMaterialModal } from '../../components/reader/RegularMaterialModal';
import { SessionDetailModal } from '../../components/session/SessionDetailModal';
import { useAuth } from '../../contexts/AuthContext';
import { subscribeRegularMaterialsForStudent } from '../../services/materialService';
import {
  getProPlanLabel,
  getProRemainingText,
  subscribeProCatalogForStudent,
  subscribeProMaterialsForStudent,
} from '../../services/proService';
import { subscribeStudentRsvps } from '../../services/rsvpService';
import {
  subscribeProSessionPreviews,
  subscribeStudentProSessions,
} from '../../services/sessionService';
import type {
  ClassSession,
  ProCatalogItem,
  ProMaterial,
  ProSessionPreview,
  RegularMaterial,
  SessionRsvp,
} from '../../types';
import { formatDateID, formatDateTimeID } from '../../utils/format';

type MaterialFilter = 'all' | 'regular' | 'markdown_prompt' | 'drive_video' | 'pro_sessions';

export function StudentProPage() {
  const { profile, proMembership, isProActive } = useAuth();
  const [filter, setFilter] = useState<MaterialFilter>('all');

  const [regularMaterials, setRegularMaterials] = useState<RegularMaterial[]>([]);
  const [proMaterials, setProMaterials] = useState<ProMaterial[]>([]);
  const [proCatalog, setProCatalog] = useState<ProCatalogItem[]>([]);
  const [proSessions, setProSessions] = useState<ClassSession[]>([]);
  const [lockedSessions, setLockedSessions] = useState<ProSessionPreview[]>([]);
  const [rsvpMap, setRsvpMap] = useState<Record<string, SessionRsvp>>({});

  const [selectedProSession, setSelectedProSession] = useState<ClassSession | null>(null);
  const [activeRegularMaterial, setActiveRegularMaterial] = useState<RegularMaterial | null>(null);
  const [activeReaderMaterial, setActiveReaderMaterial] = useState<ProMaterial | null>(null);
  const [activeVideoMaterial, setActiveVideoMaterial] = useState<ProMaterial | null>(null);
  const [upgradeModal, setUpgradeModal] = useState<{ open: boolean; title?: string }>({
    open: false,
  });

  useEffect(() => {
    if (!profile) return;
    const unsubRegular = subscribeRegularMaterialsForStudent(profile.classId, setRegularMaterials);
    const unsubRsvp = subscribeStudentRsvps(profile.uid, setRsvpMap);

    if (isProActive) {
      const u1 = subscribeProMaterialsForStudent(profile.classId, setProMaterials);
      const u2 = subscribeStudentProSessions(profile.classId, setProSessions);
      setProCatalog([]);
      setLockedSessions([]);
      return () => {
        unsubRegular();
        unsubRsvp();
        u1();
        u2();
      };
    }

    setProMaterials([]);
    setProSessions([]);
    const u1 = subscribeProCatalogForStudent(profile.classId, setProCatalog);
    const u2 = subscribeProSessionPreviews(profile.classId, setLockedSessions);
    return () => {
      unsubRegular();
      unsubRsvp();
      u1();
      u2();
    };
  }, [profile, isProActive]);

  const displayedProItems = useMemo(() => {
    const source: Array<ProMaterial | ProCatalogItem> = isProActive ? proMaterials : proCatalog;
    if (filter === 'markdown_prompt') return source.filter((i) => i.category === 'markdown_prompt');
    if (filter === 'drive_video') return source.filter((i) => i.category === 'drive_video');
    if (filter === 'regular' || filter === 'pro_sessions') return [];
    return source;
  }, [isProActive, proMaterials, proCatalog, filter]);

  const showRegularSection = filter === 'all' || filter === 'regular';
  const showProMaterialsSection =
    filter === 'all' || filter === 'markdown_prompt' || filter === 'drive_video';
  const showSessionsSection = filter === 'all' || filter === 'pro_sessions';

  const handleOpenProMaterial = (item: ProMaterial | ProCatalogItem) => {
    if (!isProActive) {
      setUpgradeModal({ open: true, title: item.title });
      return;
    }
    const full = item as ProMaterial;
    if (full.category === 'markdown_prompt') {
      setActiveReaderMaterial(full);
    } else {
      setActiveVideoMaterial(full);
    }
  };

  return (
    <div className="flex flex-col gap-section-y">
      {/* Section 1: Compact Banner Status Akses */}
      <section className="flex items-center justify-between gap-md rounded-card bg-reader-espresso p-md text-on-reader-espresso">
        <div className="flex min-w-0 flex-col gap-xs">
          <h1 className="font-title text-title-md text-on-reader-espresso">
            {isProActive ? 'Perpustakaan Materi Pro' : 'Ruang Materi & Pro'}
          </h1>
          <p className="font-caption text-caption text-pretty text-reader-text-secondary">
            {isProActive
              ? `${getProPlanLabel(proMembership?.planType)} • ${getProRemainingText(proMembership)}`
              : 'Akun Free • Buka Reader .md, video Drive & kelas Pro.'}
          </p>
        </div>

        {isProActive ? (
          <span className="shrink-0 rounded-full bg-accent-amber px-md py-sm font-label text-label-sm text-primary">
            PRO AKTIF
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setUpgradeModal({ open: true })}
            className="shrink-0 rounded-full bg-accent-amber px-md py-sm font-label text-label-sm text-primary transition-opacity duration-state-change hover:opacity-90"
          >
            Upgrade Pro
          </button>
        )}
      </section>

      {/* Section 2: Filter Chip Kategori Materi */}
      <section
        aria-label="Filter kategori materi"
        className="no-scrollbar flex items-center gap-xs overflow-x-auto"
      >
        {(
          [
            { id: 'all', label: 'Semua' },
            { id: 'regular', label: 'Materi' },
            { id: 'markdown_prompt', label: 'Prompt .md' },
            { id: 'drive_video', label: 'Video' },
            { id: 'pro_sessions', label: 'Kelas Pro' },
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
                'shrink-0 rounded-full px-md py-sm font-label text-label-sm transition-colors duration-state-change',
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

      {/* Section 3: Materi Bacaan Kelas (1-Column Horizontal Cards — Free & Pro) */}
      {showRegularSection && (
        <section className="flex flex-col gap-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface">Materi Bacaan Kelas</h2>
            <span className="rounded-full bg-accent-sage/35 px-sm py-xs font-caption text-caption text-primary">
              Gratis
            </span>
          </div>

          {regularMaterials.length === 0 ? (
            <EmptyState
              icon="article"
              title="Belum ada materi bacaan reguler"
              description="Ringkasan dan materi belajar umum dari Mentor akan tampil di sini."
            />
          ) : (
            regularMaterials.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveRegularMaterial(item)}
                className="flex w-full cursor-pointer items-center gap-md rounded-card border border-light-outline bg-light-surface p-md text-left transition-colors duration-state-change hover:border-primary"
              >
                <div
                  className={clsx(
                    'flex h-12 w-12 shrink-0 items-center justify-center rounded-control text-primary',
                    idx % 2 === 0 ? 'bg-accent-sage/25' : 'bg-accent-sky/25'
                  )}
                >
                  <MaterialIcon
                    name={idx % 2 === 0 ? 'menu_book' : 'article'}
                    className="text-headline-md"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-xs">
                  <h3 className="truncate font-label text-label-md text-light-on-surface">
                    {item.title}
                  </h3>
                  <span className="truncate font-caption text-caption text-light-on-surface-muted">
                    Materi Kelas {item.createdAt ? `• ${formatDateID(item.createdAt)}` : ''}
                  </span>
                </div>
                <MaterialIcon
                  name="chevron_right"
                  className="shrink-0 text-title-md text-light-on-surface-muted"
                />
              </button>
            ))
          )}
        </section>
      )}

      {/* Section 4: Materi & Rekaman Eksklusif Pro (1-Column Horizontal Cards) */}
      {showProMaterialsSection && (
        <section className="flex flex-col gap-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface">
              {filter === 'markdown_prompt'
                ? 'Prompt .md & Editorial Reader'
                : filter === 'drive_video'
                  ? 'Rekaman Video Google Drive'
                  : 'Materi & Rekaman Pro'}
            </h2>
            <span className="rounded-full bg-accent-amber px-sm py-xs font-caption text-caption font-bold text-primary">
              PRO
            </span>
          </div>

          {displayedProItems.length === 0 ? (
            <EmptyState
              icon="auto_stories"
              title="Belum ada konten eksklusif Pro"
              description="Prompt library (.md) dan rekaman video kelas dari Mentor akan tampil di sini."
            />
          ) : (
            displayedProItems.map((item) => {
              const isPrompt = item.category === 'markdown_prompt';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpenProMaterial(item)}
                  className={clsx(
                    'flex w-full cursor-pointer items-center gap-md rounded-card border border-light-outline p-md text-left transition-colors duration-state-change hover:border-primary',
                    isProActive ? 'bg-light-surface' : 'bg-light-surface-muted/60'
                  )}
                >
                  <div
                    className={clsx(
                      'flex h-12 w-12 shrink-0 items-center justify-center rounded-control',
                      isPrompt
                        ? 'bg-reader-terracotta text-on-reader-terracotta'
                        : 'bg-reader-dark-bark text-on-reader-dark-bark'
                    )}
                  >
                    <MaterialIcon
                      name={isPrompt ? 'auto_stories' : 'play_circle'}
                      className="text-headline-md"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-xs">
                    <h3 className="truncate font-label text-label-md text-light-on-surface">
                      {item.title}
                    </h3>
                    <span className="truncate font-caption text-caption text-light-on-surface-muted">
                      {isPrompt
                        ? isProActive
                          ? 'Reader .md • Buka Editorial Reader'
                          : 'Reader .md • Terkunci (Pro)'
                        : isProActive
                          ? 'Video Drive • Tonton Rekaman'
                          : 'Video Drive • Terkunci (Pro)'}
                    </span>
                  </div>
                  <MaterialIcon
                    name={isProActive ? 'chevron_right' : 'lock'}
                    className="shrink-0 text-title-md text-primary"
                  />
                </button>
              );
            })
          )}
        </section>
      )}

      {/* Section 5: Kelas Tambahan Khusus Pro */}
      {showSessionsSection && (
        <section className="flex flex-col gap-sm">
          <h2 className="font-title text-title-md text-light-on-surface">
            Kelas Tambahan Khusus Pro
          </h2>

          {isProActive ? (
            proSessions.length === 0 ? (
              <EmptyState
                icon="groups"
                title="Belum ada jadwal Kelas Pro"
                description="Jadwal mentoring tambahan khusus anggota Pro akan muncul di sini."
              />
            ) : (
              proSessions.map((session) => {
                const rsvp = rsvpMap[session.id];
                return (
                  <button
                    key={session.id}
                    type="button"
                    onClick={() => setSelectedProSession(session)}
                    className="flex w-full cursor-pointer items-center justify-between gap-md rounded-card border border-light-outline bg-light-surface p-md text-left transition-colors duration-state-change hover:border-primary"
                  >
                    <div className="flex min-w-0 items-center gap-md">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-control bg-accent-amber/30 text-primary">
                        <MaterialIcon name="groups" className="text-headline-md" />
                      </div>
                      <div className="flex min-w-0 flex-col gap-xs">
                        <div className="flex flex-wrap items-center gap-xs">
                          <span className="rounded-full bg-accent-amber px-sm py-0.5 font-caption text-caption font-bold text-primary">
                            PRO
                          </span>
                          <span
                            className={`rounded-full px-sm py-0.5 font-caption text-caption ${
                              rsvp?.status === 'attending'
                                ? 'bg-accent-sage/35 text-primary'
                                : rsvp?.status === 'excused'
                                  ? 'bg-accent-amber/30 text-primary'
                                  : 'bg-light-surface-muted text-light-on-surface-muted'
                            }`}
                          >
                            {rsvp?.status === 'attending'
                              ? '✓ Ikut Hadir'
                              : rsvp?.status === 'excused'
                                ? 'Izin'
                                : 'Belum RSVP'}
                          </span>
                        </div>
                        <h3 className="truncate font-label text-label-md text-light-on-surface">
                          {session.title}
                        </h3>
                        <span className="font-caption text-caption text-light-on-surface-muted">
                          {formatDateTimeID(session.sessionDate)}
                        </span>
                      </div>
                    </div>
                    <MaterialIcon
                      name="chevron_right"
                      className="shrink-0 text-title-md text-primary"
                    />
                  </button>
                );
              })
            )
          ) : lockedSessions.length === 0 ? (
            <EmptyState
              icon="lock"
              title="Jadwal Kelas Tambahan Pro"
              description="Upgrade ke Pro untuk membuka akses jadwal, spoiler, dan presensi sesi tambahan."
              action={
                <button
                  type="button"
                  onClick={() => setUpgradeModal({ open: true })}
                  className="rounded-full bg-primary px-lg py-sm font-label text-label-sm text-on-primary"
                >
                  Upgrade ke Pro
                </button>
              }
            />
          ) : (
            lockedSessions.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setUpgradeModal({ open: true, title: item.title })}
                className="flex w-full cursor-pointer items-center justify-between gap-md rounded-card border border-light-outline bg-light-surface-muted/60 p-md text-left transition-colors duration-state-change hover:border-primary"
              >
                <div className="flex min-w-0 items-center gap-md">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-control bg-accent-amber/30 text-primary">
                    <MaterialIcon name="groups" className="text-headline-md" />
                  </div>
                  <div className="flex min-w-0 flex-col gap-xs">
                    <h3 className="truncate font-label text-label-md text-light-on-surface">
                      {item.title}
                    </h3>
                    <span className="font-caption text-caption text-light-on-surface-muted">
                      {formatDateTimeID(item.sessionDate)}
                    </span>
                  </div>
                </div>
                <MaterialIcon name="lock" className="shrink-0 text-title-md text-primary" />
              </button>
            ))
          )}
        </section>
      )}

      {/* Modals */}
      {selectedProSession && (
        <SessionDetailModal
          session={selectedProSession}
          currentRsvp={rsvpMap[selectedProSession.id]}
          onClose={() => setSelectedProSession(null)}
        />
      )}
      {activeRegularMaterial && (
        <RegularMaterialModal
          material={activeRegularMaterial}
          onClose={() => setActiveRegularMaterial(null)}
        />
      )}
      {activeReaderMaterial && (
        <EditorialReaderView
          material={activeReaderMaterial}
          onClose={() => setActiveReaderMaterial(null)}
        />
      )}
      {activeVideoMaterial && (
        <DriveVideoModal
          material={activeVideoMaterial}
          onClose={() => setActiveVideoMaterial(null)}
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
