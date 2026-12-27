-- QR-Hadir: profil siswa (edit data + foto) dan ringkasan absensi untuk dashboard siswa.
-- Jalankan SETELAH 0003_siswa.sql.

-- =====================================================================
-- Kolom profil siswa
-- =====================================================================
alter table public.students
  add column if not exists photo_path text,
  add column if not exists phone varchar(20),
  add column if not exists address text,
  add column if not exists birth_date date;

-- =====================================================================
-- Storage: bucket privat untuk foto siswa
-- Struktur path: <tenant_id>/<student_id>/avatar.jpg
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('student-photos', 'student-photos', false, 524288, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types,
      public = false;

drop policy if exists student_photos_own on storage.objects;
create policy student_photos_own on storage.objects for all to authenticated
  using (
    bucket_id = 'student-photos'
    and (storage.foldername(name))[1] = public.auth_tenant_id()::text
    and (storage.foldername(name))[2] = (select s.id::text from public.students s where s.user_id = auth.uid())
  )
  with check (
    bucket_id = 'student-photos'
    and (storage.foldername(name))[1] = public.auth_tenant_id()::text
    and (storage.foldername(name))[2] = (select s.id::text from public.students s where s.user_id = auth.uid())
  );

drop policy if exists student_photos_staff_read on storage.objects;
create policy student_photos_staff_read on storage.objects for select to authenticated
  using (
    bucket_id = 'student-photos'
    and (storage.foldername(name))[1] = public.auth_tenant_id()::text
    and public.auth_role() in ('admin', 'operator')
  );

-- =====================================================================
-- RPC: siswa mengubah datanya sendiri (hanya kolom yang diizinkan)
-- NIS, kelas, status aktif, dan QR hanya bisa diubah Admin.
-- =====================================================================
create or replace function public.update_my_profile(
  p_name text, p_phone text, p_address text, p_birth date,
  p_photo text default null, p_clear_photo boolean default false)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_s public.students;
  v_name text := trim(coalesce(p_name, ''));
  v_phone text := nullif(trim(coalesce(p_phone, '')), '');
  v_addr text := nullif(trim(coalesce(p_address, '')), '');
begin
  if auth.uid() is null then raise exception 'forbidden'; end if;
  select * into v_s from public.students where user_id = auth.uid();
  if not found then raise exception 'not_found'; end if;

  if length(v_name) not between 1 and 150 then raise exception 'invalid_name'; end if;
  if v_phone is not null and v_phone !~ '^[0-9+() -]{6,20}$' then raise exception 'invalid_phone'; end if;
  if v_addr is not null and length(v_addr) > 300 then raise exception 'invalid_address'; end if;
  if p_birth is not null and (p_birth < date '1990-01-01' or p_birth > current_date) then raise exception 'invalid_birth'; end if;
  if p_photo is not null and (
       p_photo not like v_s.tenant_id::text || '/' || v_s.id::text || '/%'
       or length(p_photo) > 200 or p_photo like '%..%') then
    raise exception 'invalid_photo';
  end if;

  update public.students
     set full_name = v_name,
         phone = v_phone,
         address = v_addr,
         birth_date = p_birth,
         photo_path = case when p_clear_photo then null when p_photo is not null then p_photo else photo_path end
   where id = v_s.id;
end;
$$;

-- =====================================================================
-- RPC: ringkasan absensi siswa untuk satu rentang tanggal (dashboard siswa)
-- Hari efektif = tanggal yang punya minimal satu catatan absensi di sekolahnya.
-- =====================================================================
create or replace function public.my_attendance_summary(p_start date, p_end date)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_s public.students;
  v_tz text;
  v_efektif int;
  v_days jsonb;
  v_hadir int; v_terlambat int; v_izin int; v_sakit int; v_alpha_rec int; v_recorded int;
begin
  if auth.uid() is null then return null; end if;
  select * into v_s from public.students where user_id = auth.uid();
  if not found then return null; end if;
  select timezone into v_tz from public.tenants where id = v_s.tenant_id;

  select count(distinct date)::int into v_efektif
    from public.attendances where tenant_id = v_s.tenant_id and date between p_start and p_end;

  select
    count(*) filter (where status = 'hadir')::int,
    count(*) filter (where status = 'terlambat')::int,
    count(*) filter (where status = 'izin')::int,
    count(*) filter (where status = 'sakit')::int,
    count(*) filter (where status = 'alpha')::int,
    count(*)::int
  into v_hadir, v_terlambat, v_izin, v_sakit, v_alpha_rec, v_recorded
  from public.attendances where student_id = v_s.id and date between p_start and p_end;

  select coalesce(jsonb_agg(jsonb_build_object(
           'date', a.date, 'status', a.status,
           'time', to_char(a.check_in_time at time zone v_tz, 'HH24:MI')) order by a.date), '[]'::jsonb)
    into v_days
    from public.attendances a where a.student_id = v_s.id and a.date between p_start and p_end;

  return jsonb_build_object(
    'efektif', v_efektif, 'hadir', v_hadir, 'terlambat', v_terlambat, 'izin', v_izin, 'sakit', v_sakit,
    'alpha', v_alpha_rec + greatest(v_efektif - v_recorded, 0),
    'days', v_days);
end;
$$;

-- =====================================================================
-- scan_attendance: sertakan foto siswa agar petugas bisa mencocokkan wajah
-- =====================================================================
create or replace function public.scan_attendance(p_token uuid, p_class uuid default null)
returns jsonb language plpgsql security invoker set search_path = ''
as $$
declare
  v_tz text;
  v_late time;
  v_s record;
  v_now timestamptz := now();
  v_local timestamp;
  v_status public.attendance_status;
  v_id uuid;
  v_existing record;
begin
  select timezone, late_time into v_tz, v_late
    from public.tenants where id = public.auth_tenant_id();
  if v_tz is null or public.auth_role() not in ('admin', 'operator') then
    return jsonb_build_object('result', 'forbidden');
  end if;

  select s.id, s.tenant_id, s.class_id, s.nis, s.full_name, s.is_active, s.photo_path, c.name as class_name
    into v_s
    from public.students s
    join public.classes c on c.id = s.class_id and c.tenant_id = s.tenant_id
   where s.qr_token = p_token;

  if not found then
    return jsonb_build_object('result', 'not_found');
  end if;

  if not v_s.is_active then
    return jsonb_build_object('result', 'inactive', 'name', v_s.full_name, 'nis', v_s.nis, 'class', v_s.class_name);
  end if;

  if p_class is not null and v_s.class_id <> p_class then
    return jsonb_build_object('result', 'wrong_class', 'name', v_s.full_name, 'nis', v_s.nis, 'class', v_s.class_name);
  end if;

  v_local := v_now at time zone v_tz;
  v_status := case when v_local::time > v_late then 'terlambat' else 'hadir' end;

  insert into public.attendances (tenant_id, student_id, class_id, scanned_by, date, check_in_time, status, updated_by)
  values (v_s.tenant_id, v_s.id, v_s.class_id, auth.uid(), v_local::date, v_now, v_status, auth.uid())
  on conflict (student_id, date) do update
     set status = excluded.status,
         check_in_time = excluded.check_in_time,
         scanned_by = excluded.scanned_by,
         updated_by = excluded.updated_by,
         updated_at = now()
   where public.attendances.check_in_time is null
  returning id into v_id;

  if v_id is null then
    select a.status, a.check_in_time into v_existing
      from public.attendances a where a.student_id = v_s.id and a.date = v_local::date;
    return jsonb_build_object(
      'result', 'duplicate', 'name', v_s.full_name, 'nis', v_s.nis, 'class', v_s.class_name,
      'photo', v_s.photo_path, 'status', v_existing.status,
      'time', to_char(v_existing.check_in_time at time zone v_tz, 'HH24:MI'));
  end if;

  return jsonb_build_object(
    'result', 'ok', 'name', v_s.full_name, 'nis', v_s.nis, 'class', v_s.class_name,
    'photo', v_s.photo_path, 'status', v_status, 'time', to_char(v_local, 'HH24:MI'));
end;
$$;

-- =====================================================================
-- Hak akses fungsi
-- =====================================================================
revoke execute on function
  public.update_my_profile(text, text, text, date, text, boolean),
  public.my_attendance_summary(date, date),
  public.scan_attendance(uuid, uuid)
from public, anon;

grant execute on function
  public.update_my_profile(text, text, text, date, text, boolean),
  public.my_attendance_summary(date, date),
  public.scan_attendance(uuid, uuid)
to authenticated;
