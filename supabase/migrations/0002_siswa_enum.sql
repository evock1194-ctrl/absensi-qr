-- JALANKAN FILE INI SENDIRIAN DULU (satu query), baru jalankan 0003_siswa.sql.
-- Nilai enum baru tidak boleh dipakai dalam transaksi yang sama dengan penambahannya.
alter type public.user_role add value if not exists 'siswa';
