## 1. Informasi Proyek & Identitas Aplikasi
# 1.1 Identitas Produk
- **Nama Aplikasi:** Azrah Learning Space
- **Developer & Hak Cipta:** Developed by Azzam Khalifatulhaq (wajib tampil pada footer/halaman profil & tentang aplikasi).
- **Platform Target:** Web Application (Browser Desktop/Mobile) dan Android Mobile App (APK via Capacitor + Android Studio) dari satu *codebase* React.
- **Tech Stack:** React (Vite + Tailwind CSS), Capacitor (Android Build), Firebase Authentication (Email/Password), Cloud Firestore, Firebase Storage (opsional untuk lampiran ringan), dan integrasi link Google Drive.

# 1.2 Sistem Desain Wajib
- Seluruh antarmuka UI/UX **wajib** merujuk dan mengimplementasikan token warna, tipografi (`Plus Jakarta Sans` & `Fraunces`), *border-radius*, serta komponen dari file `design.md`.
- Adaptasi komponen `design.md` ke dalam konteks *Learning Management System*:
  - **Reader View (Mode Baca Terracotta/Espresso/Dark Bark):** Digunakan untuk membaca materi `.md` dan *prompt library* eksklusif akun Pro.
  - **Cards & Chips:** Digunakan untuk daftar kelas, jadwal pertemuan, dan filter status tugas.

---

## 2. Arsitektur Peran & Akses Platform
# 2.1 Pembagian Hak Akses
1. **Admin / Mentor (Web Browser Desktop - Master Dashboard):**
   - Akses penuh ke seluruh pengaturan sistem: ACC/Tolak pendaftaran baru, buat akun manual, mutasi/pindah kelas user, trigger reset password, kelola jadwal & *spoiler* sesi, kelola tugas harian & rekap nilai, serta **Modul Manajemen Membership Pro** yang terpisah.
2. **Admin / Mentor (APK Android - Mode Lapangan):**
   - Fokus pada operasional kelas tatap muka/online: melakukan presensi/absensi murid (reguler & kelas tambahan Pro) serta memantau dan memeriksa hasil pengumpulan tugas harian.
3. **User / Murid (Web Browser & APK Android - Identik):**
   - Fitur 100% sama baik diakses lewat browser maupun APK: login, wajib ganti password awal, cek jadwal & *spoiler* kelas, cek riwayat presensi & persentase kehadiran, kerjakan & kumpulkan tugas, lihat podium pengumpul tugas teman sekelas, notifikasi *in-app*, serta akses materi Pro / tombol upgrade Pro.

---

## 3. Spesifikasi Fitur & Logika Bisnis
# 3.1 Autentikasi & Manajemen Akun
- **Metode Login:** Eksklusif menggunakan **Email & Password** Firebase Auth (tanpa Google Sign-In).
- **Alur Invite Admin (Pre-created Account):**
  - Admin membuat akun murid baru via Web Dashboard dengan menginput email, biodata, kelas awal, dan *default password*.
  - Sistem menandai akun tersebut dengan flag `mustChangePassword: true`.
  - Saat murid login pertama kali, sistem memblokir akses ke dashboard dan memaksa murid membuat password baru. Setelah berhasil, `mustChangePassword` berubah menjadi `false` sehingga Admin tidak mengetahui password baru murid.
  - **Admin Trigger Reset Password:** Admin dapat menekan tombol "Reset Password" pada akun murid; sistem mengirim tautan reset / menyetel ulang status `mustChangePassword: true` sehingga murid wajib mengatur password baru saat login berikutnya.
- **Alur Pendaftaran Mandiri (Self-Registration):**
  - Calon murid mengisi form pendaftaran: Nama Asli Lengkap, Email, Password, Nomor Telepon/WhatsApp, dan Pilihan Kelas (`Kelas Pengusaha`, `Kelas Anak (SD)`, atau `Kelas SMP & SMA`).
  - Akun baru berstatus `approvalStatus: 'pending'` dan belum bisa mengakses fitur kelas hingga Admin menekan tombol **ACC** atau **Tolak** di Web Dashboard.
