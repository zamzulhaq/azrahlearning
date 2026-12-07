# Design System Specification: Kidory (Warm Editorial & Storytelling UI)

## 1. Design Philosophy & Aesthetic Direction
- **Core Theme:** Warm Editorial Playfulness — ramah, organik, nyaman untuk sesi baca durasi panjang, dan bebas dari elemen 3D yang berlebihan.
- **Visual Character:** Sudut melengkung lembut (*soft pill & squircle geometry*), ilustrasi bergaya *hand-drawn storybook*, dan palet warna bumi (*earthy terracotta & sage*).
- **Target Experience:** *Distraction-free reading* dengan kontrol tipografi dan audio yang mudah dijangkau dengan satu ibu jari (*thumb-zone friendly*).

---

## 2. Color Tokens

### Brand & Accent Colors
| Token Name | Hex | Usage |
| :--- | :--- | :--- |
| `--color-brand-primary` | `#242120` | Judul utama, tombol aksi primer (Audio/Text toggle aktif), teks kontras tinggi |
| `--color-accent-sage` | `#489B63` | Aksen dekoratif organik, highlight alam/cerita, status positif |
| `--color-accent-amber` | `#F4A938` | Highlight kartu ilustrasi & badge penulis |
| `--color-accent-sky` | `#3B93C6` | Aksen ilustrasi langit/air |

### Surface & Background Colors
| Token Name | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-canvas-light` | `#FFFFFF` | Latar belakang utama halaman eksplorasi (Home) & bottom sheet |
| `--bg-surface-muted` | `#F2F1F0` | Background chip non-aktif, tombol stepper (`-` / `+`), input kontrol |
| `--bg-reader-terracotta` | `#7A5548` | Latar belakang layar detail buku & mode baca *Warm Earth* (Adjusted for WCAG AA) |
| `--bg-reader-espresso` | `#5B3D33` | Opsi tema baca *Medium Roast* |
| `--bg-reader-dark-bark` | `#3D2821` | Opsi tema baca *Deep Night* |

### Text & Icon Colors
| Token Name | Hex | Usage |
| :--- | :--- | :--- |
| `--text-primary-light` | `#1E1C1B` | Judul section, nama buku, label navigasi aktif |
| `--text-secondary-light` | `#8E8A87` | Subjudul (jumlah episode), label navigasi non-aktif |
| `--text-primary-dark` | `#FDFBF9` | Judul buku & teks paragraf pada mode baca gelap/terakota |
| `--text-secondary-dark` | `#DFD3CE` | Metadata bacaan (1.2M Read, 2K Loved), nama penulis |

---

## 3. Typography System

- **Font Family Utama:** `'Plus Jakarta Sans'`, `'Inter'`, sans-serif (geometris, ramah, keterbacaan tinggi).
- **Font Family Editorial (Opsional untuk Drop Cap / Judul Cerita):** `'Fraunces'` atau `'Lora'`, serif.

| Role | Size | Weight | Line Height | Letter Spacing |
| :--- | :--- | :--- | :--- | :--- |
| **App Brand Title (`Kidory`)** | `28px` | `700 (Bold)` | `1.2` | `-0.02em` |
| **Book Detail Headline** | `24px` | `700 (Bold)` | `1.25` | `-0.01em` |
| **Chapter Heading** | `20px` | `700 (Bold)` | `1.3` | `0em` |
| **Section Heading** | `16px` | `700 (Bold)` | `1.35` | `0em` |
| **Reader Body Copy (Default)** | `16px`–`24px` | `400 (Regular)` | `1.65` | `0.01em` |
| **Drop Cap (First Letter)** | `44px` | `600 (SemiBold)` | `1.0` | `0em` |
| **Card Title** | `13px` | `700 (Bold)` | `1.3` | `0em` |
| **Chip & Caption** | `12px` | `500 (Medium)` | `1.4` | `0.01em` |

---

## 4. Spacing, Grid & Border Radius

- **Screen Padding Horizontal:** `20px`
- **Section Vertical Gap:** `24px`
- **Card Grid Gap:** `14px`
- **Border Radius Scale:**
  - `--radius-screen`: `32px` (Frame perangkat / modal penuh)
  - `--radius-sheet`: `28px` (Bottom sheet pengaturan teks)
  - `--radius-card`: `20px` (Thumbnail e-book & swatch tema baca)
  - `--radius-control`: `12px` (Tombol `-` / `+` ukuran font)
  - `--radius-pill`: `9999px` (Filter chips, segmented toggle, avatar penulis)

