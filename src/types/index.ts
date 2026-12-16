import type { Timestamp } from 'firebase/firestore';

export type ClassId = 'pengusaha' | 'anak_sd' | 'smp_sma';
/** Jurusan / Role = jalur inti pembelajaran & target karya (terpisah dari Kelas / Jenjang). */
export type MajorId = 'video' | 'game' | 'website';
export type TargetClassId = ClassId | 'all';
export type UserRole = 'admin' | 'student';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type ProPlanType = 'trial_7d' | 'monthly_30d' | 'none';
export type AttendanceStatus = 'hadir' | 'izin' | 'sakit' | 'alpha';
export type RsvpStatus = 'attending' | 'excused';
export type SubmissionType = 'text' | 'link' | 'file';
export type ProMaterialCategory = 'markdown_prompt' | 'drive_video';
export type NotificationType = 'task' | 'schedule' | 'pro' | 'system';

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  classId: ClassId;
  majorId?: MajorId | null;
  role: UserRole;
  approvalStatus: ApprovalStatus;
  mustChangePassword: boolean;
  avatarUrl?: string;
  avatarColor?: string;
  createdAt?: Timestamp | null;
}

export interface ProMembership {
  uid: string;
  isPro: boolean;
  planType: ProPlanType;
  proStartedAt?: Timestamp | null;
  proExpiresAt?: Timestamp | null;
  updatedByAdminAt?: Timestamp | null;
}

export interface ClassMetadata {
  id: ClassId;
  name: string;
  shortName: string;
  description: string;
  accentColor: string;
  bgTint: string;
}

export interface ClassSession {
  id: string;
  classId: TargetClassId;
  title: string;
  spoilerText: string;
  sessionDate: Timestamp;
  isProOnly: boolean;
  isCompleted?: boolean;
  createdAt?: Timestamp | null;
}

export interface ProSessionPreview {
  id: string;
  classId: TargetClassId;
  title: string;
  sessionDate: Timestamp;
  isProOnly: true;
  isCompleted?: boolean;
  createdAt?: Timestamp | null;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  classId: TargetClassId;
  uid: string;
  status: AttendanceStatus;
  recordedAt?: Timestamp | null;
}

export interface SessionRsvp {
  id: string;
  sessionId: string;
  classId: TargetClassId;
  uid: string;
  studentName: string;
  status: RsvpStatus;
  excuseNote: string;
  updatedAt?: Timestamp | null;
}

export interface Assignment {
  id: string;
  classId: ClassId;
  sessionId?: string;
  title: string;
  description: string;
  submissionType: SubmissionType;
  deadline: Timestamp;
  createdAt?: Timestamp | null;
}

export interface Submission {
  id: string;
  assignmentId: string;
  classId: ClassId;
  uid: string;
  studentName: string;
  avatarColor?: string;
  avatarUrl?: string;
  isProSnapshot: boolean;
  content: string;
  fileName?: string;
  submissionCount?: number;
  mentorFeedback?: string;
  reviewedAt?: Timestamp | null;
  submittedAt?: Timestamp | null;
}

export interface PodiumEntry {
  id: string;
  assignmentId: string;
  classId: ClassId;
  uid: string;
  studentName: string;
  avatarColor?: string;
  avatarUrl?: string;
  isProSnapshot: boolean;
  submissionCount?: number;
  submittedAt?: Timestamp | null;
}

export interface ProMaterial {
  id: string;
  title: string;
  category: ProMaterialCategory;
  targetClassId: TargetClassId;
  sessionId?: string;
  teaser?: string;
  coverVariant?: number;
  markdownContent?: string;
  driveEmbedUrl?: string;
  createdAt?: Timestamp | null;
}

export interface ProCatalogItem {
  id: string;
  title: string;
  category: ProMaterialCategory;
  targetClassId: TargetClassId;
  sessionId?: string;
  teaser?: string;
  coverVariant?: number;
  createdAt?: Timestamp | null;
}

export interface RegularMaterial {
  id: string;
  title: string;
  targetClassId: TargetClassId;
  sessionId?: string;
  teaser?: string;
  bodyContent: string;
  referenceUrl?: string;
  coverVariant?: number;
  createdAt?: Timestamp | null;
}

export interface AppNotification {
  id: string;
  targetUid?: string | null;
  targetClassId?: TargetClassId | null;
  title: string;
  message: string;
  type: NotificationType;
  isReadBy: string[];
  createdAt?: Timestamp | null;
}

export interface AppSettings {
  adminWhatsApp: string;
  adminName: string;
}

export type ReaderPaperTheme = 'warm_earth' | 'medium_roast' | 'deep_night' | 'light';
export type ReaderAlignment = 'left' | 'center' | 'right' | 'justify';
