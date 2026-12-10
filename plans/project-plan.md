# Rencana Pengembangan: Essay Test Taker

## 1. Ringkasan Proyek & Status Saat Ini

**Essay Test Taker** adalah aplikasi web berbasis **Next.js 16.5.1 (App Router)** untuk membuat, mengerjakan, dan menilai ujian/tes berbentuk esai secara otomatis.

### Kondisi Codebase Saat Ini
Berdasarkan struktur proyek yang sudah ada:
- **Framework & UI**: Next.js `16.5.1`, React `19.3.1`, TypeScript, Tailwind CSS v4, `shadcn/ui` (`@base-ui/react`), `lucide-react`.
- **State & Form**: `@tanstack/react-query` dan `react-hook-form` sudah terpasang di `package.json`.
- **Database**: Prisma `7.10.1` dengan provider `mysql` dan `@prisma/adapter-mariadb` (`lib/prisma.ts`, `prisma7.config.ts`, `prisma/schema.prisma` masih kosong tanpa model).
- **Autentikasi & Sesi**:
  - Login menggunakan satu password bersama melalui `AUTH_PASSWORD_HASH` (`lib/auth.ts` dengan `scryptSync`).
  - Sesi disimpan dalam cookie `session` bertanda tangan HMAC (`lib/session.ts`).
  - Proteksi rute ditangani oleh `proxy.ts` (rute publik `/`, rute terproteksi diarahkan ke `/dashboard` jika sudah login).
  - Halaman `app/dashboard/page.tsx` saat ini masih berupa placeholder status sesi aktif dan tombol keluar.

---

## 2. Keputusan Arsitektur & Spesifikasi Utama

1. **Autentikasi**: Tetap menggunakan satu password bersama (`.env` `AUTH_PASSWORD_HASH`), tanpa sistem multi-user. Peserta dapat mengisi nama/label sesi secara opsional saat memulai ujian.
2. **Format Jawaban**: Hanya **plain text** (menggunakan `<textarea>` standar dengan penghitung kata/karakter, tanpa rich text editor).
3. **Penilaian Otomatis Sistem**:
   - Dilakukan secara otomatis oleh sistem saat ujian disubmit, dengan membandingkan **jawaban test-taker** terhadap **kunci jawaban** (`answerKey`) pada setiap soal.
   - Menggunakan dua algoritma pencocokan teks:
     - **Ratcliff/Obershelp (*Gestalt Pattern Matching*)**: mengukur kemiripan urutan karakter/teks secara keseluruhan antara jawaban dan kunci jawaban.
     - **Winnowing (*Document Fingerprinting*)**: memecah teks menjadi *k-gram*, melakukan hashing, dan memilih *fingerprint* minimum pada setiap *sliding window* untuk mengukur kemiripan fragmen teks secara lebih tahan terhadap perubahan urutan kata/kalimat.
   - Hasil kedua algoritma dinormalisasi ke skala `0–100%` (atau `0–1`) lalu digabungkan (misalnya bobot rata-rata `50% Ratcliff + 50% Winnowing`, dapat dikonfigurasi) dan dikalikan dengan `maxScore` soal.

---

## 3. Ruang Lingkup Fitur Utama

1. **Manajemen Paket Ujian & Soal Esai**
   - Membuat, mengubah, dan menghapus paket ujian (judul, deskripsi, durasi/batas waktu opsional, status draft/aktif).
   - Menambahkan, mengurutkan, dan mengedit butir soal esai beserta **kunci jawaban** (*plain text*) dan **bobot nilai maksimal** (`maxScore`).
2. **Pengerjaan Tes Esai (Test Taking)**
   - Memulai sesi pengerjaan ujian (opsional mengisi nama peserta/label sesi).
   - Antarmuka pengerjaan yang fokus: navigasi nomor soal, editor jawaban *plain text*, penghitung kata/karakter, dan timer hitung mundur (jika ujian memiliki batas waktu).
   - **Auto-save** jawaban secara berkala agar progres tidak hilang saat halaman dimuat ulang.
   - Submit ujian yang langsung memicu proses penilaian otomatis sistem.
