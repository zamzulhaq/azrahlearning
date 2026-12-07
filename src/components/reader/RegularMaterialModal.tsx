import { getClassName } from '../../constants/classes';
import type { RegularMaterial } from '../../types';
import { formatDateID } from '../../utils/format';
import { MaterialIcon } from '../common/MaterialIcon';

interface RegularMaterialModalProps {
  material: RegularMaterial;
  onClose: () => void;
}

/**
 * Clean Playful Pastel reading modal for Regular (Free & Pro) class materials.
 */
export function RegularMaterialModal({ material, onClose }: RegularMaterialModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-primary/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-lg"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-sheet bg-light-surface text-light-on-surface shadow-2xl sm:rounded-screen"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Header */}
        <div className="flex items-start justify-between gap-md bg-reader-terracotta px-screen-x py-lg text-on-reader-terracotta">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-xs rounded-full bg-primary/45 px-md py-xs font-caption text-caption text-on-reader-terracotta">
              <MaterialIcon name="menu_book" className="text-label-sm" />
              Materi Reguler • {getClassName(material.targetClassId)}
            </span>
            <h2 className="mt-sm font-headline text-headline-md text-on-reader-terracotta">
              {material.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/35 text-on-reader-terracotta hover:bg-primary/55"
            aria-label="Tutup materi"
          >
            <MaterialIcon name="close" className="text-title-md" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-screen-x py-lg">
          <div className="flex flex-wrap items-center gap-sm">
            <span className="rounded-full bg-accent-sage/35 px-md py-xs font-caption text-caption font-bold text-primary">
              Gratis (Free &amp; Pro)
            </span>
            {material.createdAt && (
              <span className="font-caption text-caption text-light-on-surface-muted">
                • {formatDateID(material.createdAt)}
              </span>
            )}
          </div>

          {material.teaser && (
            <p className="mt-md font-label text-label-sm text-reader-terracotta">
              {material.teaser}
            </p>
          )}

          <div className="mt-md rounded-card border border-light-outline bg-light-surface-muted/70 p-lg">
            <div className="whitespace-pre-line font-body text-body-md leading-relaxed text-light-on-surface">
              {material.bodyContent}
            </div>
          </div>

          {material.referenceUrl && (
            <div className="mt-md">
              <a
                href={material.referenceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-xs rounded-full bg-light-surface-muted px-lg py-sm font-label text-label-sm text-primary transition-colors hover:bg-light-outline"
              >
                <span>Buka Tautan Referensi Materi</span>
                <MaterialIcon name="open_in_new" className="text-label-md" />
              </a>
            </div>
          )}
        </div>

        <div className="pb-safe border-t border-light-outline px-screen-x py-md text-right">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-primary px-xl py-sm font-label text-label-sm text-on-primary transition-opacity hover:opacity-90"
          >
            Selesai Membaca
          </button>
        </div>
      </div>
    </div>
  );
}
