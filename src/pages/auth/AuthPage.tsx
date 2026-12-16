import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { CopyrightFooter } from '../../components/common/CopyrightFooter';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { CLASS_LIST } from '../../constants/classes';
import { MAJOR_LIST, getMajorName, isMajorId } from '../../constants/majors';
import { useToast } from '../../contexts/ToastContext';
import { isNativeMobileApp } from '../../lib/platform';
import {
  loginWithEmail,
  mapFirebaseAuthError,
  requestSelfPasswordReset,
  selfRegisterStudent,
} from '../../services/authService';
import type { ClassId, MajorId } from '../../types';

export function AuthPage() {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const isNative = isNativeMobileApp();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const paramJurusan = searchParams.get('jurusan');
  const initialMajor: MajorId | '' = isMajorId(paramJurusan) ? paramJurusan : '';

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [classId, setClassId] = useState<ClassId>('pengusaha');
  const [majorId, setMajorId] = useState<MajorId | ''>(initialMajor);
  const [prefilledMajor, setPrefilledMajor] = useState<MajorId | null>(
    initialMajor ? initialMajor : null
  );

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode === 'register' || paramMode === 'login') {
      setMode(paramMode);
    }
    const nextJurusan = searchParams.get('jurusan');
    if (isMajorId(nextJurusan)) {
      setMajorId(nextJurusan);
      setPrefilledMajor(nextJurusan);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      showToast('Mohon lengkapi email dan password terlebih dahulu.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
        showToast('Berhasil masuk ke Azrah Learning Space!', 'success');
      } else {
        if (!fullName.trim() || !phone.trim()) {
          showToast('Nama lengkap dan nomor WhatsApp wajib diisi.', 'error');
          setSubmitting(false);
          return;
        }
        if (password.length < 6) {
          showToast('Password minimal 6 karakter.', 'error');
          setSubmitting(false);
          return;
        }
        await selfRegisterStudent({
          fullName,
          email,
          password,
          phone,
          classId,
          majorId: majorId || null,
        });
        showToast('Pendaftaran terkirim! Menunggu persetujuan (ACC) Admin.', 'success');
      }
    } catch (err) {
      showToast(mapFirebaseAuthError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      showToast('Masukkan alamat email terlebih dahulu untuk reset password.', 'info');
      return;
    }
    setResetLoading(true);
    try {
      await requestSelfPasswordReset(email);
      showToast('Tautan reset password telah dikirim ke email kamu.', 'success');
    } catch (err) {
      showToast(mapFirebaseAuthError(err), 'error');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface font-body antialiased">
      {/* =====================================================================
          MOBILE & ANDROID APK LAYOUT (Matches Stitch authpage_masuk_daftar.html)
      ====================================================================== */}
      <div
        className={clsx(
          'relative mx-auto flex min-h-screen max-w-md flex-col justify-between overflow-hidden bg-light-surface',
          !isNative && 'lg:hidden'
        )}
      >
        {/* Curved Deep Lavender & Indigo Hero Header */}
        <header className="pt-safe relative flex flex-col items-center bg-gradient-to-br from-reader-terracotta to-reader-espresso px-screen-x pt-xl pb-16 text-center text-on-reader-terracotta">
          {/* Subtle organic wave overlay */}
          <svg
            viewBox="0 0 390 48"
            preserveAspectRatio="none"
            className="pointer-events-none absolute bottom-0 left-0 h-10 w-full"
            aria-hidden="true"
          >
            <path
              d="M0,24 C95,48 210,0 390,28 L390,48 L0,48 Z"
              className="text-light-surface"
              fill="currentColor"
            />
          </svg>

          {!isNative && (
            <Link
              to="/"
              className="relative z-10 mb-sm inline-flex items-center gap-xs self-start rounded-full bg-light-surface/15 px-md py-xs font-label text-label-sm text-on-reader-terracotta transition-colors hover:bg-light-surface/25"
            >
              <MaterialIcon name="arrow_back" className="text-label-md" />
              <span>Beranda</span>
            </Link>
          )}

          <div className="relative z-10 flex flex-col items-center gap-sm pt-md">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-light-surface/15">
              <MaterialIcon
                name="auto_stories"
                filled
                className="text-brand-title text-on-reader-terracotta"
              />
            </div>
            <h1 className="font-title text-brand-title text-on-reader-terracotta">
              {mode === 'login' ? 'Selamat Datang' : 'Daftar Murid Baru'}
            </h1>
            <p className="font-label text-label-sm text-reader-text-secondary">
              {mode === 'login'
                ? 'Masuk ke Azrah Learning Space'
                : 'Pilih kelasmu & mulai belajar'}
            </p>
          </div>
        </header>

        {/* Main White Sheet Body */}
        <main className="flex flex-1 flex-col justify-between gap-lg bg-light-surface px-screen-x pt-md pb-lg">
          {mode === 'login' ? (
            <section aria-label="Masuk Akun" className="flex flex-col gap-lg">
              <form onSubmit={handleSubmit} className="flex flex-col gap-md">
                <div className="relative flex items-center">
                  <MaterialIcon
                    name="person"
                    className="pointer-events-none absolute left-md text-title-md text-reader-terracotta"
                  />
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-label="Alamat Email"
                    placeholder="Alamat Email"
                    className="w-full rounded-control border border-light-outline bg-light-surface py-md pr-md pl-11 font-body text-body-md text-light-on-surface shadow-sm placeholder:text-light-on-surface-muted focus:border-reader-terracotta focus:ring-1 focus:ring-reader-terracotta focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-sm">
                  <div className="relative flex items-center">
                    <MaterialIcon
                      name="lock"
                      className="pointer-events-none absolute left-md text-title-md text-reader-terracotta"
                    />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      aria-label="Password"
                      placeholder="Password"
                      className="w-full rounded-control border border-light-outline bg-light-surface py-md pr-11 pl-11 font-body text-body-md text-light-on-surface shadow-sm placeholder:text-light-on-surface-muted focus:border-reader-terracotta focus:ring-1 focus:ring-reader-terracotta focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label="Tampilkan atau sembunyikan password"
                      onClick={() => setShowPassword((p) => !p)}
                      className="absolute top-1/2 right-sm -translate-y-1/2 p-xs text-light-on-surface-muted hover:text-light-on-surface"
                    >
                      <MaterialIcon
                        name={showPassword ? 'visibility_off' : 'visibility'}
                        className="text-title-md"
                      />
                    </button>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={resetLoading}
                      onClick={handleForgotPassword}
                      className="font-label text-label-sm text-reader-terracotta hover:underline disabled:opacity-50"
                    >
                      {resetLoading ? 'Mengirim...' : 'Lupa password?'}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-xs w-full rounded-control bg-reader-terracotta px-lg py-md font-label text-label-md text-on-reader-terracotta shadow-sm transition-transform duration-state-change ease-state-change hover:opacity-95 active:scale-95 disabled:opacity-60"
                >
                  {submitting ? 'Memproses...' : 'Masuk ke Ruang Belajar'}
                </button>
              </form>

              <div className="flex items-center justify-center gap-xs pt-md">
                <span className="font-label text-label-sm text-light-on-surface-muted">
                  Belum punya akun?
                </span>
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="font-label text-label-sm text-reader-terracotta hover:underline"
                >
                  Daftar Murid Baru
                </button>
              </div>
            </section>
          ) : (
            <section aria-label="Daftar Murid Baru" className="flex flex-col gap-md">
              <form onSubmit={handleSubmit} className="flex flex-col gap-md">
                <div className="flex flex-col gap-xs">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Nama Asli Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Raisa Putri"
                    className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-muted focus:border-reader-terracotta focus:ring-1 focus:ring-reader-terracotta focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-xs">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Nomor Telepon / WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="081234567890"
                    className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-muted focus:border-reader-terracotta focus:ring-1 focus:ring-reader-terracotta focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-xs">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Pilihan Kelas
                  </span>
                  <div className="grid grid-cols-1 gap-sm">
                    {CLASS_LIST.map((cls) => {
                      const active = classId === cls.id;
                      return (
                        <label
                          key={cls.id}
                          className={clsx(
                            'flex cursor-pointer items-start gap-md rounded-card border p-md transition-colors',
                            active
                              ? 'border-reader-terracotta bg-light-surface-muted/60'
                              : 'border-light-outline bg-light-surface'
                          )}
                        >
                          <input
                            type="radio"
                            name="kelas-mobile"
                            value={cls.id}
                            checked={active}
                            onChange={() => setClassId(cls.id)}
                            className="mt-xs accent-reader-terracotta"
                          />
                          <div className="flex flex-col">
                            <span className="font-label text-label-md text-light-on-surface">
                              {cls.name}
                            </span>
                            <span className="font-caption text-caption text-light-on-surface-muted">
                              {cls.description}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-xs">
                  <div className="flex items-center justify-between gap-xs">
                    <span className="font-label text-label-sm text-light-on-surface">
                      Pilihan Jurusan / Role
                    </span>
                    {prefilledMajor && majorId === prefilledMajor && (
                      <span className="rounded-full bg-accent-amber/35 px-sm py-0.5 font-caption text-caption text-primary">
                        Terisi otomatis • bisa diganti
                      </span>
                    )}
                  </div>
                  <select
                    aria-label="Pilihan Jurusan"
                    value={majorId}
                    onChange={(e) => setMajorId((e.target.value as MajorId) || '')}
                    className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface focus:border-reader-terracotta focus:ring-1 focus:ring-reader-terracotta focus:outline-none"
                  >
                    <option value="">Pilih jurusan belajar (opsional)</option>
                    {MAJOR_LIST.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} — {m.tagline}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-xs">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Alamat Email
                  </label>
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-muted focus:border-reader-terracotta focus:ring-1 focus:ring-reader-terracotta focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-xs">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Password (min. 6 karakter)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      minLength={6}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Buat password akun"
                      className="w-full rounded-control border border-light-outline bg-light-surface py-sm pr-11 pl-md font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-muted focus:border-reader-terracotta focus:ring-1 focus:ring-reader-terracotta focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label="Tampilkan atau sembunyikan password"
                      onClick={() => setShowPassword((p) => !p)}
                      className="absolute top-1/2 right-sm -translate-y-1/2 p-xs text-light-on-surface-muted hover:text-light-on-surface"
                    >
                      <MaterialIcon
                        name={showPassword ? 'visibility_off' : 'visibility'}
                        className="text-title-md"
                      />
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-sm w-full rounded-control bg-reader-terracotta px-lg py-md font-label text-label-md text-on-reader-terracotta shadow-sm transition-transform duration-state-change ease-state-change hover:opacity-95 active:scale-95 disabled:opacity-60"
                >
                  {submitting ? 'Mengirim Pendaftaran...' : 'Kirim Pendaftaran'}
                </button>
              </form>

              <div className="flex items-center justify-center gap-xs pt-sm">
                <span className="font-label text-label-sm text-light-on-surface-muted">
                  Sudah punya akun?
                </span>
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="font-label text-label-sm text-reader-terracotta hover:underline"
                >
                  Masuk Akun
                </button>
              </div>
            </section>
          )}
        </main>

        {/* Footer Hak Cipta */}
        <footer className="pb-safe border-t border-light-outline px-screen-x py-lg text-center">
          <CopyrightFooter className="py-0" />
        </footer>
      </div>

      {/* =====================================================================
          DESKTOP WEB LAYOUT (Matches Stitch masuk_daftar_desktop_azrah_store.html)
      ====================================================================== */}
      {!isNative && (
        <div className="hidden min-h-screen grid-cols-12 bg-light-surface lg:grid">
          {/* Left Editorial Brand Column */}
          <aside className="col-span-5 flex flex-col justify-between gap-xl bg-reader-terracotta p-xl text-on-reader-terracotta">
            <div className="flex items-center justify-between">
              <Link
                to="/"
                className="inline-flex items-center gap-sm transition-opacity duration-state-change hover:opacity-90"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-amber font-display text-label-md text-primary">
                  A
                </span>
                <div className="flex flex-col">
                  <span className="font-title text-title-md text-on-reader-terracotta">
                    Azrah Store
                  </span>
                  <span className="font-caption text-caption text-on-reader-terracotta">
                    Learning Space
                  </span>
                </div>
              </Link>
              <Link
                to="/"
                className="inline-flex items-center gap-xs font-label text-label-sm text-on-reader-terracotta hover:underline"
              >
                <MaterialIcon name="arrow_back" className="text-label-md" />
                <span>Beranda</span>
              </Link>
            </div>

            <div className="flex flex-col gap-lg">
              <div className="overflow-hidden rounded-sheet border border-light-surface/20 bg-reader-espresso">
                <img
                  src="/stitch-assets/onboarding_apk_3_slide_azrah_learning_space_img_1.png"
                  alt="Suasana belajar Azrah Learning Space"
                  className="h-56 w-full object-cover"
                />
              </div>

              <div className="flex flex-col gap-sm">
                <h1 className="font-headline text-headline-lg text-balance text-on-reader-terracotta">
                  Ruang Belajar AI Praktis untuk Semua Jenjang
                </h1>
                <p className="font-body text-body-md text-pretty text-reader-text-secondary">
                  Masuk dengan akun email terdaftar untuk mengakses materi, sesi mentoring, dan
                  proyek karya di kelas pilihanmu.
                </p>
              </div>

              <div className="flex flex-wrap gap-sm">
                {CLASS_LIST.map((cls) => (
                  <span
                    key={cls.id}
                    className="rounded-full bg-reader-espresso px-md py-xs font-caption text-caption text-on-reader-espresso"
                  >
                    {cls.name}
                  </span>
                ))}
              </div>
            </div>

            <p className="font-caption text-caption text-on-reader-terracotta">
              Azrah Learning Space • Developed by Azzam Khalifatulhaq
            </p>
          </aside>

          {/* Right Auth Form Column */}
          <main className="col-span-7 flex flex-col items-center justify-center bg-light-surface p-xl">
            <div className="flex w-full max-w-md flex-col gap-lg">
              {/* Segmented Tab Switcher */}
              <div
                className="grid grid-cols-2 rounded-full border border-light-outline bg-light-surface-muted p-xs"
                role="tablist"
                aria-label="Mode autentikasi"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => setMode('login')}
                  className={clsx(
                    'rounded-full px-md py-sm font-label text-label-md transition-colors duration-state-change',
                    mode === 'login'
                      ? 'bg-primary text-on-primary'
                      : 'text-light-on-surface-muted hover:text-primary'
                  )}
                >
                  Masuk Akun
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => setMode('register')}
                  className={clsx(
                    'rounded-full px-md py-sm font-label text-label-md transition-colors duration-state-change',
                    mode === 'register'
                      ? 'bg-primary text-on-primary'
                      : 'text-light-on-surface-muted hover:text-primary'
                  )}
                >
                  Daftar Baru
                </button>
              </div>

              {mode === 'login' ? (
                <section aria-label="Masuk Akun" className="flex flex-col gap-lg">
                  <div className="flex flex-col gap-xs">
                    <h2 className="font-headline text-headline-lg text-primary">
                      Selamat Datang Kembali
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-muted">
                      Masuk menggunakan email dan password akun Azrah Learning Space.
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="flex flex-col gap-md">
                    <div className="flex flex-col gap-xs">
                      <div className="flex items-center justify-between gap-xs">
                        <label className="font-label text-label-sm text-light-on-surface">
                          Pilihan Jurusan / Role
                        </label>
                        {prefilledMajor && majorId === prefilledMajor && (
                          <span className="rounded-full bg-accent-amber/35 px-sm py-0.5 font-caption text-caption text-primary">
                            Terisi otomatis: {getMajorName(prefilledMajor)} (bisa diganti)
                          </span>
                        )}
                      </div>
                      <select
                        value={majorId}
                        onChange={(e) => setMajorId((e.target.value as MajorId) || '')}
                        className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface focus:border-reader-terracotta focus:ring-1 focus:ring-reader-terracotta focus:outline-none"
                      >
                        <option value="">Pilih jurusan belajar (opsional)</option>
                        {MAJOR_LIST.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} — {m.tagline}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-xs">
                      <label className="font-label text-label-sm text-light-on-surface">
                        Alamat Email
                      </label>
                      <div className="relative flex items-center">
                        <MaterialIcon
                          name="mail"
                          className="pointer-events-none absolute left-md text-title-md text-reader-terracotta"
                        />
                        <input
                          type="email"
                          autoComplete="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="nama@email.com"
                          className="w-full rounded-control border border-light-outline bg-light-surface py-md pr-md pl-11 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-muted focus:border-reader-terracotta focus:ring-1 focus:ring-reader-terracotta focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-xs">
                      <div className="flex items-center justify-between">
                        <label className="font-label text-label-sm text-light-on-surface">
                          Password
                        </label>
                        <button
                          type="button"
                          disabled={resetLoading}
                          onClick={handleForgotPassword}
                          className="font-label text-label-sm text-reader-terracotta hover:underline disabled:opacity-50"
                        >
                          {resetLoading ? 'Mengirim...' : 'Lupa password?'}
                        </button>
                      </div>
                      <div className="relative flex items-center">
                        <MaterialIcon
                          name="lock"
                          className="pointer-events-none absolute left-md text-title-md text-reader-terracotta"
                        />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Masukkan password"
                          className="w-full rounded-control border border-light-outline bg-light-surface py-md pr-11 pl-11 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-muted focus:border-reader-terracotta focus:ring-1 focus:ring-reader-terracotta focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label="Tampilkan atau sembunyikan password"
                          onClick={() => setShowPassword((p) => !p)}
                          className="absolute top-1/2 right-sm -translate-y-1/2 p-xs text-light-on-surface-muted hover:text-primary"
                        >
                          <MaterialIcon
                            name={showPassword ? 'visibility_off' : 'visibility'}
                            className="text-title-md"
                          />
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-xs inline-flex w-full items-center justify-center gap-xs rounded-full bg-primary px-xl py-md font-label text-label-md text-on-primary transition-opacity duration-state-change hover:opacity-90 disabled:opacity-60"
                    >
                      <span>{submitting ? 'Memproses...' : 'Masuk ke Ruang Belajar'}</span>
                      {!submitting && <MaterialIcon name="arrow_forward" className="text-title-md" />}
                    </button>
                  </form>

                  <div className="flex items-center justify-between gap-md rounded-card border border-light-outline bg-light-surface-muted p-md">
                    <div className="flex flex-col gap-xs">
                      <span className="font-label text-label-sm text-primary">
                        Akses Mentor &amp; Admin
                      </span>
                      <span className="font-caption text-caption text-light-on-surface-muted">
                        Login dengan akun Admin untuk membuka Dashboard Master di Desktop.
                      </span>
                    </div>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-pastel-lilac/40 text-primary">
                      <MaterialIcon name="admin_panel_settings" className="text-title-md" />
                    </span>
                  </div>
                </section>
              ) : (
                <section aria-label="Daftar Peserta Baru" className="flex flex-col gap-md">
                  <div className="flex flex-col gap-xs">
                    <h2 className="font-headline text-headline-lg text-primary">
                      Daftar Peserta Baru
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-muted">
                      Pilih kelas sesuai jenjangmu. Akun akan aktif setelah disetujui admin.
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="flex flex-col gap-md">
                    <div className="grid grid-cols-1 gap-md sm:grid-cols-2">
                      <div className="flex flex-col gap-xs">
                        <label className="font-label text-label-sm text-light-on-surface">
                          Nama Lengkap
                        </label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Contoh: Nadia Kusuma"
                          className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-muted focus:border-reader-terracotta focus:ring-1 focus:ring-reader-terracotta focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-col gap-xs">
                        <label className="font-label text-label-sm text-light-on-surface">
                          Nomor WhatsApp
                        </label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="081234567890"
                          className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-muted focus:border-reader-terracotta focus:ring-1 focus:ring-reader-terracotta focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-xs">
                      <label className="font-label text-label-sm text-light-on-surface">
                        Pilihan Kelas
                      </label>
                      <select
                        value={classId}
                        onChange={(e) => setClassId(e.target.value as ClassId)}
                        className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface focus:border-reader-terracotta focus:ring-1 focus:ring-reader-terracotta focus:outline-none"
                      >
                        {CLASS_LIST.map((cls) => (
                          <option key={cls.id} value={cls.id}>
                            {cls.name} — {cls.description}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-xs">
                      <div className="flex items-center justify-between gap-xs">
                        <label className="font-label text-label-sm text-light-on-surface">
                          Pilihan Jurusan / Role
                        </label>
                        {prefilledMajor && majorId === prefilledMajor && (
                          <span className="rounded-full bg-accent-amber/35 px-sm py-0.5 font-caption text-caption text-primary">
                            Terisi otomatis: {getMajorName(prefilledMajor)} (bisa diganti)
                          </span>
                        )}
                      </div>
                      <select
                        value={majorId}
                        onChange={(e) => setMajorId((e.target.value as MajorId) || '')}
                        className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface focus:border-reader-terracotta focus:ring-1 focus:ring-reader-terracotta focus:outline-none"
                      >
                        <option value="">Pilih jurusan belajar (opsional)</option>
                        {MAJOR_LIST.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} — {m.tagline}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-xs">
                      <label className="font-label text-label-sm text-light-on-surface">
                        Alamat Email
                      </label>
                      <input
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nama@email.com"
                        className="w-full rounded-control border border-light-outline bg-light-surface px-md py-sm font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-muted focus:border-reader-terracotta focus:ring-1 focus:ring-reader-terracotta focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-col gap-xs">
                      <label className="font-label text-label-sm text-light-on-surface">
                        Buat Password (min. 6 karakter)
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          minLength={6}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimal 6 karakter"
                          className="w-full rounded-control border border-light-outline bg-light-surface py-sm pr-11 pl-md font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-muted focus:border-reader-terracotta focus:ring-1 focus:ring-reader-terracotta focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label="Tampilkan atau sembunyikan password"
                          onClick={() => setShowPassword((p) => !p)}
                          className="absolute top-1/2 right-sm -translate-y-1/2 p-xs text-light-on-surface-muted hover:text-primary"
                        >
                          <MaterialIcon
                            name={showPassword ? 'visibility_off' : 'visibility'}
                            className="text-title-md"
                          />
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-xs inline-flex w-full items-center justify-center gap-xs rounded-full bg-primary px-xl py-md font-label text-label-md text-on-primary transition-opacity duration-state-change hover:opacity-90 disabled:opacity-60"
                    >
                      <span>
                        {submitting ? 'Mengirim Pendaftaran...' : 'Daftar & Tunggu Persetujuan'}
                      </span>
                      {!submitting && <MaterialIcon name="arrow_forward" className="text-title-md" />}
                    </button>
                  </form>
                </section>
              )}
            </div>
          </main>
        </div>
      )}
    </div>
  );
}
