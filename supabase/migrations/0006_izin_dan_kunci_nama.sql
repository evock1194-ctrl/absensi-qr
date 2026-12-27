-- QR-Hadir: (1) nama siswa dikunci (hanya Admin yang bisa mengubah),
--           (2) pengajuan izin/sakit dari siswa + surat/dokumen,
--           (3) dashboard & laporan membaca izin yang disetujui.
-- Jalankan SETELAH 0005_perf_rls.sql.

-- =====================================================================
-- 1. Nama dikunci: siswa tidak lagi bisa mengubah full_name
-- =====================================================================
drop function if exists public.update_my_profile(text, text, text, date, text, boolean);

create or replace function public.update_my_profile(
  p_phone text, p_address text, p_birth date,
  p_photo text default null, p_clear_photo boolean default false)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_s public.students;
  v_phone text := nullif(trim(coalesce(p_phone, '')), '');
  v_addr text := nullif(trim(coalesce(p_address, '')), '');
begin
  if auth.uid() is null then raise exception 'forbidden'; end if;
  select * into v_s from public.students where user_id = auth.uid();
  if not found then raise exception 'not_found'; end if;

  if v_phone is not null and v_phone !~ '^[0-9+() -]{6,20}$' then raise exception 'invalid_phone'; end if;
  if v_addr is not null and length(v_addr) > 300 then raise exception 'invalid_address'; end if;
  if p_birth is not null and (p_birth < date '1990-01-01' or p_birth > current_date) then raise exception 'invalid_birth'; end if;
  if p_photo is not null and (
       p_photo not like v_s.tenant_id::text || '/' || v_s.id::text || '/%'
       or length(p_photo) > 200 or p_photo like '%..%') then
    raise exception 'invalid_photo';
  end if;

  update public.students
     set phone = v_phone,
         address = v_addr,
         birth_date = p_birth,
         photo_path = case when p_clear_photo then null when p_photo is not null then p_photo else photo_path end
   where id = v_s.id;
end;
$$;

-- =====================================================================
-- 2. Pengajuan izin / sakit
-- =====================================================================
create type public.leave_category as enum ('sakit', 'izin_keluarga', 'izin_ibadah', 'dispensasi', 'izin_lainnya');
create type public.leave_status as enum ('pending', 'approved', 'rejected', 'cancelled');

create table public.leave_requests (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references public.tenants (id) on delete cascade,
  student_id    uuid not null,
  category      public.leave_category not null,
  start_date    date not null,
  end_date      date not null,
  reason        text,
  doc_path      text,                       -- path di bucket 'leave-docs' (surat dokter / surat izin)
  status        public.leave_status not null default 'pending',
  review_note   text,
  reviewed_by   uuid references public.profiles (id) on delete set null,
  reviewed_at   timestamptz,
  created_at    timestamptz not null default now(),
  check (end_date >= start_date and end_date - start_date <= 30),
  foreign key (student_id, tenant_id) references public.students (id, tenant_id) on delete cascade
);
create index leave_tenant_status_idx on public.leave_requests (tenant_id, status);
create index leave_student_dates_idx on public.leave_requests (student_id, start_date, end_date);

alter table public.leave_requests enable row level security;
create policy leave_staff_select on public.leave_requests for select
  using (tenant_id = (select public.auth_tenant_id()) and (select public.auth_role()) in ('admin', 'operator'));
create policy leave_self_select on public.leave_requests for select
  using (exists (select 1 from public.students s where s.id = leave_requests.student_id and s.user_id = (select auth.uid())));
-- Tidak ada policy insert/update: perubahan hanya lewat RPC di bawah.

