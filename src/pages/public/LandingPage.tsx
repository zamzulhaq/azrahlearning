import { Link } from 'react-router-dom';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { MajorSelection } from '../../components/landing/MajorSelection';

const DIVISIONS = [
  {
    name: 'Spark Kids',
    age: '(SD • 8–12 Tahun)',
    desc: 'Dongeng bergambar, jingle lagu AI, & aturan aman berinternet.',
    cardBg: 'bg-accent-sage/25',
    darkCard: false,
    icon: 'palette',
    image: null as string | null,
  },
  {
    name: 'NextGen Studio',
    age: '(SMP • 12–15 Tahun)',
    desc: 'Smart Study Hack, logo esport, & mini web interaktif tanpa ribet.',
    cardBg: 'bg-accent-sky/20',
    darkCard: false,
    icon: 'sports_esports',
    image: null as string | null,
  },
  {
    name: 'Venture Lab',
    age: '(SMA • 15–18 Tahun)',
    desc: 'Faceless content TikTok/Reels, katalog jasa, & micro-freelancing.',
    cardBg: 'bg-accent-amber/30',
    darkCard: false,
    icon: null as string | null,
    image: '/stitch-assets/beranda_murid_img_1.png',
  },
  {
    name: 'Executive Circle',
    age: '(Dewasa & Pebisnis)',
    desc: 'Penawaran klien, flyer promo, video iklan 15–20 dtk, & SOP tim.',
    cardBg: 'bg-reader-terracotta text-on-reader-terracotta',
    darkCard: true,
    icon: null as string | null,
    image: '/stitch-assets/detail_pertemuan_img_1.png',
  },
];

const CURRICULUM_TILES = [
  {
    icon: 'auto_stories',
    iconBg: 'bg-accent-sage/20 text-primary',
    title: 'Studio Dongeng & Audio',
    desc: 'Cerita fabel bergambar & jingle kreatif untuk Spark Kids.',
  },
  {
    icon: 'code',
    iconBg: 'bg-accent-sky/20 text-primary',
    title: 'Smart Study & Mini Web',
    desc: 'Bedah materi sulit & kuis interaktif di NextGen Studio.',
  },
  {
    icon: 'movie_edit',
    iconBg: 'bg-accent-amber/25 text-primary',
    title: 'Content Engine & Hustle',
    desc: 'Rumus prompt 4 langkah & katalog freelance Venture Lab.',
  },
  {
    icon: 'campaign',
    iconBg: 'bg-reader-terracotta text-on-reader-terracotta',
    title: 'Copy–Ganti–Jalan & SOP',
    desc: 'Flyer promo, video iklan, & SOP tim Executive Circle.',
  },
];

