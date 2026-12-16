import { useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { MaterialIcon } from '../common/MaterialIcon';
import { MAJOR_LIST, MAJOR_MAP } from '../../constants/majors';
import type { MajorId } from '../../types';

/**
 * Landing Page selection: ringkas & cepat dipindai di halaman utama,
 * lalu mengarahkan ke route jurusan (/kelasVideo, dst.) untuk penjelasan lengkap.
 */
export function MajorSelection() {
  const [activeId, setActiveId] = useState<MajorId>(MAJOR_LIST[0].id);
  const active = MAJOR_MAP[activeId];

  const highlights = [
    { icon: 'route', label: 'Fokus Belajar', text: active.briefFocus },
    { icon: 'diversity_3', label: 'Cocok Untuk', text: active.briefFit },
    { icon: 'workspace_premium', label: 'Hasil Karya', text: active.briefOutcome },
  ];

  return (
    <section id="jurusan" className="mx-auto flex max-w-6xl flex-col gap-lg px-screen-x py-xl">
      <div className="mx-auto flex max-w-2xl flex-col gap-xs text-center">
        <span className="font-caption text-caption text-reader-terracotta">Jurusan Belajar</span>
        <h2 className="font-headline text-headline-lg text-balance text-primary">
          Pilih Jalur &amp; Pelajari Alurnya
        </h2>
        <p className="font-body text-body-md text-pretty text-light-on-surface-muted">
          Setiap kelas menyesuaikan gaya pendampingan dan contoh kasus, sementara materi inti
          bergerak sesuai jurusan yang kamu pilih.
        </p>
      </div>

      {/* Pemilih jurusan */}
      <div
        role="tablist"
        aria-label="Pilih jurusan"
        className="grid grid-cols-1 gap-sm sm:grid-cols-3"
      >
        {MAJOR_LIST.map((major) => {
          const selected = major.id === activeId;
          return (
            <button
              key={major.id}
              type="button"
              role="tab"
              id={`tab-jurusan-${major.id}`}
              aria-selected={selected}
              aria-controls="panel-jurusan"
              onClick={() => setActiveId(major.id)}
              className={clsx(
                'flex items-center gap-md rounded-card border p-md text-left transition-colors duration-state-change',
                selected
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-light-outline bg-light-surface text-light-on-surface hover:bg-light-surface-muted'
              )}
            >
              <span
                className={clsx(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-control',
                  selected ? 'bg-accent-amber text-primary' : `${major.tint} text-primary`
                )}
              >
                <MaterialIcon name={major.icon} className="text-title-md" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="font-label text-label-md">{major.name}</span>
                <span
                  className={clsx(
                    'truncate font-caption text-caption',
                    selected ? 'text-on-primary/80' : 'text-light-on-surface-muted'
                  )}
                >
                  {major.tagline}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Panel ringkas */}
      <div
        id="panel-jurusan"
        role="tabpanel"
        aria-labelledby={`tab-jurusan-${active.id}`}
        className="flex flex-col gap-md rounded-screen border border-light-outline bg-light-surface-muted/60 p-lg"
      >
        <div className="flex flex-col justify-between gap-md md:flex-row md:items-center">
          <div className="flex flex-col gap-xs">
            <h3 className="font-headline text-headline-md text-primary">{active.name}</h3>
            <p className="max-w-2xl font-body text-body-md text-pretty text-light-on-surface-muted">
              {active.shortDesc}
            </p>
          </div>
          <Link
            to={active.route}
            className="inline-flex shrink-0 items-center justify-center gap-xs rounded-full bg-primary px-xl py-md font-label text-label-md text-on-primary transition-opacity duration-state-change hover:opacity-90"
          >
            <span>Pelajari Lebih Lanjut</span>
            <MaterialIcon name="arrow_forward" className="text-title-md" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-sm md:grid-cols-3">
          {highlights.map((item) => (
            <div
              key={item.label}
              className="flex items-start gap-sm rounded-card bg-light-surface p-md"
            >
              <MaterialIcon
                name={item.icon}
                className="mt-0.5 shrink-0 text-title-md text-reader-terracotta"
              />
              <div className="flex flex-col gap-0.5">
                <span className="font-label text-label-sm text-primary">{item.label}</span>
                <span className="font-caption text-caption text-pretty text-light-on-surface-muted">
                  {item.text}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
