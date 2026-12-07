import { getClassName } from '../../constants/classes';
import type { ProMaterial } from '../../types';
import { toGoogleDriveEmbedUrl } from '../../utils/format';
import { MaterialIcon } from '../common/MaterialIcon';

interface DriveVideoModalProps {
  material: ProMaterial;
  onClose: () => void;
}

export function DriveVideoModal({ material, onClose }: DriveVideoModalProps) {
  const rawUrl = material.driveEmbedUrl || '';
  const embedUrl = toGoogleDriveEmbedUrl(rawUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-primary/75 p-lg backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl overflow-hidden rounded-sheet bg-reader-dark-bark text-on-reader-dark-bark shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-md px-screen-x py-lg">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-xs rounded-full bg-accent-amber px-md py-xs font-caption text-caption font-bold text-primary">
              <MaterialIcon name="play_circle" className="text-label-sm" />
              Rekaman Kelas Pro • {getClassName(material.targetClassId)}
            </span>
            <h3 className="mt-sm truncate font-headline text-headline-md text-on-reader-dark-bark">
              {material.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-light-surface/15 text-on-reader-dark-bark hover:bg-light-surface/25"
            aria-label="Tutup pemutar video"
          >
            <MaterialIcon name="close" className="text-title-md" />
          </button>
        </div>

        <div className="relative aspect-video w-full bg-black">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={material.title}
              className="h-full w-full border-0"
              allow="autoplay; fullscreen"
              allowFullScreen
            />
          ) : (
            <div className="flex h-full items-center justify-center font-body text-body-md text-reader-text-secondary">
              Tautan video Google Drive belum tersedia.
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-md px-screen-x py-lg">
          <p className="font-caption text-caption text-reader-text-secondary">
            {material.teaser || 'Tonton ulang sesi belajar kapan saja di Azrah Learning Space.'}
          </p>
          {rawUrl && (
            <a
              href={rawUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-xs rounded-full bg-light-surface px-lg py-sm font-label text-label-sm text-primary hover:opacity-90"
            >
              <span>Buka di Google Drive</span>
              <MaterialIcon name="open_in_new" className="text-label-md" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