- **Manajemen Kelas & Mutasi:**
  - Terdapat 3 kategori kelas utama yang terisolasi datanya:
    1. `Kelas Pengusaha` (Dewasa / Pemilik Usaha)
    2. `Kelas Anak (SD)`
    3. `Kelas SMP & SMA`
  - Admin dapat memindahkan kelas murid kapan saja dari Web Dashboard (misalnya memindahkan murid dari `Kelas Anak (SD)` ke `Kelas SMP & SMA`).

# 3.2 Presensi (Absensi) & Statistik Kehadiran
- **Sesi Pertemuan:** Admin membuat sesi pertemuan baru untuk kelas tertentu (atau sesi khusus kelas tambahan Pro) dengan judul, tanggal, dan *spoiler*/ringkasan materi yang akan dipelajari.
- **Pencatatan Kehadiran:** Admin (via Web maupun APK) menandai status tiap murid pada sesi tersebut: `Hadir`, `Izin`, `Sakit`, atau `Alpha`.
- **Dashboard Murid:** Murid dapat melihat jadwal pertemuan mendatang beserta *spoiler* materinya, riwayat kehadiran pribadi, serta persentase kehadiran otomatis ($\frac{\text{Total Hadir}}{\text{Total Sesi Kelas}} \times 100\%$).

# 3.3 Tugas Harian, Rekapitulasi & Podium Kelas
- **Pembuatan & Pengumpulan Tugas:**
  - Tugas dibuat spesifik per kelas dan memiliki tenggat waktu (*deadline*) serta instruksi format pengumpulan (Teks/Copy-Paste Prompt, Link Google Drive/Karya, atau Upload Gambar/File).
  - Murid mengumpulkan tugas sesuai format yang diminta.
- **Rekapitulasi & Kerajinan (Admin):**
  - Admin dapat melihat daftar pengumpulan per tugas, memeriksa isi/lampiran tugas murid, serta melihat persentase kerajinan pengumpulan tugas tiap murid ($\frac{\text{Tugas Dikumpulkan}}{\text{Total Tugas Kelas}} \times 100\%$).
- **Social Feed & Podium Pengumpulan Tugas (Isolasi Per Kelas):**
  - Pada halaman detail tugas, murid hanya dapat melihat daftar teman **satu kelasnya** yang sudah mengumpulkan tugas (jika belum ada, tampil *empty state* yang rapi).
  - **Privasi Jawaban:** Murid **tidak dapat** membuka atau melihat isi jawaban/file tugas temannya—hanya tampil kartu status berisi Nama, Avatar, dan Waktu Pengumpulan.
  - **Sistem Podium Top 3:**
    - 3 murid tercepat yang mengumpulkan tugas mendapatkan badge peringkat **`1`**, **`2`**, dan **`3`**.
    - Khusus peringkat **`1`** dan **`2`**, tampil **ikon mahkota (crown)** di atas avatar mereka.
  - **Badge Visual Akun Pro:** Murid dengan status langganan **Pro aktif** memiliki **garis tepi pelangi warna-warni (*rainbow gradient outline*)** di sekeliling avatar mereka pada kartu pengumpulan tugas.

# 3.4 Modul Terpisah: Membership Pro vs Free
- **Pemisahan Modul:** Halaman pengelolaan status Pro berada pada menu/rute terpisah (`Admin > Pro Membership Manager`) yang berdiri sendiri dari manajemen profil dan kelas reguler.
- **Keuntungan Akun Pro:**
  1. Akses membaca dan menyalin file `.md` dan *private prompt* yang dibagikan Admin (menggunakan tampilan *Editorial Reader* dari `design.md`).
  2. Akses menonton video rekaman kelas sebelumnya (terintegrasi via embed/link Google Drive).
  3. Akses jadwal, *spoiler*, dan pencatatan presensi untuk **Kelas Tambahan Khusus Pro**.
  4. Efek *rainbow outline* pada avatar saat mengumpulkan tugas.
