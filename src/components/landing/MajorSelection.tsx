import { useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { MaterialIcon } from '../common/MaterialIcon';
import { MAJOR_LIST, MAJOR_MAP } from '../../constants/majors';
import type { MajorId } from '../../types';

/**
 * Landing Page selection: pengunjung membandingkan tiap jurusan
 * (Ringkasan Fokus, Cocok Untuk Siapa, Hasil / Karya) lalu menuju route detail.
 */
export function MajorSelection() {
  const [activeId, setActiveId] = useState<MajorId>(MAJOR_LIST[0].id);
  const active = MAJOR_MAP[activeId];

  return (
    <section id="jurusan" className="mx-auto flex max-w-6xl flex-col gap-xl px-screen-x py-xl">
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
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-control',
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

      {/* Panel penjelasan jurusan aktif */}
      <div
        id="panel-jurusan"
        role="tabpanel"
        aria-labelledby={`tab-jurusan-${active.id}`}
        className="flex flex-col gap-lg rounded-screen border border-light-outline bg-light-surface-muted/60 p-lg sm:p-xl"
      >
        <div className="flex flex-col gap-xs">
          <h3 className="font-headline text-headline-md text-primary">{active.name}</h3>
          <p className="max-w-3xl font-body text-body-md text-pretty text-light-on-surface-muted">
            {active.shortDesc}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-md lg:grid-cols-3">
          <article className="flex flex-col gap-sm rounded-card bg-light-surface p-md">
            <span className="flex items-center gap-xs font-label text-label-md text-primary">
              <MaterialIcon name="route" className="text-title-md text-reader-terracotta" />
              Ringkasan Fokus
            </span>
            <p className="font-body text-body-md text-pretty text-light-on-surface-muted">
              {active.focusSummary}
            </p>
          </article>

          <article className="flex flex-col gap-sm rounded-card bg-light-surface p-md">
            <span className="flex items-center gap-xs font-label text-label-md text-primary">
              <MaterialIcon name="diversity_3" className="text-title-md text-reader-terracotta" />
              Cocok Untuk Siapa
            </span>
            <ul className="flex flex-col gap-xs">
              {active.fitFor.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-xs font-body text-body-md text-light-on-surface-muted"
                >
                  <MaterialIcon name="check" className="mt-0.5 shrink-0 text-label-md text-primary" />
                  <span className="text-pretty">{item}</span>
                </li>
              ))}
            </ul>
          </article>

          <article className="flex flex-col gap-sm rounded-card bg-light-surface p-md">
            <span className="flex items-center gap-xs font-label text-label-md text-primary">
              <MaterialIcon name="workspace_premium" className="text-title-md text-reader-terracotta" />
              Hasil / Karya yang Didapat
            </span>
            <ul className="flex flex-col gap-xs">
              {active.outcomes.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-xs font-body text-body-md text-light-on-surface-muted"
                >
                  <MaterialIcon name="star" className="mt-0.5 shrink-0 text-label-md text-accent-amber" />
                  <span className="text-pretty">{item}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>

        <div className="flex flex-wrap items-center gap-md">
          <Link
            to={active.route}
            className="inline-flex items-center gap-xs rounded-full bg-primary px-xl py-md font-label text-label-md text-on-primary transition-opacity duration-state-change hover:opacity-90"
          >
            <span>Pelajari Lebih Lanjut</span>
            <MaterialIcon name="arrow_forward" className="text-title-md" />
          </Link>
          <span className="font-caption text-caption text-light-on-surface-muted">
            Lihat materi inti, alur praktik, contoh karya, dan opsi sesi {active.name}.
          </span>
        </div>
      </div>
    </section>
  );
}
