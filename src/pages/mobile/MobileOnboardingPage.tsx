import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { CopyrightFooter } from '../../components/common/CopyrightFooter';
import { MaterialIcon } from '../../components/common/MaterialIcon';

export const ONBOARDING_STORAGE_KEY = 'azrah_apk_onboarding_done';

export function hasCompletedMobileOnboarding(): boolean {
  try {
    const val = localStorage.getItem(ONBOARDING_STORAGE_KEY);
    return val === '1' || val === 'true';
  } catch {
    return false;
  }
}

export function markMobileOnboardingDone(): void {
  try {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
  } catch {
    // Ignore storage quota issues
  }
}

const SLIDES = [
  {
    id: 0,
    badge: '3 Kelas Utama',
    badgeIcon: 'auto_stories',
    badgeClass: 'bg-accent-amber/30 text-primary',
    frameBg: 'bg-accent-amber/15',
    image: '/stitch-assets/onboarding_apk_3_slide_azrah_learning_space_img_1.png',
    alt: 'Suasana belajar kolaboratif Azrah Learning Space',
    title: 'Selamat Datang',
    description:
      'Pengenalan Azrah Learning Space untuk 3 kelas utama: Kelas Pengusaha, Kelas Anak (SD), serta Kelas SMP & SMA dalam satu ruang belajar hangat.',
  },
  {
    id: 1,
    badge: 'Alur Terstruktur',
    badgeIcon: 'emoji_events',
    badgeClass: 'bg-accent-sage/25 text-primary',
    frameBg: 'bg-accent-sage/15',
    image: '/stitch-assets/detail_pertemuan_img_1.png',
    alt: 'Jadwal pertemuan, absensi, dan podium tugas harian',
    title: 'Alur Belajar Jelas',
    description:
      'Pantau jadwal pertemuan beserta spoiler materi, lakukan RSVP & absensi pribadi, kumpulkan tugas harian, dan raih posisi Podium #1.',
  },
  {
    id: 2,
    badge: 'Eksklusif Pro',
    badgeIcon: 'workspace_premium',
    badgeClass: 'bg-reader-terracotta text-on-reader-terracotta',
    frameBg: 'bg-accent-sky/15',
    image: '/stitch-assets/beranda_murid_img_1.png',
    alt: 'Materi kelas gratis, Editorial Reader, dan akses Pro',
    title: 'Eksklusif Pro',
    description:
      'Nikmati materi kelas reguler gratis, Editorial Reader .md yang nyaman, rekaman Google Drive eksklusif, serta avatar pelangi Pro.',
  },
];

interface MobileOnboardingPageProps {
  onComplete?: () => void;
}

/**
 * 3-Slide Welcome Onboarding screen shown ONLY on Native Android APK
 * on first launch before the user logs in.
 */
