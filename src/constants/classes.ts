import type { AttendanceStatus, ClassId, ClassMetadata, ReaderPaperTheme } from '../types';

export const CLASS_LIST: ClassMetadata[] = [
  {
    id: 'pengusaha',
    name: 'Kelas Pengusaha',
    shortName: 'Executive Circle',
    description: 'Mentoring strategi bisnis, branding, AI penawaran klien, dan SOP tim usaha.',
    accentColor: '#5B4AD1',
    bgTint: '#C2B1FA',
  },
  {
    id: 'anak_sd',
    name: 'Kelas Anak (SD)',
    shortName: 'Spark Kids',
    description: 'Belajar interaktif, dongeng bergambar, literasi kreatif, & aturan aman berinternet.',
    accentColor: '#141418',
    bgTint: '#B6F0C8',
  },
  {
    id: 'smp_sma',
    name: 'Kelas SMP & SMA',
    shortName: 'NextGen & Venture',
    description: 'Smart Study Hack, konten kreatif, mini web, dan portofolio digital remaja.',
    accentColor: '#141418',
    bgTint: '#9CCBFF',
  },
];

export const CLASS_MAP: Record<ClassId, ClassMetadata> = {
  pengusaha: CLASS_LIST[0],
  anak_sd: CLASS_LIST[1],
  smp_sma: CLASS_LIST[2],
};

export function getClassName(classId?: string): string {
  if (!classId) return 'Belum Ditentukan';
  if (classId === 'all') return 'Semua Kelas';
  return CLASS_MAP[classId as ClassId]?.name ?? classId;
}

/** Playful Pastel avatar backgrounds matching azrah_playful_pastel_design_system.md */
export const AVATAR_COLORS = ['#9CCBFF', '#B6F0C8', '#FFBE55', '#F5A6E6'] as const;

export function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 997;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export const READER_THEMES: Record<
  ReaderPaperTheme,
  {
    id: ReaderPaperTheme;
    label: string;
    bgHex: string;
    swatchHex: string;
    pillActiveHex: string;
    isLight?: boolean;
  }
> = {
  warm_earth: {
    id: 'warm_earth',
    label: 'Deep Lavender',
    bgHex: '#5B4AD1',
    swatchHex: '#5B4AD1',
    pillActiveHex: '#2A2356',
  },
  medium_roast: {
    id: 'medium_roast',
    label: 'Indigo Roast',
    bgHex: '#3E3199',
    swatchHex: '#3E3199',
    pillActiveHex: '#2A2356',
  },
  deep_night: {
    id: 'deep_night',
    label: 'Deep Night',
    bgHex: '#1C1838',
    swatchHex: '#1C1838',
    pillActiveHex: '#2A2356',
  },
  light: {
    id: 'light',
    label: 'Kertas Terang',
    bgHex: '#FAFAFC',
    swatchHex: '#FAFAFC',
    pillActiveHex: '#141418',
    isLight: true,
  },
};

export const ATTENDANCE_META: Record<
  AttendanceStatus,
  { label: string; bg: string; text: string; activeBg: string }
> = {
  hadir: {
    label: 'Hadir',
    bg: 'bg-accent-sage/40',
    text: 'text-primary',
    activeBg: 'bg-primary text-on-primary',
  },
  izin: {
    label: 'Izin',
    bg: 'bg-accent-sky/35',
    text: 'text-primary',
    activeBg: 'bg-accent-sky text-primary',
  },
  sakit: {
    label: 'Sakit',
    bg: 'bg-accent-amber/35',
    text: 'text-primary',
    activeBg: 'bg-accent-amber text-primary',
  },
  alpha: {
    label: 'Alpha',
    bg: 'bg-pastel-pink/40',
    text: 'text-primary',
    activeBg: 'bg-reader-terracotta text-on-reader-terracotta',
  },
};

export const DEFAULT_ADMIN_WHATSAPP =
  import.meta.env.VITE_ADMIN_WHATSAPP || '6281234567890';
