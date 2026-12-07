import type { Timestamp } from 'firebase/firestore';
import { getClassName } from '../constants/classes';

export function toDateSafe(value?: Timestamp | Date | null): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value.toDate === 'function') return value.toDate();
  return null;
}

export function formatDateID(value?: Timestamp | Date | null): string {
  const date = toDateSafe(value);
  if (!date) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTimeID(value?: Timestamp | Date | null): string {
  const date = toDateSafe(value);
  if (!date) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatTimeShortID(value?: Timestamp | Date | null): string {
  const date = toDateSafe(value);
  if (!date) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatRelativeTimeID(value?: Timestamp | Date | null): string {
  const date = toDateSafe(value);
  if (!date) return 'Baru saja';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} hari lalu`;
  return formatDateID(date);
}

export function isPastDeadline(value?: Timestamp | Date | null): boolean {
  const date = toDateSafe(value);
  if (!date) return false;
  return date.getTime() < Date.now();
}

export function sanitizeWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

/**
 * Exact prefilled WhatsApp message specified in PRD Section 3.4:
 * "Halo Kak Azzam, saya [Nama Asli] dari [Nama Kelas] ingin aktivasi akun Pro Azrah Learning Space."
 */
export function buildProUpgradeWhatsAppUrl(params: {
  adminPhone: string;
  studentName: string;
  classId?: string;
  planLabel?: string;
}): string {
  const phone = sanitizeWhatsAppNumber(params.adminPhone);
  const className = getClassName(params.classId);
  const baseText = `Halo Kak Azzam, saya ${params.studentName} dari ${className} ingin aktivasi akun Pro Azrah Learning Space.`;
  const fullText = params.planLabel
    ? `${baseText} (Pilihan: ${params.planLabel})`
    : baseText;
  return `https://wa.me/${phone}?text=${encodeURIComponent(fullText)}`;
}

export function buildGeneralAdminWhatsAppUrl(adminPhone: string, message: string): string {
  const phone = sanitizeWhatsAppNumber(adminPhone);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

/**
 * Converts Google Drive sharing links into embeddable /preview URLs for iframe playback.
 */
export function toGoogleDriveEmbedUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  // Already a preview URL
  if (trimmed.includes('/preview')) return trimmed;

  // Match /file/d/<ID>/...
  const fileMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch?.[1]) {
    return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
  }

  // Match ?id=<ID> or &id=<ID>
  const idMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idMatch?.[1]) {
    return `https://drive.google.com/file/d/${idMatch[1]}/preview`;
  }

  return trimmed;
}

export function getInitials(name?: string): string {
  if (!name) return 'AZ';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function toDatetimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