---

## 5. Core Component Specifications

### A. E-Book Recommendation Card
- **Layout:** Vertical stack (`Image Thumbnail` -> `Title` -> `Episode Count`).
- **Thumbnail:** Rasio `1:1` atau `4:4.5`, sudut `20px`, ilustrasi *full-bleed*.
- **Typography:** Judul `13px Bold` warna `#1E1C1B` (max 1 baris, truncate ellipsis), subjudul `11px Regular` warna `#8E8A87`.

### B. Author Avatar Item
- **Avatar Container:** Lingkaran `56px x 56px` dengan warna latar belakang solid kontras (`#59A5D8`, `#52B788`, `#F4A261`, `#E76F51`) dan ilustrasi karakter di tengah.
- **Label:** `12px SemiBold` rata tengah, jarak atas `8px`.

### C. Filter & Tag Chips
- **Light Mode (Home):**
  - *Active:* Background `#242120`, Text `#FFFFFF`, Padding `8px 18px`, Radius `9999px`.
  - *Inactive:* Background `#F2F1F0`, Text `#7A7572`, Padding `8px 18px`, Radius `9999px`.
- **Dark/Terracotta Mode (Book Detail):**
  - Background `rgba(36, 33, 32, 0.45)`, Text `#FDFBF9`, Padding `6px 14px`, Radius `9999px`.

### D. Segmented Mode Switcher (`Audio` | `Text`)
- **Container:** Background `rgba(36, 33, 32, 0.25)`, Padding `4px`, Radius `9999px`.
- **Active Pill:** Background `#3B2620`, Text `#FFFFFF`, Font `12px SemiBold`, Padding `6px 16px`.
- **Inactive Tab:** Text `rgba(255, 255, 255, 0.75)`.

### E. Reader Customization Bottom Sheet
- **Container:** Background `#FFFFFF`, Border Radius `28px`, Padding `20px`, Elevation `0 -8px 24px rgba(0,0,0,0.12)`.
- **Brightness Slider:** Track tinggi `3px` (`#242120`), Thumb lingkaran `16px` putih dengan border `2.5px solid #242120`, diapit ikon matahari kecil dan besar.
- **Theme Swatches:** 3 kotak horizontal (`height: 36px`, `radius: 12px`, `gap: 12px`) untuk memilih warna latar bacaan (`#8D6659`, `#6B483B`, `#422B23`). Swatch aktif diberi border luar `2px solid #242120`.
- **Font Size Stepper:** Tombol `-` dan `+` (`40px x 40px`, radius `12px`, background `#F2F1F0`) mengapit angka ukuran font (`24`, `18px Bold`).
- **Text Alignment Bar:** 4 tombol ikon (Left, Center, Right, Justify); item aktif menggunakan warna `#1E1C1B` dengan indikator latar belakang `#F2F1F0` (`36px x 36px`, radius `10px`).

---

## 6. Screen Architecture Summary
1. **Home / Discovery (`Light Canvas`):** Header brand + tombol *Random Story* organik, *Horizontal Carousel* rekomendasi e-book, daftar *Top Authors* berbentuk avatar bulat, *Category Filter Pills* (`All`, `Fantasy`, `Fiction`, `Mystery`), dan *4-Item Bottom Navigation Bar* (`Home`, `Search`, `Bookmark`, `Profile`).
2. **Book Detail (`Immersive Split`):** 50% bagian atas menampilkan ilustrasi cerita *full-bleed* dengan tombol *Back* dan *Bookmark* mengambang; 50% bagian bawah menyatu dengan gradasi warna bumi yang memuat judul, tombol aksi cepat *Audio/Listen* bulat (`48px`), tag genre, statistik sosial (`Read`, `Loved`, `Saved`), dan sinopsis dengan tautan `see more`.
3. **Reader View (`Terracotta Canvas`):** Top bar minimal (`Back`, `Audio/Text Segmented Pill`, `Settings Gear`), area baca *single-column* dengan *Drop Cap* pada paragraf pembuka, serta *Floating Bottom Sheet* untuk kontrol kecerahan, tema warna kertas, ukuran huruf, dan perataan paragraf.