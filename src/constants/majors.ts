import type { MajorId } from '../types';

/**
 * Jurusan / Role = jalur inti pembelajaran & target karya.
 * (Berbeda dari Kelas / Jenjang yang hanya menyesuaikan gaya bahasa & contoh kasus.)
 *
 * Untuk menambah jurusan baru: tambahkan MajorId di types, lalu satu entri di MAJOR_LIST.
 * Route publik, kartu selection di Landing Page, dan opsi auto-fill pendaftaran
 * akan otomatis mengikuti.
 */
export interface MajorModule {
  title: string;
  desc: string;
}

export interface MajorSessionOption {
  title: string;
  desc: string;
  icon: string;
}

export interface MajorMeta {
  id: MajorId;
  /** Nama opsi / role yang tampil ke pengguna */
  name: string;
  /** Route publik halaman detail, mis. /kelasVideo */
  route: string;
  icon: string;
  /** Kelas Tailwind untuk aksen kartu (menggunakan token design system yang sudah ada) */
  tint: string;
  tagline: string;
  shortDesc: string;
  /** Ringkasan singkat 1 kalimat untuk Selection di Landing Page */
  briefFocus: string;
  briefFit: string;
  briefOutcome: string;
  /** Ringkasan Fokus lengkap untuk halaman detail route */
  focusSummary: string;
  /** Cocok Untuk Siapa */
  fitFor: string[];
  /** Hasil / Karya yang Didapat */
  outcomes: string[];
  modules: MajorModule[];
  practiceFlow: MajorModule[];
  sampleWorks: string[];
  tools: string[];
}

export const MAJOR_SESSION_OPTIONS: MajorSessionOption[] = [
  {
    icon: 'groups',
    title: 'Sesi per Jurusan',
    desc: 'Satu ruang berisi peserta dengan jurusan yang sama, fokus penuh ke target karya jurusan.',
  },
  {
    icon: 'school',
    title: 'Sesi per Jenjang / Kelas',
    desc: 'Digabung dengan teman sejenjang (SD, SMP–SMA, Pengusaha). Gaya bahasa & contoh kasus disesuaikan.',
  },
  {
    icon: 'devices',
    title: 'Hybrid & Workshop 75–90 Menit',
    desc: 'Bisa tatap muka atau online. Cukup HP atau laptop dengan browser, tanpa instalasi rumit.',
  },
];

