import React, { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { Avatar } from '../../components/common/Avatar';
import { EmptyState } from '../../components/common/EmptyState';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { CLASS_LIST, getClassName } from '../../constants/classes';
import { useToast } from '../../contexts/ToastContext';
import {
  adminCreateStudentAccount,
  adminTriggerResetPassword,
  mapFirebaseAuthError,
} from '../../services/authService';
import {
  mutateStudentClass,
  subscribeAllStudents,
  updateStudentApproval,
} from '../../services/userService';
import type { ClassId, UserProfile } from '../../types';
import { formatDateID } from '../../utils/format';

export function AdminUsersPage() {
  const { showToast } = useToast();
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [classFilter, setClassFilter] = useState<'all' | ClassId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Create student form (Secondary Firebase App flow)
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newClassId, setNewClassId] = useState<ClassId>('pengusaha');
  const [defaultPassword, setDefaultPassword] = useState('Azrah123!');
  const [creating, setCreating] = useState(false);

  const [busyUid, setBusyUid] = useState<string | null>(null);

  useEffect(() => {
    return subscribeAllStudents(setStudents);
  }, []);

  const pendingStudents = useMemo(
    () => students.filter((s) => s.approvalStatus === 'pending'),
    [students]
  );

  const directoryStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (s.approvalStatus === 'pending') return false;
      if (classFilter !== 'all' && s.classId !== classFilter) return false;
      if (q) {
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          (s.phone || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, classFilter, searchQuery]);

  const handleApproval = async (student: UserProfile, status: 'approved' | 'rejected') => {
    setBusyUid(student.uid);
    try {
      await updateStudentApproval(student, status);
      showToast(
        status === 'approved'
          ? `${student.fullName} disetujui (ACC)!`
          : `Pendaftaran ${student.fullName} ditolak.`,
        status === 'approved' ? 'success' : 'info'
      );
    } catch {
      showToast('Gagal memperbarui status pendaftaran.', 'error');
    } finally {
      setBusyUid(null);
    }
  };

  const handleClassMutation = async (student: UserProfile, newClass: ClassId) => {
    if (student.classId === newClass) return;
    setBusyUid(student.uid);
    try {
      await mutateStudentClass(student, newClass);
      showToast(`${student.fullName} dipindahkan ke ${getClassName(newClass)}.`, 'success');
    } catch {
      showToast('Gagal memindahkan kelas murid.', 'error');
    } finally {
      setBusyUid(null);
    }
  };

  const handleResetPassword = async (student: UserProfile) => {
    setBusyUid(student.uid);
    try {
      await adminTriggerResetPassword(student);
      showToast(
        `Email reset password dikirim ke ${student.email} & wajib ganti password diaktifkan.`,
        'success'
      );
    } catch (err) {
      showToast(mapFirebaseAuthError(err), 'error');
    } finally {
      setBusyUid(null);
    }
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim() || defaultPassword.length < 6) {
      showToast('Lengkapi nama, email, dan password default minimal 6 karakter.', 'error');
      return;
    }

    setCreating(true);
    try {
      await adminCreateStudentAccount({
        fullName: newName,
        email: newEmail,
        phone: newPhone,
        classId: newClassId,
        defaultPassword,
      });
      showToast(
        `Akun ${newName} dibuat (mustChangePassword: true). Sesi Admin tetap aktif!`,
        'success'
      );
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setShowCreateModal(false);
    } catch (err) {
      showToast(mapFirebaseAuthError(err), 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="flex flex-col gap-xl">
      <header className="flex flex-wrap items-start justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg text-primary">
            Manajemen Murid &amp; Kelas
          </h1>
          <p className="font-body text-body-md text-light-on-surface-muted">
            ACC pendaftaran mandiri, buat akun baru tanpa keluar sesi Admin, mutasi kelas, dan reset
            password.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-xs rounded-full bg-primary px-lg py-sm font-label text-label-md text-on-primary transition-opacity hover:opacity-90"
        >
          <MaterialIcon name="person_add" className="text-title-md" />
          <span>Buat Akun Murid (Invite)</span>
        </button>
      </header>

      {/* Section 1: Pending Approvals */}
      <section className="flex flex-col gap-md rounded-card border border-light-outline bg-light-surface p-lg">
        <div className="flex items-center justify-between gap-sm">
          <div className="flex flex-col gap-xs">
            <h2 className="font-title text-title-md text-primary">
              Antrean Persetujuan (ACC) Pendaftaran Mandiri
            </h2>
            <p className="font-caption text-caption text-light-on-surface-muted">
              Murid yang mendaftar sendiri menunggu ACC sebelum bisa masuk ke dashboard kelas.
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-accent-amber/30 px-md py-xs font-caption text-caption font-bold text-primary">
            {pendingStudents.length} Pending
          </span>
        </div>

        {pendingStudents.length === 0 ? (
          <EmptyState
            icon="how_to_reg"
            title="Tidak ada antrean ACC"
            description="Semua pendaftaran murid mandiri sudah ditinjau."
          />
        ) : (
          <div className="grid gap-md md:grid-cols-2">
            {pendingStudents.map((student) => (
              <div
                key={student.uid}
                className="flex items-center justify-between gap-md rounded-card border border-light-outline bg-light-surface-muted/60 p-md"
              >
                <div className="flex min-w-0 items-center gap-md">
                  <Avatar name={student.fullName} avatarColor={student.avatarColor} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate font-label text-label-md text-primary">
                      {student.fullName}
                    </p>
                    <p className="truncate font-caption text-caption text-light-on-surface-muted">
                      {student.email}
                    </p>
                    <p className="mt-xs font-caption text-caption font-bold text-reader-terracotta">
                      {getClassName(student.classId)} • {student.phone || '-'}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-xs">
                  <button
                    type="button"
                    disabled={busyUid === student.uid}
                    onClick={() => handleApproval(student, 'approved')}
                    className="inline-flex items-center gap-xs rounded-full bg-primary px-md py-xs font-label text-label-sm text-on-primary hover:opacity-90 disabled:opacity-50"
                  >
                    <MaterialIcon name="check" className="text-label-md" />
                    ACC
                  </button>
                  <button
                    type="button"
                    disabled={busyUid === student.uid}
                    onClick={() => handleApproval(student, 'rejected')}
                    className="inline-flex items-center gap-xs rounded-full border border-light-outline bg-light-surface px-md py-xs font-label text-label-sm text-light-on-surface-muted hover:text-primary disabled:opacity-50"
                  >
                    Tolak
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Student Directory, Class Mutation & Reset Password */}
      <section className="flex flex-col gap-md rounded-card border border-light-outline bg-light-surface p-lg">
        <div className="flex flex-wrap items-center justify-between gap-md">
          <div className="flex flex-wrap items-center gap-xs">
            {(
              [
                { id: 'all', label: 'Semua Kelas' },
                ...CLASS_LIST.map((c) => ({ id: c.id, label: c.name })),
              ] as const
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setClassFilter(chip.id)}
                className={clsx(
                  'rounded-full px-md py-sm font-label text-label-sm transition-colors',
                  classFilter === chip.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-light-surface-muted text-light-on-surface-muted hover:bg-light-outline'
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <MaterialIcon
              name="search"
              className="pointer-events-none absolute top-1/2 left-md -translate-y-1/2 text-title-md text-light-on-surface-muted"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama / email / WA..."
              className="w-full rounded-full border border-light-outline bg-light-surface py-sm pr-md pl-10 font-body text-label-sm text-light-on-surface focus:border-reader-terracotta focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left">
            <thead>
              <tr className="border-b border-light-outline text-light-on-surface-muted">
                <th className="pb-md font-caption text-caption">Murid</th>
                <th className="pb-md font-caption text-caption">Status Akun</th>
                <th className="pb-md font-caption text-caption">Mutasi / Pindah Kelas</th>
                <th className="pb-md font-caption text-caption">Bergabung</th>
                <th className="pb-md text-right font-caption text-caption">Aksi Keamanan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline">
              {directoryStudents.map((student) => (
                <tr key={student.uid} className="hover:bg-light-surface-muted/50">
                  <td className="py-md pr-md">
                    <div className="flex items-center gap-md">
                      <Avatar name={student.fullName} avatarColor={student.avatarColor} size="sm" />
                      <div>
                        <p className="font-label text-label-md text-primary">{student.fullName}</p>
                        <p className="font-caption text-caption text-light-on-surface-muted">
                          {student.email} • {student.phone || '-'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-md pr-md">
                    <div className="flex flex-col gap-xs">
                      <span
                        className={clsx(
                          'inline-flex w-fit rounded-full px-sm py-xs font-caption text-caption',
                          student.approvalStatus === 'approved'
                            ? 'bg-accent-sage/35 text-primary'
                            : 'bg-pastel-pink/35 text-primary'
                        )}
                      >
                        {student.approvalStatus === 'approved' ? 'Disetujui' : 'Ditolak'}
                      </span>
                      {student.mustChangePassword && (
                        <span className="inline-flex w-fit rounded-full bg-accent-amber/30 px-sm py-xs font-caption text-caption text-primary">
                          Wajib Ganti Password
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-md pr-md">
                    <select
                      value={student.classId}
                      disabled={busyUid === student.uid}
                      onChange={(e) => handleClassMutation(student, e.target.value as ClassId)}
                      className="rounded-control border border-light-outline bg-light-surface px-md py-xs font-label text-label-sm text-primary focus:border-reader-terracotta focus:outline-none"
                    >
                      {CLASS_LIST.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-md pr-md font-caption text-caption text-light-on-surface-muted">
                    {formatDateID(student.createdAt)}
                  </td>
                  <td className="py-md text-right">
                    <div className="inline-flex items-center gap-xs">
                      {student.approvalStatus === 'rejected' && (
                        <button
                          type="button"
                          disabled={busyUid === student.uid}
                          onClick={() => handleApproval(student, 'approved')}
                          className="rounded-full bg-accent-sage px-md py-xs font-label text-label-sm text-primary hover:opacity-90"
                        >
                          Aktifkan
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyUid === student.uid}
                        onClick={() => handleResetPassword(student)}
                        className="inline-flex items-center gap-xs rounded-full border border-light-outline bg-light-surface px-md py-xs font-label text-label-sm text-primary hover:bg-light-surface-muted disabled:opacity-50"
                      >
                        <MaterialIcon name="key" className="text-label-md" />
                        <span>Reset Password</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {directoryStudents.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-xl text-center font-caption text-caption text-light-on-surface-muted"
                  >
                    Tidak ada data murid yang cocok dengan filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal: Create Pre-registered Student (Secondary Firebase App) */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary/45 p-lg backdrop-blur-[1px]"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="w-full max-w-md rounded-sheet bg-light-surface p-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-sm">
              <div>
                <h2 className="font-headline text-headline-md text-primary">
                  Buat Akun Murid Baru
                </h2>
                <p className="mt-xs font-caption text-caption text-light-on-surface-muted">
                  Menggunakan secondary Firebase App — sesi Admin tidak akan ter-logout. Murid wajib
                  ganti password saat login pertama.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-light-surface-muted text-primary"
              >
                <MaterialIcon name="close" className="text-title-md" />
              </button>
            </div>

            <form onSubmit={handleCreateStudent} className="mt-lg flex flex-col gap-md">
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">Nama Lengkap</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                  placeholder="Nama asli murid"
                  className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md focus:border-reader-terracotta focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">Email Login</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                  placeholder="murid@email.com"
                  className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md focus:border-reader-terracotta focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">Nomor WhatsApp</label>
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md focus:border-reader-terracotta focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">Kelas Awal</label>
                <select
                  value={newClassId}
                  onChange={(e) => setNewClassId(e.target.value as ClassId)}
                  className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md focus:border-reader-terracotta focus:outline-none"
                >
                  {CLASS_LIST.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-xs">
                <label className="font-label text-label-sm text-primary">
                  Default Password Awal (wajib diganti murid)
                </label>
                <input
                  type="text"
                  value={defaultPassword}
                  onChange={(e) => setDefaultPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full rounded-control border border-light-outline bg-light-surface-muted px-md py-sm font-mono text-body-md focus:border-reader-terracotta focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={creating}
                className="mt-xs w-full rounded-full bg-primary py-md font-label text-label-md text-on-primary transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {creating ? 'Membuat Akun...' : 'Buat Akun Murid Sekarang'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
