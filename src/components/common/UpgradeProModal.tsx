import { useState } from 'react';
import clsx from 'clsx';
import { useAuth } from '../../contexts/AuthContext';
import { buildProUpgradeWhatsAppUrl } from '../../utils/format';
import { MaterialIcon } from './MaterialIcon';

interface UpgradeProModalProps {
  open: boolean;
  onClose: () => void;
  contextTitle?: string;
}

const BENEFITS = [
  {
    icon: 'auto_stories',
    text: 'Akses penuh Editorial Reader & Prompt .md',
  },
  {
    icon: 'play_circle',
    text: 'Rekaman video kelas eksklusif Google Drive',
  },
  {
    icon: 'groups',
    text: 'Kelas tambahan Pro & bingkai avatar pelangi',
  },
];

export function UpgradeProModal({ open, onClose, contextTitle }: UpgradeProModalProps) {
  const { profile, appSettings } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<'trial_7d' | 'monthly_30d'>('monthly_30d');

  if (!open) return null;

  const planLabel = selectedPlan === 'trial_7d' ? 'Trial 7 Hari' : 'Paket 1 Bulan';
  const waUrl = buildProUpgradeWhatsAppUrl({
    adminPhone: appSettings.adminWhatsApp,
    studentName: profile?.fullName || 'Murid Azrah',
    classId: profile?.classId,
    planLabel,
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-primary/45 backdrop-blur-[2px] sm:items-center sm:p-lg"
      onClick={onClose}
    >
      <div
        className="pb-safe max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-sheet bg-light-surface px-screen-x pt-lg pb-xl text-light-on-surface shadow-2xl sm:rounded-screen"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle matching Stitch modal_akses_pro_notifikasi.html */}
        <div className="mx-auto mb-lg h-1 w-10 rounded-full bg-light-outline" />

        <div className="flex flex-col gap-md">
          {/* Header */}
          <div className="flex items-center justify-between gap-md">
            <div className="flex items-center gap-md">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent-amber/25 text-primary">
                <MaterialIcon name="workspace_premium" filled className="text-headline-md" />
              </div>
              <div className="flex flex-col gap-xs">
                <span className="font-caption text-caption text-light-on-surface-muted">
                  Fitur Khusus Anggota Pro
                </span>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Buka Semua Materi &amp; Kelas Pro
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-light-surface-muted text-light-on-surface hover:bg-light-outline"
            >
              <MaterialIcon name="close" className="text-title-md" />
            </button>
          </div>

          {contextTitle && (
            <p className="rounded-control bg-pastel-lilac/25 px-md py-sm font-caption text-caption text-primary">
              Konten <strong>&ldquo;{contextTitle}&rdquo;</strong> khusus anggota Pro aktif.
            </p>
          )}

          {/* Plan Selector (Trial 7 Hari vs Paket 1 Bulan) */}
          <div className="grid grid-cols-2 gap-sm">
            <button
              type="button"
              onClick={() => setSelectedPlan('trial_7d')}
              className={clsx(
                'flex flex-col items-start gap-xs rounded-card border p-md text-left transition-colors duration-state-change',
                selectedPlan === 'trial_7d'
                  ? 'border-primary bg-accent-amber/25'
                  : 'border-light-outline bg-light-surface-muted/60 hover:border-primary/40'
              )}
            >
              <span className="rounded-full bg-light-surface px-sm py-xs font-caption text-caption text-primary">
                Coba Dulu
              </span>
              <span className="font-label text-label-md text-primary">Trial 7 Hari</span>
              <span className="font-caption text-caption text-light-on-surface-muted">
                Akses penuh 1 minggu
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedPlan('monthly_30d')}
              className={clsx(
                'flex flex-col items-start gap-xs rounded-card border p-md text-left transition-colors duration-state-change',
                selectedPlan === 'monthly_30d'
                  ? 'border-primary bg-pastel-lilac/35'
                  : 'border-light-outline bg-light-surface-muted/60 hover:border-primary/40'
              )}
            >
              <span className="rounded-full bg-accent-sage px-sm py-xs font-caption text-caption text-primary">
                Terpopuler
              </span>
              <span className="font-label text-label-md text-primary">Paket 1 Bulan</span>
              <span className="font-caption text-caption text-light-on-surface-muted">
                Akses penuh 30 hari
              </span>
            </button>
          </div>

          {/* 3 Benefit Rows matching Stitch */}
          <ul className="flex flex-col gap-sm">
            {BENEFITS.map((item) => (
              <li
                key={item.text}
                className="flex items-center gap-sm rounded-control bg-light-surface-muted p-md"
              >
                <MaterialIcon name={item.icon} className="shrink-0 text-title-md text-primary" />
                <span className="font-label text-label-sm text-light-on-surface">{item.text}</span>
              </li>
            ))}
          </ul>

          {/* Actions */}
          <div className="flex flex-col gap-sm pt-xs">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-xs rounded-full bg-primary px-lg py-md font-label text-label-md text-on-primary transition-opacity duration-state-change hover:opacity-90"
            >
              <MaterialIcon name="chat" className="text-title-md" />
              <span>Hubungi Admin untuk Upgrade ({planLabel})</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="flex w-full items-center justify-center rounded-full border border-light-outline px-lg py-sm font-label text-label-sm text-light-on-surface hover:bg-light-surface-muted"
            >
              Nanti Saja
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