3. **Hasil & Rincian Penilaian Otomatis**
   - Daftar riwayat pengerjaan (*attempts*) beserta skor total dan persentase.
   - Halaman detail hasil (`/attempts/[attemptId]`): menampilkan soal, jawaban peserta, kunci jawaban, skor **Ratcliff/Obershelp**, skor **Winnowing**, serta skor akhir per soal.
4. **Dashboard Terintegrasi**
   - Ringkasan jumlah paket ujian, total pengerjaan, dan rata-rata skor.
   - Akses cepat untuk membuat ujian, memulai tes, atau melihat hasil penilaian.

---

## 4. Rancangan Skema Database (`prisma/schema.prisma`)

Model awal untuk MySQL melalui Prisma 7:

- **`Exam`**
  - `id` (String, `@id @default(cuid())`)
  - `title` (String)
  - `description` (String?, `@db.Text`)
  - `durationMinutes` (Int?, null jika tanpa batas waktu)
  - `isPublished` (Boolean, `@default(false)`)
  - `createdAt`, `updatedAt` (DateTime)
  - Relasi: `questions` (`Question[]`), `attempts` (`Attempt[]`)

- **`Question`**
  - `id` (String, `@id @default(cuid())`)
  - `examId` (String, FK ke `Exam`, `onDelete: Cascade`)
  - `order` (Int — urutan soal)
  - `prompt` (String, `@db.Text` — isi pertanyaan esai)
  - `answerKey` (String, `@db.LongText` — kunci jawaban plain text untuk penilaian otomatis)
  - `maxScore` (Int, `@default(10)`)
  - `createdAt`, `updatedAt` (DateTime)
  - Relasi: `answers` (`Answer[]`)

- **`Attempt`**
  - `id` (String, `@id @default(cuid())`)
  - `examId` (String, FK ke `Exam`, `onDelete: Cascade`)
  - `takerName` (String? — nama/identitas peserta opsional)
  - `status` (Enum `AttemptStatus`: `IN_PROGRESS`, `GRADED`)
  - `startedAt` (DateTime, `@default(now())`)
  - `submittedAt` (DateTime?)
  - `totalScore` (Float? — akumulasi skor seluruh soal)
  - `maxTotalScore` (Int? — akumulasi `maxScore` saat submit)
  - Relasi: `answers` (`Answer[]`)

- **`Answer`**
  - `id` (String, `@id @default(cuid())`)
  - `attemptId` (String, FK ke `Attempt`, `onDelete: Cascade`)
  - `questionId` (String, FK ke `Question`, `onDelete: Cascade`)
  - `content` (String, `@db.LongText` — jawaban plain text)
  - `ratcliffScore` (Float? — nilai kemiripan 0..1)
  - `winnowingScore` (Float? — nilai kemiripan 0..1)
  - `score` (Float? — skor akhir terhitung berdasarkan `maxScore`)
  - `updatedAt` (DateTime)
  - Constraint unik: `@@unique([attemptId, questionId])`

---

## 5. Tahapan Implementasi (Milestones)

### Fase 1: Database & Fondasi Data
- [ ] Menambahkan model `Exam`, `Question`, `Attempt`, `Answer`, dan enum `AttemptStatus` ke `prisma/schema.prisma`.
- [ ] Menjalankan `npm run db:migrate` dan `npm run db:generate`.
- [ ] Menyiapkan script seed opsional untuk contoh paket ujian esai beserta kunci jawabannya.