- **Alur Pembelian & Aktivasi Manual:**
  - Pada akun Free, materi Pro dan fitur eksklusif tampil dalam keadaan terkunci (*locked state*).
  - Saat murid menekan tombol **"Upgrade ke Pro"** atau mengklik konten terkunci, muncul modal informasi paket (**Trial 7 Hari** dan **Paket 1 Bulan**) disertai tombol **"Hubungi Admin via WhatsApp"**.
  - Tombol WhatsApp mengarahkan ke nomor Admin dengan pesan otomatis terisi: *"Halo Kak Azzam, saya [Nama Asli] dari [Nama Kelas] ingin aktivasi akun Pro Azrah Learning Space."*
- **Kontrol Masa Aktif oleh Admin:**
  - Di modul Pro Manager, Admin dapat memilih user lalu menekan **"Mulai Pro"** dengan pilihan durasi: **Trial (7 Hari)** atau **Reguler (30 Hari / 1 Bulan)**.
  - *Timer* masa aktif langsung berjalan sejak tombol ditekan (`proStartedAt` hingga `proExpiresAt`).
  - **Auto-Expired:** Jika waktu saat ini melewati `proExpiresAt`, sistem otomatis mengembalikan status user ke `Free` dan mengunci kembali seluruh materi Pro.
  - **Lepas Paksa (Revoke):** Admin memiliki tombol **"Lepas Paksa Pro"** untuk mencabut status Pro sewaktu-waktu (misal kasus DO/pelanggaran).

# 3.5 Sistem Notifikasi In-App (MVP)
- Tersedia ikon lonceng notifikasi di header dashboard murid dengan indikator jumlah belum dibaca (*unread badge*).
- Notifikasi otomatis/manual muncul di dalam dashboard aplikasi untuk: pengingat tugas baru/mendekati *deadline*, jadwal kelas & *spoiler* baru, status ACC pendaftaran, serta aktivasi/berakhirnya masa langganan Pro.

---

## 4. Skema Database Cloud Firestore
# 4.1 Koleksi Utama
- **`users/{uid}`**:
  - `uid`, `email`, `fullName`, `phone`, `classId` (`pengusaha` | `anak_sd` | `smp_sma`), `role` (`admin` | `student`), `approvalStatus` (`pending` | `approved` | `rejected`), `mustChangePassword` (boolean), `avatarUrl`, `createdAt`.
- **`pro_memberships/{uid}`** *(Terpisah secara modular)*:
  - `uid`, `isPro` (boolean), `planType` (`trial_7d` | `monthly_30d` | `none`), `proStartedAt` (timestamp), `proExpiresAt` (timestamp), `updatedByAdminAt` (timestamp).
- **`classes/{classId}`**:
  - `id`, `name` (`Kelas Pengusaha`, `Kelas Anak (SD)`, `Kelas SMP & SMA`), `description`.
- **`sessions/{sessionId}`**:
  - `classId`, `title`, `spoilerText`, `sessionDate`, `isProOnly` (boolean), `createdAt`.
- **`attendances/{attendanceId}`**:
  - `sessionId`, `classId`, `uid`, `status` (`hadir` | `izin` | `sakit` | `alpha`), `recordedAt`.
- **`assignments/{assignmentId}`**:
  - `classId`, `title`, `description`, `submissionType` (`text` | `link` | `file`), `deadline`, `createdAt`.
- **`submissions/{submissionId}`**:
  - `assignmentId`, `classId`, `uid`, `studentName`, `isProSnapshot` (boolean), `content` (teks/link/URL lampiran), `submittedAt` (serverTimestamp untuk penentuan peringkat 1, 2, 3 secara akurat).
- **`pro_materials/{materialId}`**:
  - `title`, `category` (`markdown_prompt` | `drive_video`), `targetClassId` (`all` atau spesifik kelas), `markdownContent` (string untuk reader), `driveEmbedUrl` (string), `createdAt`.
- **`notifications/{notifId}`**:
  - `targetUid` (atau `targetClassId`), `title`, `message`, `type` (`task` | `schedule` | `pro` | `system`), `isReadBy` (array of uid), `createdAt`.