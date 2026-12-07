import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import clsx from 'clsx';
import { READER_THEMES, getClassName } from '../../constants/classes';
import { useToast } from '../../contexts/ToastContext';
import type { ProMaterial, ReaderAlignment, ReaderPaperTheme } from '../../types';
import { formatDateID } from '../../utils/format';
import { MaterialIcon } from '../common/MaterialIcon';

interface EditorialReaderViewProps {
  material: ProMaterial;
  onClose: () => void;
}

interface ReaderPrefs {
  theme: ReaderPaperTheme;
  brightness: number;
  fontSize: number;
  alignment: ReaderAlignment;
}

const PREFS_KEY = 'azrah_editorial_reader_prefs_v2';

const DEFAULT_PREFS: ReaderPrefs = {
  theme: 'warm_earth',
  brightness: 100,
  fontSize: 18,
  alignment: 'left',
};

function loadPrefs(): ReaderPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<ReaderPrefs>;
    return {
      theme: parsed.theme && parsed.theme in READER_THEMES ? parsed.theme : 'warm_earth',
      brightness:
        typeof parsed.brightness === 'number'
          ? Math.min(100, Math.max(40, parsed.brightness))
          : 100,
      fontSize:
        typeof parsed.fontSize === 'number'
          ? Math.min(28, Math.max(16, parsed.fontSize))
          : 18,
      alignment:
        parsed.alignment && ['left', 'center', 'right', 'justify'].includes(parsed.alignment)
          ? parsed.alignment
          : 'left',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function EditorialReaderView({ material, onClose }: EditorialReaderViewProps) {
  const { showToast } = useToast();
  const [prefs, setPrefs] = useState<ReaderPrefs>(loadPrefs);
  const [viewMode, setViewMode] = useState<'reader' | 'prompt'>('reader');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [prefs]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (sheetOpen) setSheetOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [sheetOpen, onClose]);

  const activeTheme = READER_THEMES[prefs.theme];
  const isLight = activeTheme.isLight;
  const dimOverlayOpacity = ((100 - prefs.brightness) / 100) * 0.6;
  const markdownText = material.markdownContent || '';

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(markdownText);
      setCopied(true);
      showToast('Isi materi & prompt berhasil disalin!', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Gagal menyalin otomatis. Silakan blok teks pada mode Prompt.', 'error');
    }
  };

  const alignClass: Record<ReaderAlignment, string> = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
    justify: 'text-justify',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-hidden transition-colors duration-surface-enter"
      style={{
        backgroundColor: activeTheme.bgHex,
        color: isLight ? '#141418' : '#FDFBF9',
      }}
    >
      {/* Dimming overlay driven by Brightness Slider */}
      <div
        className="pointer-events-none fixed inset-0 z-10 bg-black transition-opacity duration-150"
        style={{ opacity: dimOverlayOpacity }}
      />

      {/* Section 1: Minimal Top Bar (Back, Editorial | Prompt (.md) Pill, Settings Gear) */}
      <header className="pt-safe relative z-20 mx-auto flex w-full max-w-2xl items-center justify-between gap-sm px-screen-x pt-lg pb-md">
        <button
          type="button"
          onClick={onClose}
          aria-label="Kembali ke Ruang Materi"
          className={clsx(
            'flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-state-change',
            isLight
              ? 'text-light-on-surface hover:bg-light-surface-muted'
              : 'text-on-reader-terracotta hover:bg-primary/25'
          )}
        >
          <MaterialIcon name="arrow_back" className="text-title-md" />
        </button>

        {/* Segmented Mode Switcher: Editorial | Prompt (.md) */}
        <div
          role="tablist"
          aria-label="Mode baca materi"
          className={clsx(
            'inline-flex items-center rounded-full p-xs',
            isLight ? 'bg-light-surface-muted' : 'bg-primary/25'
          )}
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'reader'}
            onClick={() => setViewMode('reader')}
            className={clsx(
              'rounded-full px-lg py-xs font-label text-label-sm transition-colors duration-state-change',
              viewMode === 'reader'
                ? 'text-on-primary'
                : isLight
                  ? 'text-light-on-surface-muted'
                  : 'text-on-reader-terracotta'
            )}
            style={
              viewMode === 'reader'
                ? { backgroundColor: activeTheme.pillActiveHex }
                : undefined
            }
          >
            Editorial
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'prompt'}
            onClick={() => setViewMode('prompt')}
            className={clsx(
              'rounded-full px-lg py-xs font-label text-label-sm transition-colors duration-state-change',
              viewMode === 'prompt'
                ? 'text-on-primary'
                : isLight
                  ? 'text-light-on-surface-muted'
                  : 'text-on-reader-terracotta'
            )}
            style={
              viewMode === 'prompt'
                ? { backgroundColor: activeTheme.pillActiveHex }
                : undefined
            }
          >
            Prompt (.md)
          </button>
        </div>

        <button
          type="button"
          aria-label="Pengaturan mode baca"
          onClick={() => setSheetOpen((prev) => !prev)}
          className={clsx(
            'flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-state-change',
            sheetOpen
              ? 'bg-light-surface text-primary shadow-sm'
              : isLight
                ? 'text-light-on-surface hover:bg-light-surface-muted'
                : 'text-on-reader-terracotta hover:bg-primary/25'
          )}
        >
          <MaterialIcon name="settings" className="text-title-md" />
        </button>
      </header>

      {/* Section 2 & 3: Distraction-Free Single-Column Reading Area */}
      <main className="relative z-20 flex-1 overflow-y-auto px-screen-x pt-md pb-xl">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-lg">
          <div
            className={clsx(
              'flex flex-col gap-xs border-b pb-md',
              isLight ? 'border-light-outline' : 'border-light-surface/20'
            )}
          >
            <span
              className={clsx(
                'font-caption text-caption',
                isLight ? 'text-light-on-surface-muted' : 'text-reader-text-secondary'
              )}
            >
              Pro Prompt Library • {getClassName(material.targetClassId)}
              {material.createdAt ? ` • ${formatDateID(material.createdAt)}` : ''}
            </span>
            <h1 className="text-left font-headline text-headline-lg text-balance">
              {material.title}
            </h1>
            {material.teaser && (
              <p
                className={clsx(
                  'mt-xs font-label text-label-sm',
                  isLight ? 'text-light-on-surface-muted' : 'text-reader-text-secondary'
                )}
              >
                {material.teaser}
              </p>
            )}
          </div>

          {viewMode === 'reader' ? (
            <article
              className={clsx(
                'editorial-reader-prose transition-all duration-150',
                isLight && 'editorial-reader-prose-light',
                alignClass[prefs.alignment]
              )}
              style={{
                fontSize: `${prefs.fontSize}px`,
                lineHeight: 1.7,
              }}
            >
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdownText}</ReactMarkdown>
            </article>
          ) : (
            <section className="flex flex-col gap-sm">
              <pre
                className={clsx(
                  'overflow-x-auto rounded-card p-lg font-mono leading-relaxed whitespace-pre-wrap break-words',
                  isLight
                    ? 'border border-light-outline bg-light-surface-muted text-light-on-surface'
                    : 'bg-primary/45 text-on-reader-terracotta'
                )}
                style={{
                  fontSize: `${Math.max(13, prefs.fontSize - 3)}px`,
                }}
              >
                {markdownText}
              </pre>
            </section>
          )}
        </div>
      </main>

      {/* Section 4: Minimal Reading Footer */}
      <footer
        className={clsx(
          'pb-safe relative z-20 mx-auto flex w-full max-w-2xl items-center justify-between gap-sm border-t px-screen-x py-md',
          isLight ? 'border-light-outline' : 'border-light-surface/15'
        )}
      >
        <span
          className={clsx(
            'font-caption text-caption',
            isLight ? 'text-light-on-surface-muted' : 'text-reader-text-secondary'
          )}
        >
          {activeTheme.label} • {prefs.fontSize}px
        </span>

        <button
          type="button"
          onClick={handleCopyPrompt}
          className={clsx(
            'inline-flex items-center gap-xs rounded-full px-md py-xs font-label text-label-sm transition-colors duration-state-change',
            isLight
              ? 'bg-primary text-on-primary hover:opacity-90'
              : 'bg-primary/45 text-on-reader-terracotta hover:bg-primary/65'
          )}
        >
          <MaterialIcon name={copied ? 'check' : 'content_copy'} className="text-label-sm" />
          <span>{copied ? 'Tersalin!' : 'Salin Prompt'}</span>
        </button>
      </footer>

      {/* Section 5: Collapsible Bottom Sheet Pengaturan Mode Baca */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/25 sm:p-lg"
          onClick={() => setSheetOpen(false)}
        >
          <section
            aria-label="Pengaturan mode baca"
            onClick={(e) => e.stopPropagation()}
            className="pb-safe flex w-full max-w-md flex-col gap-lg rounded-t-sheet bg-light-surface px-screen-x pt-lg pb-xl text-light-on-surface shadow-2xl sm:rounded-screen"
          >
            <div className="flex items-center justify-between">
              <span className="font-title text-title-md text-light-on-surface">Tampilan Baca</span>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Tutup pengaturan"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-light-surface-muted text-light-on-surface"
              >
                <MaterialIcon name="close" className="text-title-md" />
              </button>
            </div>

            {/* Brightness Slider */}
            <div className="flex items-center gap-md">
              <MaterialIcon name="light_mode" className="text-title-md text-light-on-surface-muted" />
              <input
                type="range"
                min={40}
                max={100}
                step={5}
                value={prefs.brightness}
                onChange={(e) =>
                  setPrefs((prev) => ({ ...prev, brightness: Number(e.target.value) }))
                }
                aria-label="Kecerahan layar"
                className="reader-brightness-slider"
              />
              <MaterialIcon name="light_mode" className="text-headline-md text-light-on-surface" />
            </div>

            {/* 4 Theme Swatches */}
            <div role="radiogroup" aria-label="Tema warna kertas" className="grid grid-cols-4 gap-sm">
              {(Object.keys(READER_THEMES) as ReaderPaperTheme[]).map((key) => {
                const themeObj = READER_THEMES[key];
                const isActive = prefs.theme === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    aria-label={themeObj.label}
                    onClick={() => setPrefs((prev) => ({ ...prev, theme: key }))}
                    className="flex flex-col items-center gap-xs"
                  >
                    <span
                      className={clsx(
                        'h-9 w-full rounded-control transition',
                        themeObj.isLight && 'border border-light-outline',
                        isActive && 'ring-2 ring-primary ring-offset-2'
                      )}
                      style={{ backgroundColor: themeObj.swatchHex }}
                    />
                    <span className="font-caption text-caption text-light-on-surface-muted">
                      {themeObj.label.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Font Size Stepper (- 18 +) */}
            <div className="flex items-center justify-center gap-lg">
              <button
                type="button"
                aria-label="Perkecil ukuran huruf"
                disabled={prefs.fontSize <= 16}
                onClick={() =>
                  setPrefs((prev) => ({ ...prev, fontSize: Math.max(16, prev.fontSize - 2) }))
                }
                className="flex h-10 w-10 items-center justify-center rounded-control bg-light-surface-muted text-light-on-surface hover:bg-light-outline disabled:opacity-40"
              >
                <MaterialIcon name="remove" className="text-title-md" />
              </button>
              <span className="w-8 text-center font-headline text-headline-md text-light-on-surface tabular-nums">
                {prefs.fontSize}
              </span>
              <button
                type="button"
                aria-label="Perbesar ukuran huruf"
                disabled={prefs.fontSize >= 28}
                onClick={() =>
                  setPrefs((prev) => ({ ...prev, fontSize: Math.min(28, prev.fontSize + 2) }))
                }
                className="flex h-10 w-10 items-center justify-center rounded-control bg-light-surface-muted text-light-on-surface hover:bg-light-outline disabled:opacity-40"
              >
                <MaterialIcon name="add" className="text-title-md" />
              </button>
            </div>

            {/* Text Alignment Bar (4 Icons) */}
            <div className="grid grid-cols-4 justify-items-center gap-sm">
              {(
                [
                  { id: 'left', icon: 'format_align_left', label: 'Rata kiri' },
                  { id: 'center', icon: 'format_align_center', label: 'Rata tengah' },
                  { id: 'right', icon: 'format_align_right', label: 'Rata kanan' },
                  { id: 'justify', icon: 'format_align_justify', label: 'Rata kanan kiri' },
                ] as const
              ).map((btn) => {
                const active = prefs.alignment === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    aria-label={btn.label}
                    onClick={() => setPrefs((prev) => ({ ...prev, alignment: btn.id }))}
                    className={clsx(
                      'flex h-9 w-9 items-center justify-center rounded-sm transition-colors',
                      active
                        ? 'bg-light-surface-muted text-light-on-surface'
                        : 'text-light-on-surface-muted hover:bg-light-surface-muted'
                    )}
                  >
                    <MaterialIcon name={btn.icon} className="text-title-md" />
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