### Fase 2: Engine Penilaian (Ratcliff/Obershelp & Winnowing)
- [ ] Membuat modul preprocessing teks di `lib/grading/normalize.ts` (lowercase, normalisasi spasi/newline, penghapusan tanda baca non-esensial).
- [ ] Mengimplementasikan algoritma **Ratcliff/Obershelp** di `lib/grading/ratcliff.ts` (pencarian *longest common substring* rekursif, mengembalikan rasio `0..1`).
- [ ] Mengimplementasikan algoritma **Winnowing** di `lib/grading/winnowing.ts` (pembentukan *k-gram*, rolling/string hash, pemilihan *fingerprint* per *window*, dan perhitungan kemiripan himpunan fingerprint dengan koefisien Jaccard/Dice `0..1`).
- [ ] Membuat fungsi orkestrasi penilaian di `lib/grading/evaluate.ts` yang menggabungkan kedua skor menjadi `score` terhadap `maxScore`, serta memverifikasi edge case (jawaban kosong, teks pendek di bawah panjang *k-gram*, teks identik).

### Fase 3: Layer Akses Data (Server Actions & Route Handlers)
- [ ] Membuat Server Actions / API routes untuk CRUD `Exam` dan `Question` (termasuk `answerKey` dan `maxScore`).
- [ ] Membuat endpoint/action untuk alur `Attempt`: `startAttempt`, `saveAnswer` (mendukung auto-save), dan `submitAttempt`.
- [ ] Pada `submitAttempt`, memanggil engine penilaian otomatis (`evaluate.ts`) untuk seluruh soal dalam transaksi database, lalu menyimpan `ratcliffScore`, `winnowingScore`, `score`, dan `totalScore` dengan status `GRADED`.

### Fase 4: Dashboard & Manajemen Paket Ujian
- [ ] Menambahkan komponen UI `shadcn/ui` yang dibutuhkan (misal: `Card`, `Input`, `Textarea`, `Badge`, `Dialog`, `Table`).
- [ ] Mengembangkan `app/dashboard/page.tsx` menjadi pusat navigasi: statistik ringkas, daftar ujian, dan akses cepat ke riwayat pengerjaan.
- [ ] Membuat halaman `/exams/new` dan `/exams/[examId]` untuk mengelola detail ujian serta daftar soal esai, kunci jawaban, urutan, dan bobot nilai.

### Fase 5: Antarmuka Pengerjaan Tes (Test Taker)
- [ ] Membuat halaman mulai ujian (`/exams/[examId]/start` atau dialog di daftar ujian) dan halaman pengerjaan (`/attempts/[attemptId]/take`).
- [ ] Mengimplementasikan navigasi nomor soal, indikator soal terjawab/belum, input `<textarea>` *plain text*, serta penghitung kata/karakter.
- [ ] Mengimplementasikan auto-save (debounce saat mengetik + indikator status tersimpan) menggunakan `@tanstack/react-query` atau Server Actions.
- [ ] Mengimplementasikan timer hitung mundur (jika `durationMinutes` diset) dan auto-submit saat waktu habis.

### Fase 6: Halaman Hasil Penilaian & Verifikasi Akhir
- [ ] Membuat halaman riwayat pengerjaan (`/attempts`) dan detail hasil (`/attempts/[attemptId]`).
- [ ] Menampilkan perbandingan jawaban peserta vs kunci jawaban, rincian persentase **Ratcliff/Obershelp**, persentase **Winnowing**, dan skor akhir per soal serta total nilai.
- [ ] Memastikan seluruh rute baru tetap terlindungi oleh `proxy.ts` dan pengecekan `getSession()` di server.
- [ ] Menjalankan `npm run lint` dan `npm run build` tanpa error, serta menguji alur lengkap (buat ujian → tambah soal & kunci jawaban → kerjakan & auto-save → submit → lihat hasil penilaian otomatis).

---

## 6. Catatan Teknis Proyek

- **Next.js 16**: Ikuti panduan di `node_modules/next/dist/docs/` sesuai instruksi di `AGENTS.md`, termasuk penggunaan `connection()` untuk dynamic rendering bersama `Suspense` dan konvensi `proxy.ts`.
- **Prisma 7**: Gunakan konfigurasi `prisma7.config.ts` dan instance `prisma` dari `lib/prisma.ts`.
