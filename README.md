# Azrah Learning Space

> **Azrah Learning Space • Developed by Azzam Khalifatulhaq**

Aplikasi Learning Management System (LMS) & mentoring terkurasi berbasis **React + Vite + TypeScript + Tailwind CSS + Capacitor (Android APK)** dan **Firebase (Authentication, Cloud Firestore, Storage)**.

## Fitur Utama

- **Desain Warm Editorial (`design.md`):** Tipografi `Plus Jakarta Sans` & `Fraunces` (Drop Cap), palet warna bumi (*Terracotta `#7A5548`*, *Espresso `#5B3D33`*, *Dark Bark `#3D2821`*, *Sage `#489B63`*, *Amber `#F4A938`*), serta **Editorial Reader View** lengkap dengan tema kertas, slider kecerahan, stepper ukuran font, dan perataan teks untuk membaca materi `.md` & *private prompt* akun Pro.
- **Autentikasi Email/Password Eksklusif (`PRD.md`):**
  - *Self-Registration* masuk berstatus `pending` hingga disetujui (ACC) oleh Admin.
  - Pembuatan akun oleh Admin memakai *secondary Firebase App instance* sehingga sesi Admin tidak ter-logout, dengan flag `mustChangePassword: true` yang memaksa murid mengganti password awal sebelum masuk dashboard.
  - Fitur *Reset Password* dari Admin (email reset + wajib ganti password).
- **Pemisahan Platform Admin (`Capacitor.isNativePlatform()`):**
  - **Web Browser Desktop (Admin):** Master Dashboard penuh (Ringkasan, ACC & Mutasi Murid, Sesi & Presensi, Tugas & Rekap Kerajinan, dan **Pro Membership Manager** terpisah).
  - **Android APK (Admin):** Mode **Mentoring Lapangan** ringkas khusus Input Presensi Sesi & Review Tugas Murid, dengan arahan akses Master Setting melalui Web Desktop.
  - **Murid (Web & APK):** Antarmuka dan fitur 100% identik di browser maupun Android APK.
- **Isolasi Kelas & Podium Top 3:**
  - Terisolasi pada 3 kelas: `Kelas Pengusaha`, `Kelas Anak (SD)`, dan `Kelas SMP & SMA`.
  - Podium pengumpulan tugas menampilkan badge peringkat `1`, `2`, `3`, ikon Mahkota (*Crown*) pada peringkat `1` & `2`, dan *rainbow gradient ring* pada avatar akun Pro aktif — tanpa membocorkan isi jawaban teman sekelas (dipisahkan di koleksi `podium_entries` yang diawasi `firestore.rules`).
- **Modul Pro Terpisah (`pro_memberships`):**
  - Kontrol "Mulai Pro" (Trial 7 Hari / 1 Bulan) dengan auto-expired (`proExpiresAt < now`) serta tombol "Lepas Paksa Pro".
  - Murid Free melihat status terkunci dan modal paket dengan redirect WhatsApp otomatis ke Admin.

## Konfigurasi Proyek Firebase

Proyek terhubung ke Firebase Project **`azrahstore-learning-space`** (`com.azrahstore.learningspace`). Rules dan composite indexes telah di-deploy melalui `firestore.rules` dan `firestore.indexes.json`.

### Setup Akun Admin Pertama

1. Buka [Firebase Console](https://console.firebase.google.com/project/azrahstore-learning-space/authentication/providers) dan pastikan provider **Email/Password** dalam keadaan aktif.
2. Buat akun email/password Admin pada menu **Authentication > Users** dan salin `User UID`-nya.
3. Pada **Cloud Firestore**, buat dokumen `users/{ADMIN_UID}` dengan field:
   ```json
   {
     "uid": "<ADMIN_UID>",
     "email": "admin@azrah.id",
     "fullName": "Azzam Khalifatulhaq",
     "phone": "628xxxxxxxxxx",
     "classId": "pengusaha",
     "role": "admin",
     "approvalStatus": "approved",
     "mustChangePassword": false
   }
   ```
4. Login menggunakan akun tersebut pada Web Browser Desktop untuk mulai mengelola murid, jadwal, tugas, dan membership Pro.

## Menjalankan Aplikasi

```bash
# Development server (Web)
npm run dev

# Build produksi Web
npm run build

# Sinkronisasi ke proyek Android (Capacitor)
npm run cap:sync

# Buka proyek Android di Android Studio untuk build APK
npm run cap:open

# Deploy ulang Firestore Rules & Indexes
npm run firebase:deploy:rules
```