export function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-light-surface text-light-on-surface font-body antialiased">
      {/* Floating Centered Pill Navbar */}
      <div className="pointer-events-none fixed top-4 right-0 left-0 z-30 px-screen-x">
        <header className="pointer-events-auto mx-auto flex max-w-5xl items-center justify-between gap-lg rounded-full border border-light-outline bg-light-surface px-lg py-sm shadow-md">
          <Link to="/" className="flex shrink-0 items-center gap-sm">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-reader-terracotta font-display text-label-md text-on-reader-terracotta">
              A
            </span>
            <span className="font-label text-label-md text-primary">Azrah Learning Space</span>
          </Link>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-lg md:flex">
            <a
              href="#tentang"
              className="font-label text-label-sm text-light-on-surface-muted transition-colors duration-state-change hover:text-primary"
            >
              Tentang
            </a>
            <a
              href="#jurusan"
              className="font-label text-label-sm text-light-on-surface-muted transition-colors duration-state-change hover:text-primary"
            >
              Jurusan
            </a>
            <a
              href="#divisi"
              className="font-label text-label-sm text-light-on-surface-muted transition-colors duration-state-change hover:text-primary"
            >
              4 Jenjang
            </a>
            <a
              href="#kurikulum"
              className="font-label text-label-sm text-light-on-surface-muted transition-colors duration-state-change hover:text-primary"
            >
              Kurikulum
            </a>
            <a
              href="#cta-bawah"
              className="font-label text-label-sm text-light-on-surface-muted transition-colors duration-state-change hover:text-primary"
            >
              Gabung
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-sm">
            <Link
              to="/auth?mode=login"
              className="rounded-full px-md py-xs font-label text-label-sm text-light-on-surface transition-colors duration-state-change hover:bg-light-surface-muted"
            >
              Masuk
            </Link>
            <Link
              to="/auth?mode=register"
              className="inline-flex items-center gap-xs rounded-full bg-primary px-lg py-xs font-label text-label-sm text-on-primary transition-opacity duration-state-change hover:opacity-90"
            >
              Daftar
            </Link>
          </div>
        </header>
      </div>

      <main className="flex-1">
        {/* Section 1: Centered Text-Only Hero */}
        <section className="relative overflow-hidden bg-light-surface-muted/70 pt-28 pb-xl">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-lg px-screen-x py-xl text-center">
            <span className="inline-flex items-center gap-xs rounded-full bg-accent-amber/30 px-md py-xs font-caption text-caption text-primary">
              Azrah Learning Space • Multi-Tier AI Literacy v2.0
            </span>
            <h1 className="font-display text-display-lg-mobile text-balance text-primary sm:text-display-lg">
              Masa Depan Cerdas Bersama{' '}
              <span className="text-reader-terracotta">Azrah Learning Space</span>
            </h1>
            <p className="max-w-2xl font-body text-body-md text-pretty text-light-on-surface-muted sm:text-body-lg">
              Ruang belajar dan praktik AI terarah untuk semua jenjang—pilih jurusan karyamu dari
              Kelas Video, Game, hingga Website dengan praktik langsung tanpa instalasi rumit.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-md pt-xs">
              <Link
                to="/auth?mode=register"
                className="inline-flex items-center gap-xs rounded-full bg-primary px-xl py-md font-label text-label-md text-on-primary transition-opacity duration-state-change hover:opacity-90"
              >
                <span>Mulai Belajar Sekarang</span>
                <MaterialIcon name="arrow_forward" className="text-title-md" />
              </Link>
              <a
                href="#jurusan"
                className="rounded-full border border-primary px-xl py-md font-label text-label-md text-primary transition-colors duration-state-change hover:bg-light-surface"
              >
                Pilih Jurusan
              </a>
            </div>
          </div>

          {/* Scalloped Cloud Wave Bottom */}
          <svg
            viewBox="0 0 1440 48"
            className="pointer-events-none absolute right-0 bottom-0 left-0 h-10 w-full text-light-surface"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0,24 Q60,0 120,24 T240,24 T360,24 T480,24 T600,24 T720,24 T840,24 T960,24 T1080,24 T1200,24 T1320,24 T1440,24 L1440,48 L0,48 Z"
              fill="currentColor"
            />
          </svg>
        </section>

        {/* Section 2: About / Kenapa Azrah (Split Blob + 2x2 Checkmarks) */}
        <section
          id="tentang"
          className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-xl px-screen-x py-xl lg:grid-cols-12"
        >
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-sheet border border-light-outline bg-accent-sage/20">
              <img
                src="/stitch-assets/landing_page_playful_editorial_azrah_store_img_1.png"
                alt="Sesi mentoring kolaboratif Azrah Learning Space"
                className="h-80 w-full object-cover"
              />
            </div>
          </div>

          <div className="flex flex-col gap-md lg:col-span-6">
            <span className="self-start font-caption text-caption text-reader-terracotta">
              Tentang Ekosistem
            </span>
            <h2 className="font-headline text-headline-lg text-balance text-primary">
              Pilihan Terbaik untuk Literasi AI Praktis &amp; Aman
            </h2>
            <p className="font-body text-body-md text-pretty text-light-on-surface-muted">
              Setiap jenjang dikemas dengan nama divisi modern agar peserta bangga belajar dan
              langsung membawa pulang karya nyata di perangkat masing-masing.
            </p>

            <div className="grid grid-cols-1 gap-sm pt-xs sm:grid-cols-2">
              <div className="flex items-center gap-sm rounded-control bg-light-surface-muted p-md">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-amber/30 text-primary">
                  <MaterialIcon name="check" className="text-label-sm" />
                </span>
                <span className="font-label text-label-sm text-light-on-surface">
                  1 Sesi = 1 Karya Jadi
                </span>
              </div>
              <div className="flex items-center gap-sm rounded-control bg-light-surface-muted p-md">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-sage/25 text-primary">
                  <MaterialIcon name="check" className="text-label-sm" />
                </span>
                <span className="font-label text-label-sm text-light-on-surface">
                  Zero-Friction Tools
                </span>
              </div>
              <div className="flex items-center gap-sm rounded-control bg-light-surface-muted p-md">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-sky/20 text-primary">
                  <MaterialIcon name="check" className="text-label-sm" />
                </span>
                <span className="font-label text-label-sm text-light-on-surface">
                  Etika &amp; Privasi Data
                </span>
              </div>
              <div className="flex items-center gap-sm rounded-control bg-light-surface-muted p-md">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-avatar-coral/30 text-primary">
                  <MaterialIcon name="check" className="text-label-sm" />
                </span>
                <span className="font-label text-label-sm text-light-on-surface">
                  Kaderisasi 4 Divisi
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-md pt-xs">
              <a
                href="#kurikulum"
                className="inline-flex items-center gap-xs rounded-full bg-accent-amber px-lg py-sm font-label text-label-sm text-primary transition-opacity duration-state-change hover:opacity-90"
              >
                <span>Pelajari Kurikulum</span>
                <MaterialIcon name="arrow_forward" className="text-label-sm" />
              </a>
              <div className="flex items-center gap-sm">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-light-surface-muted text-primary">
                  <MaterialIcon name="person" className="text-title-md" />
                </span>
                <div className="flex flex-col">
                  <span className="font-caption text-caption text-light-on-surface-muted">
                    Lead Mentor
                  </span>
                  <span className="font-label text-label-sm text-primary">
                    Azzam Khalifatulhaq
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2b: Interactive Jurusan Selection */}
        <MajorSelection />

        {/* Section 3: 4 Divisi Utama */}
        <section id="divisi" className="bg-light-surface-muted/70 py-xl">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-xl px-screen-x">
            <div className="flex max-w-prose flex-col gap-xs text-center">
              <span className="font-caption text-caption text-reader-terracotta">Program Kami</span>
              <h2 className="font-headline text-headline-lg text-balance text-primary">
                Kami Mendampingi Setiap Jenjang Sesuai Usianya
              </h2>
            </div>

            <div className="grid w-full grid-cols-1 items-stretch gap-lg md:grid-cols-2 lg:grid-cols-4">
              {DIVISIONS.map((div) => (
                <article
                  key={div.name}
                  className={`flex flex-col items-center justify-between gap-md rounded-screen p-lg text-center ${div.cardBg}`}
                >
                  {div.image ? (
                    <div className="h-36 w-full overflow-hidden rounded-sheet">
                      <img src={div.image} alt={div.name} className="h-full w-full object-cover" />
                    </div>
                  ) : (
                    <div className="flex h-36 w-full items-center justify-center rounded-sheet bg-light-surface text-primary">
                      <MaterialIcon name={div.icon ?? 'school'} className="text-display-lg" />
                    </div>
                  )}

                  <div className="flex flex-col gap-xs">
                    <h3
                      className={`font-title text-title-md ${div.darkCard ? 'text-on-reader-terracotta' : 'text-primary'}`}
                    >
                      {div.name}
                    </h3>
                    <span
                      className={`font-caption text-caption ${div.darkCard ? 'text-on-reader-terracotta' : 'text-primary'}`}
                    >
                      {div.age}
                    </span>
                    <p
                      className={`font-label text-label-sm text-pretty ${div.darkCard ? 'text-on-reader-terracotta' : 'text-light-on-surface'}`}
                    >
                      {div.desc}
                    </p>
                  </div>

                  <Link
                    to="/auth?mode=register"
                    aria-label={`Daftar ${div.name}`}
                    className={`flex h-10 w-10 items-center justify-center rounded-full transition-opacity duration-state-change hover:opacity-90 ${
                      div.darkCard
                        ? 'bg-accent-amber text-primary'
                        : 'bg-primary text-on-primary'
                    }`}
                  >
                    <MaterialIcon name="arrow_forward" className="text-title-md" />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Section 4: Kurikulum & Metode Praktik */}
        <section
          id="kurikulum"
          className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-xl px-screen-x py-xl lg:grid-cols-12"
        >
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-sheet border border-light-outline bg-accent-amber/20">
              <img
                src="/stitch-assets/onboarding_apk_3_slide_azrah_learning_space_img_1.png"
                alt="Praktik langsung kurikulum Azrah Learning Space"
                className="h-80 w-full object-cover"
              />
            </div>
          </div>

          <div className="flex flex-col gap-md lg:col-span-7">
            <span className="font-caption text-caption text-reader-terracotta">
              Kurikulum &amp; Delivery System
            </span>
            <h2 className="font-headline text-headline-lg text-balance text-primary">
              Dari Studio Dongeng Hingga Mesin Penawaran Bisnis
            </h2>
            <p className="font-body text-body-md text-pretty text-light-on-surface-muted">
              Didukung Gemini, ChatGPT, Canva, CapCut, dan Suno langsung dari HP atau browser dengan
              format Hybrid &amp; Workshop 75–90 menit.
            </p>

            <div className="grid grid-cols-1 gap-md pt-xs sm:grid-cols-2">
              {CURRICULUM_TILES.map((tile) => (
                <div
                  key={tile.title}
                  className="flex items-start gap-md rounded-card border border-light-outline bg-light-surface p-md"
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-control ${tile.iconBg}`}
                  >
                    <MaterialIcon name={tile.icon} className="text-title-md" />
                  </span>
                  <div className="flex flex-col gap-xs">
                    <h3 className="font-label text-label-md text-primary">{tile.title}</h3>
                    <p className="font-caption text-caption text-light-on-surface-muted">
                      {tile.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 5: Pengisi & Lead Mentor */}
        <section
          id="mentor"
          className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-xl px-screen-x py-xl lg:grid-cols-12"
        >
          <div className="flex flex-col gap-md lg:col-span-7">
            <span className="font-caption text-caption text-reader-terracotta">
              Inisiator &amp; Lead Mentor
            </span>
            <h2 className="font-headline text-headline-lg text-balance text-primary">
              Dibimbing Langsung oleh Pengisi Berpengalaman
            </h2>
            <p className="max-w-xl font-body text-body-md text-pretty text-light-on-surface-muted">
              Setiap sesi di Azrah Learning Space dipandu langsung agar peserta dari semua
              jenjang dapat memahami materi dengan terarah dan menghasilkan karya nyata.
            </p>
            <div className="flex flex-wrap items-center gap-md pt-xs">
              <a
                href="https://zamporto.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-xs rounded-full bg-primary px-lg py-sm font-label text-label-md text-light-surface transition-opacity duration-state-change hover:opacity-90"
              >
                <MaterialIcon name="language" className="text-title-md" />
                <span>Portofolio • zamporto.vercel.app</span>
              </a>
              <a
                href="https://github.com/zamzulhaq"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-xs rounded-full border border-light-outline px-lg py-sm font-label text-label-md text-primary transition-colors duration-state-change hover:bg-light-surface-muted"
              >
                <MaterialIcon name="code" className="text-title-md" />
                <span>GitHub • @zamzulhaq</span>
              </a>
            </div>
          </div>

          <div className="flex flex-col items-start gap-sm lg:col-span-5 lg:items-end lg:text-right">
            <div className="flex flex-col gap-xs">
              <h3 className="font-headline text-headline-md text-primary">Azzam Khalifatulhaq</h3>
              <span className="font-body text-body-md text-light-on-surface-muted">
                Inisiator &amp; Lead Mentor
              </span>
              <span className="font-caption text-caption text-light-on-surface-muted">
                Ilmu Komputer Kelas Internasional UPI
              </span>
            </div>
          </div>
        </section>

        {/* Section 6: Bottom CTA Banner */}
        <section id="cta-bawah" className="mx-auto max-w-6xl px-screen-x pt-md pb-16">
          <div className="flex flex-col items-center gap-md rounded-screen bg-reader-espresso p-xl text-center text-on-reader-espresso">
            <span className="rounded-full bg-accent-amber px-md py-xs font-caption text-caption text-primary">
              Mulai Hari Ini • 4 Divisi Terbuka
            </span>
            <h2 className="max-w-xl font-headline text-headline-lg text-balance text-on-reader-espresso">
              Siap Membuat Karya AI Pertamamu Bersama Mentor?
            </h2>
            <p className="max-w-xl font-body text-body-md text-pretty text-reader-text-secondary">
              Pilih divisi sesuai jenjangmu—Spark Kids, NextGen Studio, Venture Lab, atau Executive
              Circle—dan ikuti sesi praktik langsung dari HP atau browser.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-md pt-xs">
              <Link
                to="/auth?mode=register"
                className="inline-flex items-center gap-xs rounded-full bg-accent-amber px-xl py-md font-label text-label-md text-primary transition-opacity duration-state-change hover:opacity-90"
              >
                <span>Daftar Akun Gratis</span>
                <MaterialIcon name="arrow_forward" className="text-title-md" />
              </Link>
              <Link
                to="/auth?mode=login"
                className="rounded-full border border-light-surface/30 px-xl py-md font-label text-label-md text-on-reader-espresso transition-colors duration-state-change hover:bg-light-surface/10"
              >
                Masuk ke Ruang Kelas
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Complete 4-Column Footer */}
      <footer className="border-t border-light-outline bg-light-surface-muted">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-screen-x py-16 sm:grid-cols-2 lg:grid-cols-12">
          {/* Col 1: Brand & Mentor */}
          <div className="flex flex-col gap-md lg:col-span-4">
            <div className="flex items-center gap-sm">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-reader-terracotta font-display text-label-md text-on-reader-terracotta">
                A
              </span>
              <span className="font-title text-title-md text-primary">Azrah Learning Space</span>
            </div>
            <p className="max-w-xs font-caption text-caption text-pretty text-light-on-surface-muted">
              Azrah Learning Space — Multi-Tier AI Literacy &amp; Productivity Ecosystem untuk
              semua jenjang.
            </p>
            <span className="font-caption text-caption text-primary">
              Pengisi: Azzam Khalifatulhaq
            </span>
          </div>

          {/* Col 2: 4 Divisi */}
          <div className="flex flex-col gap-md lg:col-span-3">
            <span className="font-label text-label-md text-primary">Divisi Belajar</span>
            <ul className="flex flex-col gap-sm">
              <li>
                <a
                  href="#divisi"
                  className="font-caption text-caption text-light-on-surface-muted hover:text-primary"
                >
                  Spark Kids (SD)
                </a>
              </li>
              <li>
                <a
                  href="#divisi"
                  className="font-caption text-caption text-light-on-surface-muted hover:text-primary"
                >
                  NextGen Studio (SMP)
                </a>
              </li>
              <li>
                <a
                  href="#divisi"
                  className="font-caption text-caption text-light-on-surface-muted hover:text-primary"
                >
                  Venture Lab (SMA)
                </a>
              </li>
              <li>
                <a
                  href="#divisi"
                  className="font-caption text-caption text-light-on-surface-muted hover:text-primary"
                >
                  Executive Circle (Pebisnis)
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: Navigasi */}
          <div className="flex flex-col gap-md lg:col-span-2">
            <span className="font-label text-label-md text-primary">Navigasi</span>
            <ul className="flex flex-col gap-sm">
              <li>
                <a
                  href="#tentang"
                  className="font-caption text-caption text-light-on-surface-muted hover:text-primary"
                >
                  Tentang Ekosistem
                </a>
              </li>
              <li>
                <a
                  href="#kurikulum"
                  className="font-caption text-caption text-light-on-surface-muted hover:text-primary"
                >
                  Kurikulum &amp; Alat
                </a>
              </li>
              <li>
                <a
                  href="#mentor"
                  className="font-caption text-caption text-light-on-surface-muted hover:text-primary"
                >
                  Profil Pengisi
                </a>
              </li>
              <li>
                <Link
                  to="/auth?mode=login"
                  className="font-caption text-caption text-light-on-surface-muted hover:text-primary"
                >
                  Masuk Ruang Kelas
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Lokasi & Tautan */}
          <div className="flex flex-col gap-md lg:col-span-3">
            <span className="font-label text-label-md text-primary">Lokasi &amp; Tautan</span>
            <ul className="flex flex-col gap-sm">
              <li className="font-caption text-caption text-light-on-surface-muted">
                Ruang Belajar Azrah (Hybrid)
              </li>
              <li>
                <a
                  href="https://zamporto.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-caption text-caption text-light-on-surface-muted hover:text-primary"
                >
                  zamporto.vercel.app
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/zamzulhaq"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-caption text-caption text-light-on-surface-muted hover:text-primary"
                >
                  github.com/zamzulhaq
                </a>
              </li>
              <li className="font-caption text-caption text-light-on-surface-muted">
                azzam@azrahstore.id
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-light-outline">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-md px-screen-x py-lg sm:flex-row">
            <span className="font-caption text-caption text-light-on-surface-muted">
              © 2026 Azrah Learning Space
            </span>
            <p className="font-caption text-caption text-light-on-surface-muted">
              Azrah Learning Space • Developed by Azzam Khalifatulhaq
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