-- Storage: bucket privat untuk dokumen izin. Path: <tenant_id>/<student_id>/<uuid>.<ext>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('leave-docs', 'leave-docs', false, 3145728, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types,
      public = false;

drop policy if exists leave_docs_own on storage.objects;
create policy leave_docs_own on storage.objects for all to authenticated
  using (
    bucket_id = 'leave-docs'
    and (storage.foldername(name))[1] = (select public.auth_tenant_id())::text
    and (storage.foldername(name))[2] = (select s.id::text from public.students s where s.user_id = (select auth.uid()))
  )
  with check (
    bucket_id = 'leave-docs'
    and (storage.foldername(name))[1] = (select public.auth_tenant_id())::text
    and (storage.foldername(name))[2] = (select s.id::text from public.students s where s.user_id = (select auth.uid()))
  );

drop policy if exists leave_docs_staff_read on storage.objects;
create policy leave_docs_staff_read on storage.objects for select to authenticated
  using (
    bucket_id = 'leave-docs'
    and (storage.foldername(name))[1] = (select public.auth_tenant_id())::text
    and (select public.auth_role()) in ('admin', 'operator')
  );

-- Siswa mengajukan izin/sakit.
create or replace function public.submit_leave(
  p_category public.leave_category, p_start date, p_end date, p_reason text, p_doc text default null)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_s public.students;
  v_tz text;
  v_today date;
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
  v_id uuid;
begin
  if auth.uid() is null then return jsonb_build_object('result', 'forbidden'); end if;
  select * into v_s from public.students where user_id = auth.uid();
  if not found or not v_s.is_active then return jsonb_build_object('result', 'forbidden'); end if;

  select timezone into v_tz from public.tenants where id = v_s.tenant_id;
  v_today := (now() at time zone v_tz)::date;

  if p_start is null or p_end is null or p_end < p_start or p_end - p_start > 30
     or p_start < v_today - 3 or p_start > v_today + 60 then
    return jsonb_build_object('result', 'invalid_dates');
  end if;
  if v_reason is not null and length(v_reason) > 300 then return jsonb_build_object('result', 'invalid_reason'); end if;
  if p_category = 'izin_lainnya' and v_reason is null then return jsonb_build_object('result', 'reason_required'); end if;
  if p_doc is not null and (
       p_doc not like v_s.tenant_id::text || '/' || v_s.id::text || '/%'
       or length(p_doc) > 200 or p_doc like '%..%') then
    return jsonb_build_object('result', 'invalid_doc');
  end if;

  if exists (
    select 1 from public.leave_requests r
     where r.student_id = v_s.id and r.status in ('pending', 'approved')
       and r.start_date <= p_end and r.end_date >= p_start) then
    return jsonb_build_object('result', 'overlap');
  end if;
  if (select count(*) from public.leave_requests r where r.student_id = v_s.id and r.status = 'pending') >= 5 then
    return jsonb_build_object('result', 'too_many');
  end if;

  insert into public.leave_requests (tenant_id, student_id, category, start_date, end_date, reason, doc_path)
  values (v_s.tenant_id, v_s.id, p_category, p_start, p_end, v_reason, p_doc)
  returning id into v_id;

  return jsonb_build_object('result', 'ok', 'id', v_id);
end;
$$;

-- Siswa membatalkan pengajuan yang masih menunggu.
create or replace function public.cancel_leave(p_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_n int;
begin
  if auth.uid() is null then raise exception 'forbidden'; end if;
  update public.leave_requests r
     set status = 'cancelled'
   where r.id = p_id and r.status = 'pending'
     and r.student_id in (select s.id from public.students s where s.user_id = auth.uid());
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'not_found'; end if;
end;
$$;

-- Admin / Operator: setujui atau tolak.
create or replace function public.review_leave(p_id uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_n int;
begin
  if auth.uid() is null or public.auth_role() not in ('admin', 'operator') then raise exception 'forbidden'; end if;
  update public.leave_requests
     set status = case when p_approve then 'approved'::public.leave_status else 'rejected'::public.leave_status end,
         review_note = nullif(trim(coalesce(p_note, '')), ''),
         reviewed_by = auth.uid(),
         reviewed_at = now()
   where id = p_id and status = 'pending' and tenant_id = public.auth_tenant_id();
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'not_found'; end if;
end;
$$;

-- =====================================================================
-- 3. Dashboard & laporan membaca izin yang disetujui
--    Izin disetujui TIDAK ditulis sebagai baris absensi (agar tidak membuat hari libur
--    terhitung "hari efektif"). Statusnya dibaca langsung dari leave_requests.
--    Hari efektif = tanggal yang punya minimal satu siswa hadir/terlambat.
-- =====================================================================
drop function if exists public.daily_attendance(date, uuid);
create function public.daily_attendance(p_date date, p_class uuid default null)
returns table (
  student_id uuid, nis varchar, full_name varchar, class_id uuid, class_name varchar,
  status public.attendance_status, check_in_time timestamptz, notes text, from_leave boolean)
language sql stable security invoker set search_path = ''
as $$
  select s.id, s.nis, s.full_name, s.class_id, c.name,
         coalesce(a.status, lv.status), a.check_in_time, coalesce(a.notes, lv.notes),
         (a.id is null and lv.status is not null)
    from public.students s
    join public.classes c on c.id = s.class_id and c.tenant_id = s.tenant_id
    left join public.attendances a on a.student_id = s.id and a.date = p_date
    left join lateral (
      select (case when r.category = 'sakit' then 'sakit' else 'izin' end)::public.attendance_status as status,
             r.reason as notes
        from public.leave_requests r
       where r.student_id = s.id and r.status = 'approved' and p_date between r.start_date and r.end_date
       order by r.created_at desc
       limit 1
    ) lv on a.id is null
   where s.is_active and (p_class is null or s.class_id = p_class)
   order by c.name, s.full_name
$$;

create or replace function public.attendance_report(p_start date, p_end date, p_class uuid default null)
returns table (
  student_id uuid, nis varchar, full_name varchar, class_name varchar,
  hadir int, terlambat int, izin int, sakit int, alpha int, hari_efektif int)
language sql stable security invoker set search_path = ''
as $$
  with eff as (
    select distinct a.date from public.attendances a
     where a.date between p_start and p_end and a.status in ('hadir', 'terlambat')
  ),
  n as (select count(*)::int as n from eff),
  rec as (
    select a.student_id,
           count(*) filter (where a.status = 'hadir')::int as hadir,
           count(*) filter (where a.status = 'terlambat')::int as terlambat,
           count(*) filter (where a.status = 'izin')::int as izin,
           count(*) filter (where a.status = 'sakit')::int as sakit
      from public.attendances a
      join eff e on e.date = a.date
     group by a.student_id
  ),
  lv as (
    select x.student_id,
           count(*) filter (where x.kind = 'izin')::int as izin,
           count(*) filter (where x.kind = 'sakit')::int as sakit
      from (
        select distinct r.student_id, g.d::date as d,
               case when r.category = 'sakit' then 'sakit' else 'izin' end as kind
          from public.leave_requests r
         cross join lateral generate_series(
                greatest(r.start_date, p_start)::timestamp, least(r.end_date, p_end)::timestamp, interval '1 day') as g(d)
          join eff e on e.date = g.d::date
         where r.status = 'approved'
           and not exists (select 1 from public.attendances a where a.student_id = r.student_id and a.date = g.d::date)
      ) x
     group by x.student_id
  )
  select s.id, s.nis, s.full_name, c.name,
         coalesce(r.hadir, 0),
         coalesce(r.terlambat, 0),
         coalesce(r.izin, 0) + coalesce(l.izin, 0),
         coalesce(r.sakit, 0) + coalesce(l.sakit, 0),
         greatest(n.n - (coalesce(r.hadir, 0) + coalesce(r.terlambat, 0) + coalesce(r.izin, 0) + coalesce(r.sakit, 0)
                         + coalesce(l.izin, 0) + coalesce(l.sakit, 0)), 0),
         n.n
    from public.students s
    join public.classes c on c.id = s.class_id and c.tenant_id = s.tenant_id
   cross join n
    left join rec r on r.student_id = s.id
    left join lv l on l.student_id = s.id
   where s.is_active and (p_class is null or s.class_id = p_class)
   order by c.name, s.full_name
$$;

create or replace function public.my_attendance_summary(p_start date, p_end date)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_s public.students;
  v_tz text;
  v_efektif int; v_hadir int; v_terlambat int; v_izin int; v_sakit int;
  v_days jsonb;
begin
  if auth.uid() is null then return null; end if;
  select * into v_s from public.students where user_id = auth.uid();
  if not found then return null; end if;
  select timezone into v_tz from public.tenants where id = v_s.tenant_id;

  with eff as (
    select distinct a.date from public.attendances a
     where a.tenant_id = v_s.tenant_id and a.date between p_start and p_end and a.status in ('hadir', 'terlambat')
  ),
  mine as (
    select a.date, a.status, a.check_in_time from public.attendances a
     where a.student_id = v_s.id and a.date between p_start and p_end
  ),
  lv as (
    select distinct g.d::date as d,
           case when r.category = 'sakit' then 'sakit' else 'izin' end as kind
      from public.leave_requests r
     cross join lateral generate_series(
            greatest(r.start_date, p_start)::timestamp, least(r.end_date, p_end)::timestamp, interval '1 day') as g(d)
     where r.student_id = v_s.id and r.status = 'approved'
       and not exists (select 1 from mine m where m.date = g.d::date)
  )
  select
    (select count(*) from eff)::int,
    (select count(*) from mine m join eff e on e.date = m.date where m.status = 'hadir')::int,
    (select count(*) from mine m join eff e on e.date = m.date where m.status = 'terlambat')::int,
    (select count(*) from mine m join eff e on e.date = m.date where m.status = 'izin')::int
      + (select count(*) from lv join eff e on e.date = lv.d where lv.kind = 'izin')::int,
    (select count(*) from mine m join eff e on e.date = m.date where m.status = 'sakit')::int
      + (select count(*) from lv join eff e on e.date = lv.d where lv.kind = 'sakit')::int,
    (select coalesce(jsonb_agg(jsonb_build_object('date', x.d, 'status', x.st, 'time', x.ts) order by x.d), '[]'::jsonb)
       from (
         select m.date as d, m.status::text as st, to_char(m.check_in_time at time zone v_tz, 'HH24:MI') as ts from mine m
         union all
         select lv.d, lv.kind, null::text from lv
       ) x)
  into v_efektif, v_hadir, v_terlambat, v_izin, v_sakit, v_days;

  return jsonb_build_object(
    'efektif', v_efektif, 'hadir', v_hadir, 'terlambat', v_terlambat, 'izin', v_izin, 'sakit', v_sakit,
    'alpha', greatest(v_efektif - (v_hadir + v_terlambat + v_izin + v_sakit), 0),
    'days', v_days);
end;
$$;

-- =====================================================================
-- Hak akses
-- =====================================================================
revoke all on public.leave_requests from anon;
grant select on public.leave_requests to authenticated;

revoke execute on function
  public.update_my_profile(text, text, date, text, boolean),
  public.submit_leave(public.leave_category, date, date, text, text),
  public.cancel_leave(uuid),
  public.review_leave(uuid, boolean, text),
  public.daily_attendance(date, uuid),
  public.attendance_report(date, date, uuid),
  public.my_attendance_summary(date, date)
from public, anon;

grant execute on function
  public.update_my_profile(text, text, date, text, boolean),
  public.submit_leave(public.leave_category, date, date, text, text),
  public.cancel_leave(uuid),
  public.review_leave(uuid, boolean, text),
  public.daily_attendance(date, uuid),
  public.attendance_report(date, date, uuid),
  public.my_attendance_summary(date, date)
to authenticated;
