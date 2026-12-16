import { Link } from 'react-router-dom';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import {
  MAJOR_LIST,
  MAJOR_MAP,
  MAJOR_SESSION_OPTIONS,
  getRegisterLink,
} from '../../constants/majors';
import type { MajorId } from '../../types';

interface MajorDetailPageProps {
  majorId: MajorId;
}

export function MajorDetailPage({ majorId }: MajorDetailPageProps) {
  const major = MAJOR_MAP[majorId];
  const registerUrl = getRegisterLink(major.id);
  const otherMajors = MAJOR_LIST.filter((m) => m.id !== major.id);

  return (
    <div className="flex min-h-screen flex-col bg-light-surface text-light-on-surface font-body antialiased">
      {/* Floating Navbar */}
      <div className="pointer-events-none fixed top-4 right-0 left-0 z-30 px-screen-x">
        <header className="pointer-events-auto mx-auto flex max-w-5xl items-center justify-between gap-lg rounded-full border border-light-outline bg-light-surface px-lg py-sm shadow-md">
          <Link to="/" className="flex shrink-0 items-center gap-sm">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-reader-terracotta font-display text-label-md text-on-reader-terracotta">
              A
            </span>
            <span className="font-label text-label-md text-primary">Azrah Learning Space</span>
          </Link>

          <nav aria-label="Navigasi jurusan" className="hidden items-center gap-lg md:flex">
            <a
              href="#materi"
              className="font-label text-label-sm text-light-on-surface-muted transition-colors duration-state-change hover:text-primary"
            >
              Materi Inti
            </a>
            <a
              href="#alur"
              className="font-label text-label-sm text-light-on-surface-muted transition-colors duration-state-change hover:text-primary"
            >
              Alur Praktik
            </a>
            <a
              href="#karya"
              className="font-label text-label-sm text-light-on-surface-muted transition-colors duration-state-change hover:text-primary"
            >
              Contoh Karya
            </a>
            <a
              href="#sesi"
              className="font-label text-label-sm text-light-on-surface-muted transition-colors duration-state-change hover:text-primary"
            >
              Opsi Sesi
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-sm">
            <Link
              to="/"
              className="rounded-full px-md py-xs font-label text-label-sm text-light-on-surface transition-colors duration-state-change hover:bg-light-surface-muted"
            >
              Beranda
            </Link>
            <Link
              to={registerUrl}
              className="inline-flex items-center gap-xs rounded-full bg-primary px-lg py-xs font-label text-label-sm text-on-primary transition-opacity duration-state-change hover:opacity-90"
            >
              Daftar
            </Link>
          </div>
        </header>
      </div>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-light-surface-muted/70 pt-28 pb-xl">
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-md px-screen-x py-lg text-center">
            <Link
              to="/#jurusan"
              className="inline-flex items-center gap-xs rounded-full border border-light-outline bg-light-surface px-md py-xs font-label text-label-sm text-light-on-surface-muted transition-colors hover:text-primary"
            >
              <MaterialIcon name="arrow_back" className="text-label-md" />
              <span>Semua Jurusan</span>
            </Link>

            <span
              className={`inline-flex items-center gap-xs rounded-full px-md py-xs font-caption text-caption text-primary ${major.tint}`}
            >
              <MaterialIcon name={major.icon} className="text-label-md" />
              <span>Jurusan • {major.name}</span>
            </span>

            <h1 className="font-display text-display-lg-mobile text-balance text-primary sm:text-display-lg">
              {major.name}: <span className="text-reader-terracotta">{major.tagline}</span>
            </h1>

            <p className="max-w-2xl font-body text-body-md text-pretty text-light-on-surface-muted sm:text-body-lg">
              {major.shortDesc}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-md pt-xs">
              <Link
                to={registerUrl}
                className="inline-flex items-center gap-xs rounded-full bg-primary px-xl py-md font-label text-label-md text-on-primary transition-opacity duration-state-change hover:opacity-90"
              >
                <span>Daftar {major.name}</span>
                <MaterialIcon name="arrow_forward" className="text-title-md" />
              </Link>
              <a
                href="#materi"
                className="rounded-full border border-primary px-xl py-md font-label text-label-md text-primary transition-colors duration-state-change hover:bg-light-surface"
              >
                Lihat Materi Inti
              </a>
            </div>
          </div>
        </section>

        {/* Ringkasan Fokus & Cocok Untuk Siapa */}
        <section className="mx-auto grid max-w-6xl grid-cols-1 gap-lg px-screen-x py-xl lg:grid-cols-12">
          <div className="flex flex-col gap-md rounded-screen border border-light-outline bg-light-surface-muted/60 p-lg lg:col-span-6">
            <span className="font-caption text-caption text-reader-terracotta">Ringkasan Fokus</span>
            <h2 className="font-headline text-headline-md text-primary">
              Apa yang Dipelajari di {major.name}
            </h2>
            <p className="font-body text-body-md text-pretty text-light-on-surface-muted">
              {major.focusSummary}
            </p>
            <div className="flex flex-wrap gap-xs pt-xs">
              {major.tools.map((tool) => (
                <span
                  key={tool}
                  className="rounded-full border border-light-outline bg-light-surface px-md py-xs font-caption text-caption text-primary"
                >
                  {tool}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-md rounded-screen border border-light-outline bg-light-surface p-lg lg:col-span-6">
            <span className="font-caption text-caption text-reader-terracotta">Cocok Untuk Siapa</span>
            <h2 className="font-headline text-headline-md text-primary">
              Terbuka untuk Semua Jenjang
            </h2>
            <ul className="flex flex-col gap-sm">
              {major.fitFor.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-sm font-body text-body-md text-light-on-surface-muted"
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-sage/30 text-primary">
                    <MaterialIcon name="check" className="text-label-sm" />
                  </span>
                  <span className="text-pretty">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Materi Inti */}
        <section id="materi" className="bg-light-surface-muted/70 py-xl">
          <div className="mx-auto flex max-w-6xl flex-col gap-lg px-screen-x">
            <div className="flex max-w-2xl flex-col gap-xs">
              <span className="font-caption text-caption text-reader-terracotta">Materi Inti</span>
              <h2 className="font-headline text-headline-lg text-primary">
                4 Langkah Pembelajaran di {major.name}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-md sm:grid-cols-2 lg:grid-cols-4">
              {major.modules.map((mod, idx) => (
                <article
                  key={mod.title}
                  className="flex flex-col gap-sm rounded-card border border-light-outline bg-light-surface p-lg"
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full font-display text-label-md text-primary ${major.tint}`}
                  >
                    0{idx + 1}
                  </span>
                  <h3 className="font-title text-title-md text-primary">{mod.title}</h3>
                  <p className="font-body text-body-md text-pretty text-light-on-surface-muted">
                    {mod.desc}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Alur Praktik & Contoh Karya */}
        <section
          id="alur"
          className="mx-auto grid max-w-6xl grid-cols-1 gap-xl px-screen-x py-xl lg:grid-cols-12"
        >
          <div className="flex flex-col gap-md lg:col-span-7">
            <span className="font-caption text-caption text-reader-terracotta">Alur Praktik</span>
            <h2 className="font-headline text-headline-lg text-primary">
              Dari Ide Hingga Jadi Karya
            </h2>
            <div className="grid grid-cols-1 gap-sm sm:grid-cols-2">
              {major.practiceFlow.map((step, idx) => (
                <div
                  key={step.title}
                  className="flex items-start gap-md rounded-card border border-light-outline bg-light-surface p-md"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary font-label text-label-sm text-on-primary">
                    {idx + 1}
                  </span>
                  <div className="flex flex-col gap-xs">
                    <h3 className="font-label text-label-md text-primary">{step.title}</h3>
                    <p className="font-caption text-caption text-light-on-surface-muted">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            id="karya"
            className="flex flex-col gap-md rounded-screen bg-reader-espresso p-lg text-on-reader-espresso lg:col-span-5"
          >
            <span className="self-start rounded-full bg-accent-amber px-md py-xs font-caption text-caption text-primary">
              Contoh Karya &amp; Hasil
            </span>
            <h2 className="font-headline text-headline-md text-on-reader-espresso">
              Output Nyata Peserta
            </h2>
            <ul className="flex flex-col gap-sm">
              {major.sampleWorks.map((work) => (
                <li
                  key={work}
                  className="flex items-center gap-sm rounded-control bg-light-surface/10 p-md font-body text-body-md text-on-reader-espresso"
                >
                  <MaterialIcon name="auto_awesome" className="shrink-0 text-accent-amber" />
                  <span>{work}</span>
                </li>
              ))}
            </ul>
            <p className="font-caption text-caption text-reader-text-secondary">
              Target hasil: {major.outcomes.join(' • ')}.
            </p>
          </div>
        </section>

        {/* Opsi Sesi */}
        <section id="sesi" className="bg-light-surface-muted/70 py-xl">
          <div className="mx-auto flex max-w-6xl flex-col gap-lg px-screen-x">
            <div className="flex max-w-2xl flex-col gap-xs">
              <span className="font-caption text-caption text-reader-terracotta">Opsi Sesi</span>
              <h2 className="font-headline text-headline-lg text-primary">
                Fleksibel Mengikuti Kelasmu
              </h2>
              <p className="font-body text-body-md text-pretty text-light-on-surface-muted">
                Materi inti tetap mengikuti jurusan {major.name}, sedangkan gaya penyampaian dan
                contoh kasus menyesuaikan kelas / jenjangmu.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-md md:grid-cols-3">
              {MAJOR_SESSION_OPTIONS.map((opt) => (
                <article
                  key={opt.title}
                  className="flex flex-col gap-sm rounded-card border border-light-outline bg-light-surface p-lg"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-control bg-accent-amber/30 text-primary">
                    <MaterialIcon name={opt.icon} className="text-title-md" />
                  </span>
                  <h3 className="font-title text-title-md text-primary">{opt.title}</h3>
                  <p className="font-body text-body-md text-pretty text-light-on-surface-muted">
                    {opt.desc}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA + Link ke Jurusan Lain */}
        <section className="mx-auto flex max-w-6xl flex-col gap-lg px-screen-x py-xl">
          <div className="flex flex-col items-center gap-md rounded-screen bg-reader-terracotta p-xl text-center text-on-reader-terracotta">
            <h2 className="max-w-xl font-headline text-headline-lg text-balance text-on-reader-terracotta">
              Siap Mulai di {major.name}?
            </h2>
            <p className="max-w-xl font-body text-body-md text-pretty text-reader-text-secondary">
              Klik tombol Daftar di bawah, pilihan jurusan otomatis terisi{' '}
              <strong className="text-on-reader-terracotta">{major.name}</strong> dan masih bisa
              kamu ubah kapan saja sebelum dikirim.
            </p>
            <Link
              to={registerUrl}
              className="inline-flex items-center gap-xs rounded-full bg-accent-amber px-xl py-md font-label text-label-md text-primary transition-opacity duration-state-change hover:opacity-90"
            >
              <span>Daftar Sekarang</span>
              <MaterialIcon name="arrow_forward" className="text-title-md" />
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-md rounded-card border border-light-outline bg-light-surface p-lg">
            <span className="font-label text-label-md text-primary">Lihat Jurusan Lainnya:</span>
            <div className="flex flex-wrap gap-sm">
              {otherMajors.map((other) => (
                <Link
                  key={other.id}
                  to={other.route}
                  className="inline-flex items-center gap-xs rounded-full border border-light-outline px-md py-xs font-label text-label-sm text-primary transition-colors hover:bg-light-surface-muted"
                >
                  <MaterialIcon name={other.icon} className="text-label-md" />
                  <span>{other.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-light-outline bg-light-surface-muted">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-md px-screen-x py-lg sm:flex-row">
          <span className="font-caption text-caption text-light-on-surface-muted">
            © 2026 Azrah Learning Space
          </span>
          <p className="font-caption text-caption text-light-on-surface-muted">
            Azrah Learning Space • Developed by Azzam Khalifatulhaq
          </p>
        </div>
      </footer>
    </div>
  );
}