export function MobileOnboardingPage({ onComplete }: MobileOnboardingPageProps) {
  const navigate = useNavigate();
  const [currentSlide, setCurrentSlide] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const isLastSlide = currentSlide === SLIDES.length - 1;
  const slide = SLIDES[currentSlide];

  const finishOnboarding = (targetPath: string) => {
    markMobileOnboardingDone();
    onComplete?.();
    navigate(targetPath, { replace: true });
  };

  const handleNext = () => {
    if (isLastSlide) {
      finishOnboarding('/auth?mode=login');
    } else {
      setCurrentSlide((prev) => Math.min(SLIDES.length - 1, prev + 1));
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = touchStartX.current - endX;
    touchStartX.current = null;

    if (delta > 40 && currentSlide < SLIDES.length - 1) {
      setCurrentSlide((prev) => prev + 1);
    } else if (delta < -40 && currentSlide > 0) {
      setCurrentSlide((prev) => prev - 1);
    }
  };

  return (
    <div
      className="mx-auto flex min-h-screen max-w-md flex-col justify-between gap-lg bg-light-surface px-screen-x py-lg text-light-on-surface"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Section 1: Top Bar */}
      <header className="pt-safe flex items-center justify-between gap-md">
        <div className="flex items-center gap-sm">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-reader-terracotta font-display text-label-md text-on-reader-terracotta">
            A
          </span>
          <div className="flex flex-col">
            <span className="font-title text-title-md text-primary">Azrah</span>
            <span className="font-caption text-caption text-light-on-surface-muted">
              Learning Space
            </span>
          </div>
        </div>

        {!isLastSlide ? (
          <button
            type="button"
            onClick={() => finishOnboarding('/auth?mode=login')}
            className="rounded-full bg-light-surface-muted px-md py-xs font-label text-label-sm text-light-on-surface transition-colors duration-state-change hover:bg-light-outline/40"
          >
            Lewati
          </button>
        ) : (
          <span className="rounded-full bg-accent-amber/25 px-md py-xs font-label text-label-sm text-primary tabular-nums">
            3 / 3
          </span>
        )}
      </header>

      {/* Section 2: Area Slide Utama (3 Slide + Swipeable) */}
      <main className="flex flex-1 flex-col justify-center gap-lg">
        <section aria-label={`Slide ${currentSlide + 1} ${slide.title}`} className="flex flex-col gap-lg">
          <div
            className={clsx(
              'relative overflow-hidden rounded-sheet border border-light-outline',
              slide.frameBg
            )}
          >
            <img src={slide.image} alt={slide.alt} className="h-64 w-full object-cover" />
            <div className="flex items-center justify-between gap-sm border-t border-light-outline bg-light-surface p-md">
              <span
                className={clsx(
                  'inline-flex items-center gap-xs rounded-full px-md py-xs font-caption text-caption',
                  slide.badgeClass
                )}
              >
                <MaterialIcon name={slide.badgeIcon} className="text-label-sm" />
                {slide.badge}
              </span>
              <span className="font-caption text-caption text-light-on-surface-muted tabular-nums">
                {currentSlide + 1} / {SLIDES.length}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-center gap-sm text-center">
            <h1 className="font-display text-display-lg-mobile text-balance text-primary">
              {slide.title}
            </h1>
            <p className="font-body text-body-md text-pretty text-light-on-surface-muted">
              {slide.description}
            </p>
          </div>
        </section>

        {/* Progress Dots (Interactive) */}
        <div
          className="flex items-center justify-center gap-sm"
          role="tablist"
          aria-label="Navigasi slide onboarding"
        >
          {SLIDES.map((s, idx) => {
            const active = idx === currentSlide;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-label={`Slide ${idx + 1}`}
                aria-selected={active}
                onClick={() => setCurrentSlide(idx)}
                className={clsx(
                  'h-2 rounded-full transition-all duration-state-change',
                  active ? 'w-7 bg-reader-terracotta' : 'w-2 bg-light-outline'
                )}
              />
            );
          })}
        </div>
      </main>

      {/* Section 3: Kontrol Aksi Bawah & Footer */}
      <footer className="pb-safe flex flex-col gap-md">
        {isLastSlide ? (
          <div className="flex flex-col gap-sm">
            <button
              type="button"
              onClick={() => finishOnboarding('/auth?mode=login')}
              className="inline-flex w-full items-center justify-center gap-xs rounded-full bg-primary px-xl py-md font-label text-label-md text-on-primary transition-opacity duration-state-change hover:opacity-90 active:scale-[0.99]"
            >
              <span>Mulai Masuk</span>
              <MaterialIcon name="arrow_forward" className="text-title-md" />
            </button>
            <button
              type="button"
              onClick={() => finishOnboarding('/auth?mode=register')}
              className="inline-flex w-full items-center justify-center rounded-full border border-light-outline bg-light-surface px-xl py-md font-label text-label-md text-primary transition-colors duration-state-change hover:bg-light-surface-muted"
            >
              <span>Daftar Murid Baru</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-sm">
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex w-full items-center justify-center gap-xs rounded-full bg-primary px-xl py-md font-label text-label-md text-on-primary transition-opacity duration-state-change hover:opacity-90 active:scale-[0.99]"
            >
              <span>Lanjut</span>
              <MaterialIcon name="arrow_forward" className="text-title-md" />
            </button>
          </div>
        )}

        <CopyrightFooter className="py-xs" />
      </footer>
    </div>
  );
}
