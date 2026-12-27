# QR-Hadir

Aplikasi absensi kelas berbasis QR Code. Next.js (App Router) + Supabase + Tailwind CSS.

## Setup

1. **Supabase**
   - Buat project di https://supabase.com.
   - Buka *SQL Editor*, jalankan berurutan, **masing-masing sebagai query terpisah**:
     1. `supabase/migrations/0001_init.sql`
     2. `supabase/migrations/0002_siswa_enum.sql`
     3. `supabase/migrations/0003_siswa.sql`
     4. `supabase/migrations/0004_siswa_profil.sql` (foto + profil siswa)
     5. `supabase/migrations/0005_perf_rls.sql` (optimasi RLS)
     6. `supabase/migrations/0006_izin_dan_kunci_nama.sql` (izin/sakit + nama dikunci)
     7. `supabase/migrations/0007_super_admin_undangan.sql` (Super Admin, link undangan, status aktif)
   - *Authentication → Providers → Google*: aktifkan dan isi Client ID/Secret dari Google Cloud Console.
   - *Authentication → URL Configuration*: tambahkan Redirect URL
     `http://localhost:3000/auth/callback` dan `https://<domain-vercel>/auth/callback`.
2. **Env**: salin `.env.local.example` menjadi `.env.local`, isi URL dan anon key project.
3. **Jalankan**: `npm install` lalu `npm run dev`, buka http://localhost:3000.
4. Jadikan satu akun Google (sebaiknya akun terpisah dari akun sekolah) sebagai Super Admin, di SQL Editor:
   `update public.profiles set role = 'super_admin', tenant_id = null where email = 'email@anda.com';`
   (akun itu harus pernah login sekali). Super Admin membuat sekolah di `/super` lalu mengundang Admin Sekolah lewat link.

Kamera browser hanya jalan di HTTPS atau `localhost`. Untuk uji di HP, deploy ke Vercel
atau gunakan tunnel HTTPS.

## Deploy (Vercel)

Import repository, isi env `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Catatan desain

- Tanggal absensi dihitung di zona waktu sekolah (`tenants.timezone`, default `Asia/Jakarta`), bukan UTC.
- Scan memakai fungsi SQL `scan_attendance` (atomik, anti scan ganda, status *terlambat* otomatis setelah `tenants.late_time`).
- RLS memakai fungsi `auth_tenant_id()` / `auth_role()` (SECURITY DEFINER) agar tidak rekursif.
  Operator hanya boleh membaca data master dan menulis absensi; Admin mengelola semuanya.
- Alpha tidak dibuat otomatis. Di laporan, alpha = alpha tercatat + hari efektif tanpa catatan.
- Siapa pun yang login Google bisa membuat sekolah baru di onboarding. Jika hanya untuk satu sekolah,
  matikan sign-up di Supabase setelah Admin pertama terdaftar, atau batasi dengan allowlist email.

## Login siswa

- **Klaim (data hasil import):** Admin mengimpor siswa, lalu membagikan *kode klaim* tiap siswa (lihat di Data Siswa atau
  *Export kode klaim*). Siswa login Google, pilih "Saya siswa, punya kode klaim", isi NIS + kode.
- **Daftar mandiri:** Admin membagikan *kode sekolah* (Pengaturan). Siswa memilih "daftar ke sekolah", mengisi kelas, NIS, nama.
  Pendaftaran muncul di menu *Pendaftaran* dan harus disetujui Admin.
- Siswa hanya melihat QR dan riwayat absensinya sendiri (dijaga oleh RLS). Percobaan kode salah dibatasi: 5 kali gagal = kunci 15 menit.

## Fitur tambahan
- **Tambah kelas massal:** Data Kelas, "Tambah banyak kelas". Satu kelas per baris, pola `X IPA {1-5}` membuat X IPA 1 sampai 5.
- **Reset absen (Admin):** per siswa lewat tombol "Ubah" di dashboard, atau satu tanggal (opsional satu kelas) lewat "Reset absensi...".
- **Profil siswa:** siswa mengubah nama, HP, tanggal lahir, alamat, dan foto (disimpan di bucket privat `student-photos`).
  Foto muncul di hasil scan sehingga petugas bisa mencocokkan wajah.
- `vercel.json` memaksa fungsi berjalan di region `sin1` (Singapore). Ubah jika region Supabase Anda berbeda.
- **Nama dikunci:** siswa tidak bisa mengubah nama; hanya Admin (Data Siswa, "Ubah").
- **Izin/sakit dari siswa:** siswa memilih jenis (Sakit, Izin keluarga, Izin ibadah, Dispensasi, Lainnya), tanggal, alasan, dan
  melampirkan foto/PDF (maks. 3 MB, bucket privat `leave-docs`). Admin atau Operator menyetujui di menu *Pengajuan Izin*.
  Izin yang disetujui dibaca langsung oleh dashboard dan laporan (tidak ditulis sebagai baris absensi), dan hari efektif
  dihitung dari tanggal yang punya siswa hadir/terlambat, sehingga izin pada hari libur tidak membuat siswa lain terhitung alpha.

## Peran dan undangan
- **Super Admin** (`/super`): membuat sekolah, membuat link undangan Admin/Operator untuk sekolah mana pun, dan melihat siapa yang sudah bergabung serta sedang aktif.
- **Admin Sekolah**: mengundang Operator lewat *Pengaturan → Undang pengguna lewat link*, mengelola siswa, kelas, dan persetujuan.
- **Operator**: scan QR dan melihat laporan.
- **Link undangan** (`/undangan/<token>`): berlaku 7 hari, sekali pakai, hanya bisa dipakai akun Google dengan email yang diundang.
- **Status aktif**: aplikasi mengirim penanda tiap 60 detik saat tab staf terbuka (`touch_presence`). Aktif = terlihat dalam 2 menit terakhir.
- Sekolah tidak lagi bisa dibuat sendiri lewat onboarding.
- Login dibagi dua pintu: `/login/siswa` dan `/login/staf`. Pintu yang dipilih dicocokkan dengan peran akun di `/auth/callback`.