export const MAJOR_LIST: MajorMeta[] = [
  {
    id: 'video',
    name: 'Kelas Video',
    route: '/kelasVideo',
    icon: 'movie_edit',
    tint: 'bg-accent-amber/30',
    tagline: 'Dari ide ke video yang siap diunggah.',
    shortDesc:
      'Belajar merancang konsep visual, menulis perintah terstruktur, hingga merakit video dan konten kreatif secara bertahap dengan praktik langsung.',
    briefFocus: 'Konsep visual, prompt terstruktur, dan perakitan video bertahap.',
    briefFit: 'Kreator pemula, pelaku usaha, hingga pelajar dari semua jenjang.',
    briefOutcome: 'Video pendek 15–30 detik siap unggah & template prompt.',
    focusSummary:
      'Mulai dari menentukan pesan dan gaya visual, lalu menulis perintah (prompt) yang rapi untuk gambar, suara, dan naskah. Setelah itu semua bahan dirakit jadi video pendek yang enak ditonton—langkah demi langkah, langsung praktik.',
    fitFor: [
      'Siapa pun yang ingin bikin konten Reels, TikTok, atau Status WA sendiri',
      'Pelaku usaha yang butuh video promosi singkat tanpa menyewa editor',
      'Pelajar yang suka bercerita lewat visual dan ingin punya portofolio',
      'Pemula total—contoh kasus disesuaikan dengan jenjangmu',
    ],
    outcomes: [
      'Video pendek 15–30 detik siap unggah',
      'Naskah & storyboard sederhana yang bisa dipakai ulang',
      'Kumpulan prompt visual dan suara milikmu sendiri',
    ],
    modules: [
      { title: 'Konsep & Pesan Visual', desc: 'Menentukan tujuan video, audiens, dan gaya visual yang konsisten.' },
      { title: 'Prompt Terstruktur', desc: 'Rumus menulis perintah untuk gambar, naskah, dan suara agar hasilnya tidak kaku.' },
      { title: 'Aset Gambar & Suara', desc: 'Membuat ilustrasi, voice over, dan musik latar dengan alat AI yang ramah pemula.' },
      { title: 'Merakit & Mengedit', desc: 'Menyusun potongan, teks, transisi, dan ritme di CapCut atau editor sejenis.' },
    ],
    practiceFlow: [
      { title: 'Rancang', desc: 'Tulis ide dan pesan utama dalam satu kalimat.' },
      { title: 'Buat Bahan', desc: 'Hasilkan gambar, naskah, dan suara dengan prompt.' },
      { title: 'Rakit', desc: 'Susun jadi video, tambah teks dan musik.' },
      { title: 'Review & Unggah', desc: 'Dapat masukan mentor, perbaiki, lalu publikasikan.' },
    ],
    sampleWorks: [
      'Video promosi produk 20 detik',
      'Konten edukasi singkat bergaya faceless',
      'Video cerita bergambar dengan narasi suara',
    ],
    tools: ['Gemini', 'ChatGPT', 'Canva', 'CapCut', 'Suno'],
  },
  {
    id: 'game',
    name: 'Kelas Game',
    route: '/kelasGame',
    icon: 'sports_esports',
    tint: 'bg-accent-sky/25',
    tagline: 'Rancang permainan, lalu mainkan buatanmu sendiri.',
    shortDesc:
      'Belajar merancang alur permainan, karakter, dan aturan main, lalu mewujudkannya menjadi game sederhana yang bisa langsung dimainkan.',
    briefFocus: 'Alur main, desain karakter, dan logika game bersama AI.',
    briefFit: 'Pelajar, pendidik, dan pemula tanpa perlu jago coding.',
    briefOutcome: 'Game browser sederhana yang bisa langsung dimainkan.',
    focusSummary:
      'Dimulai dari ide permainan dan aturan mainnya, lalu merancang karakter serta level. Dengan bantuan AI, rancangan itu diubah menjadi game sederhana berbasis browser yang bisa dicoba dan dibagikan ke teman.',
    fitFor: [
      'Yang suka main game dan penasaran cara membuatnya',
      'Pelajar yang ingin belajar logika dan berpikir sistematis dengan cara seru',
      'Guru atau orang tua yang ingin membuat game edukasi',
      'Tidak perlu jago coding—kita mulai dari dasar',
    ],
    outcomes: [
      'Game browser sederhana yang bisa dimainkan',
      'Dokumen rancangan game (aturan, karakter, level)',
      'Aset karakter dan latar buatanmu',
    ],
    modules: [
      { title: 'Ide & Aturan Main', desc: 'Merumuskan tujuan, tantangan, dan cara menang dalam permainan.' },
      { title: 'Karakter & Dunia', desc: 'Membuat karakter, latar, dan suasana dengan bantuan AI gambar.' },
      { title: 'Logika Permainan', desc: 'Memahami skor, nyawa, dan level lewat perintah terstruktur ke AI.' },
      { title: 'Uji Coba & Rilis', desc: 'Mencoba, memperbaiki bug sederhana, lalu membagikan game.' },
    ],
    practiceFlow: [
      { title: 'Rancang', desc: 'Tulis ide permainan dan aturannya.' },
      { title: 'Buat Aset', desc: 'Hasilkan karakter dan latar.' },
      { title: 'Bangun', desc: 'Wujudkan jadi game bersama AI.' },
      { title: 'Main & Bagikan', desc: 'Uji coba, perbaiki, lalu bagikan tautannya.' },
    ],
    sampleWorks: [
      'Game tangkap benda dengan skor',
      'Kuis petualangan bergambar',
      'Game edukasi tebak kata',
    ],
    tools: ['Gemini', 'ChatGPT', 'Canva', 'Browser'],
  },
  {
    id: 'website',
    name: 'Kelas Website',
    route: '/kelasWebsite',
    icon: 'language',
    tint: 'bg-accent-sage/25',
    tagline: 'Punya halaman web sendiri yang bisa dibuka siapa saja.',
    shortDesc:
      'Belajar menyusun isi, tampilan, dan struktur halaman web, lalu membangunnya bersama AI hingga online dan bisa dibagikan.',
    briefFocus: 'Struktur isi, tata letak rapi, dan membangun web dengan AI.',
    briefFit: 'UMKM, pelajar, dan pemula yang ingin punya web sendiri.',
    briefOutcome: 'Halaman web online dengan tautan yang siap dibagikan.',
    focusSummary:
      'Dimulai dari menentukan tujuan halaman dan isinya, lalu merancang tampilan yang rapi. Dengan perintah terstruktur ke AI, rancangan itu jadi halaman web yang bisa diakses lewat tautan—cocok untuk profil, katalog, atau portofolio.',
    fitFor: [
      'Pelaku usaha yang butuh halaman katalog atau profil usaha',
      'Pelajar yang ingin punya portofolio online',
      'Freelancer pemula yang ingin menawarkan jasa pembuatan web',
      'Pemula—tidak perlu pengalaman coding sebelumnya',
    ],
    outcomes: [
      'Satu halaman web online dengan tautan sendiri',
      'Struktur isi & tampilan yang bisa dikembangkan lagi',
      'Template prompt untuk membuat halaman berikutnya',
    ],
    modules: [
      { title: 'Tujuan & Isi Halaman', desc: 'Menentukan siapa pengunjungnya dan informasi apa yang perlu ditampilkan.' },
      { title: 'Tampilan & Gaya', desc: 'Memilih warna, huruf, dan tata letak yang rapi dan mudah dibaca.' },
      { title: 'Membangun dengan AI', desc: 'Menulis perintah terstruktur agar AI menyusun halaman sesuai rancangan.' },
      { title: 'Online & Dibagikan', desc: 'Menerbitkan halaman agar bisa dibuka lewat tautan dari HP mana pun.' },
    ],
    practiceFlow: [
      { title: 'Rancang', desc: 'Tentukan tujuan dan isi halaman.' },
      { title: 'Desain', desc: 'Pilih gaya tampilan dan susunan bagian.' },
      { title: 'Bangun', desc: 'Susun halaman bersama AI.' },
      { title: 'Terbitkan', desc: 'Online-kan dan bagikan tautannya.' },
    ],
    sampleWorks: [
      'Halaman katalog produk UMKM',
      'Portofolio pribadi pelajar',
      'Halaman profil komunitas atau acara',
    ],
    tools: ['Gemini', 'ChatGPT', 'Canva', 'Vercel'],
  },
];

export const MAJOR_MAP: Record<MajorId, MajorMeta> = MAJOR_LIST.reduce(
  (acc, m) => {
    acc[m.id] = m;
    return acc;
  },
  {} as Record<MajorId, MajorMeta>
);

export function isMajorId(value: unknown): value is MajorId {
  return typeof value === 'string' && value in MAJOR_MAP;
}

export function getMajorName(majorId?: string | null): string {
  if (!majorId) return 'Belum Memilih Jurusan';
  return isMajorId(majorId) ? MAJOR_MAP[majorId].name : majorId;
}

/** Link ke form pendaftaran dengan jurusan otomatis terisi. */
export function getRegisterLink(majorId?: MajorId): string {
  return majorId ? `/auth?mode=register&jurusan=${majorId}` : '/auth?mode=register';
}
