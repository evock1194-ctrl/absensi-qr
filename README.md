# QR-Hadir

Aplikasi absensi kelas berbasis QR Code. Next.js (App Router) + Supabase + Tailwind CSS.

## Setup

1. **Supabase**
   - Buat project di https://supabase.com.
   - Buka *SQL Editor*, jalankan seluruh isi `supabase/migrations/0001_init.sql`.
   - *Authentication → Providers → Google*: aktifkan dan isi Client ID/Secret dari Google Cloud Console.
   - *Authentication → URL Configuration*: tambahkan Redirect URL
     `http://localhost:3000/auth/callback` dan `https://<domain-vercel>/auth/callback`.
2. **Env**: salin `.env.local.example` menjadi `.env.local`, isi URL dan anon key project.
3. **Jalankan**: `npm install` lalu `npm run dev`, buka http://localhost:3000.
4. Login dengan Google. Akun pertama membuat sekolah di halaman onboarding dan otomatis menjadi Admin.
   Tambah Operator lewat *Pengaturan → Undang pengguna* (memakai email Google mereka).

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
