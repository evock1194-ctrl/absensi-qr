-- QR-Hadir: skema multi-tenant + RLS
-- Jalankan di Supabase SQL Editor (atau `supabase db push`).

-- =====================================================================
-- Tipe
-- =====================================================================
create type public.user_role as enum ('super_admin', 'admin', 'operator');
create type public.attendance_status as enum ('hadir', 'terlambat', 'izin', 'sakit', 'alpha');

-- =====================================================================
-- Tabel
-- =====================================================================
create table public.tenants (
  id          uuid primary key default gen_random_uuid(),
  name        varchar(150) not null,
  slug        varchar(80) not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  logo_url    text,
  timezone    text not null default 'Asia/Jakarta',
  late_time   time not null default '07:00',   -- scan setelah jam ini = terlambat (waktu lokal tenant)
  created_at  timestamptz not null default now()
);

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  tenant_id   uuid references public.tenants (id) on delete set null,  -- null = belum punya sekolah
  full_name   varchar(150),
  email       varchar(255) not null,
  role        public.user_role not null default 'operator',
  avatar_url  text,
  created_at  timestamptz not null default now()
);
create index profiles_tenant_idx on public.profiles (tenant_id);

create table public.invitations (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants (id) on delete cascade,
  email       varchar(255) not null check (email = lower(email)),
  role        public.user_role not null default 'operator' check (role in ('admin', 'operator')),
  created_at  timestamptz not null default now(),
  unique (tenant_id, email)
);
create index invitations_email_idx on public.invitations (email);

create table public.classes (
  id             uuid primary key default gen_random_uuid(),
  tenant_id      uuid not null references public.tenants (id) on delete cascade,
  name           varchar(100) not null,
  academic_year  varchar(20) not null,
  created_at     timestamptz not null default now(),
  unique (tenant_id, name, academic_year),
  unique (id, tenant_id)            -- target FK komposit (cegah referensi lintas tenant)
);

create table public.students (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants (id) on delete cascade,
  class_id    uuid not null,
  nis         varchar(30) not null,
  full_name   varchar(150) not null,
  qr_token    uuid not null unique default gen_random_uuid(),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  unique (tenant_id, nis),
  unique (id, tenant_id),
  foreign key (class_id, tenant_id) references public.classes (id, tenant_id)
);
create index students_class_idx on public.students (tenant_id, class_id);

create table public.attendances (
  id             uuid primary key default gen_random_uuid(),
  tenant_id      uuid not null references public.tenants (id) on delete cascade,
  student_id     uuid not null,
  class_id       uuid not null,   -- snapshot kelas saat absen
  scanned_by     uuid references public.profiles (id) on delete set null,
  date           date not null,   -- tanggal LOKAL tenant (bukan UTC)
  check_in_time  timestamptz,     -- null untuk input manual (izin/sakit/alpha)
  status         public.attendance_status not null,
  notes          text,
  updated_at     timestamptz not null default now(),
  updated_by     uuid references public.profiles (id) on delete set null,
  unique (student_id, date),
  foreign key (student_id, tenant_id) references public.students (id, tenant_id) on delete cascade,
  foreign key (class_id, tenant_id) references public.classes (id, tenant_id)
);
create index attendances_tenant_date_idx on public.attendances (tenant_id, date);
create index attendances_class_date_idx on public.attendances (class_id, date);

-- =====================================================================
-- Fungsi helper RLS (SECURITY DEFINER agar tidak rekursif pada profiles)
-- =====================================================================
create or replace function public.auth_tenant_id()
returns uuid language sql stable security definer set search_path = ''
as $$ select tenant_id from public.profiles where id = auth.uid() $$;

create or replace function public.auth_role()
returns public.user_role language sql stable security definer set search_path = ''
as $$ select role from public.profiles where id = auth.uid() $$;

-- =====================================================================
-- Trigger: buat profil otomatis saat user baru login
-- =====================================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill untuk user yang sudah ada sebelum migrasi ini
insert into public.profiles (id, email, full_name, avatar_url)
select id, lower(email), coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name'),
       raw_user_meta_data ->> 'avatar_url'
from auth.users
on conflict (id) do nothing;

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.tenants     enable row level security;
alter table public.profiles    enable row level security;
alter table public.invitations enable row level security;
alter table public.classes     enable row level security;
alter table public.students    enable row level security;
alter table public.attendances enable row level security;

-- tenants
create policy tenants_select on public.tenants for select
  using (id = public.auth_tenant_id());
create policy tenants_update on public.tenants for update
  using (id = public.auth_tenant_id() and public.auth_role() = 'admin')
  with check (id = public.auth_tenant_id() and public.auth_role() = 'admin');

-- profiles: hanya baca. Perubahan tenant/role HANYA lewat fungsi RPC di bawah.
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or tenant_id = public.auth_tenant_id());

-- invitations: admin saja
create policy invitations_admin on public.invitations for all
  using (tenant_id = public.auth_tenant_id() and public.auth_role() = 'admin')
  with check (tenant_id = public.auth_tenant_id() and public.auth_role() = 'admin');

-- classes
create policy classes_select on public.classes for select
  using (tenant_id = public.auth_tenant_id());
create policy classes_admin_write on public.classes for all
  using (tenant_id = public.auth_tenant_id() and public.auth_role() = 'admin')
  with check (tenant_id = public.auth_tenant_id() and public.auth_role() = 'admin');

-- students
create policy students_select on public.students for select
  using (tenant_id = public.auth_tenant_id());
create policy students_admin_write on public.students for all
  using (tenant_id = public.auth_tenant_id() and public.auth_role() = 'admin')
  with check (tenant_id = public.auth_tenant_id() and public.auth_role() = 'admin');

-- attendances
create policy attendances_select on public.attendances for select
  using (tenant_id = public.auth_tenant_id());
create policy attendances_insert on public.attendances for insert
  with check (tenant_id = public.auth_tenant_id() and public.auth_role() in ('admin', 'operator'));
create policy attendances_update on public.attendances for update
  using (tenant_id = public.auth_tenant_id() and public.auth_role() in ('admin', 'operator'))
  with check (tenant_id = public.auth_tenant_id() and public.auth_role() in ('admin', 'operator'));
create policy attendances_delete on public.attendances for delete
  using (tenant_id = public.auth_tenant_id() and public.auth_role() = 'admin');

-- =====================================================================
-- RPC
-- =====================================================================

-- Onboarding: user tanpa sekolah membuat sekolah baru dan otomatis jadi admin.
create or replace function public.create_tenant(p_name text, p_slug text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_tenant uuid;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from public.profiles where id = v_uid and tenant_id is not null) then
    raise exception 'already_in_tenant';
  end if;
  insert into public.tenants (name, slug)
  values (trim(p_name), lower(trim(p_slug)))
  returning id into v_tenant;
  update public.profiles set tenant_id = v_tenant, role = 'admin' where id = v_uid;
  return v_tenant;
end;
$$;

-- Onboarding: user yang emailnya diundang admin bergabung ke sekolah tersebut.
create or replace function public.claim_invitation()
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_inv public.invitations;
begin
  if v_uid is null then return false; end if;
  select * into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.tenant_id is not null then return false; end if;
  select * into v_inv from public.invitations
   where email = lower(v_profile.email) order by created_at limit 1;
  if not found then return false; end if;
  update public.profiles set tenant_id = v_inv.tenant_id, role = v_inv.role where id = v_uid;
  delete from public.invitations where id = v_inv.id;
  return true;
end;
$$;

-- Scan QR: atomik, aman dari scan ganda. Memakai RLS pemanggil (SECURITY INVOKER).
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

  select s.id, s.tenant_id, s.class_id, s.nis, s.full_name, s.is_active, c.name as class_name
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

  -- Insert baru, atau "naikkan" baris manual (izin/sakit/alpha tanpa jam scan) jadi hadir.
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
      'status', v_existing.status,
      'time', to_char(v_existing.check_in_time at time zone v_tz, 'HH24:MI'));
  end if;

  return jsonb_build_object(
    'result', 'ok', 'name', v_s.full_name, 'nis', v_s.nis, 'class', v_s.class_name,
    'status', v_status, 'time', to_char(v_local, 'HH24:MI'));
end;
$$;

-- Input / koreksi status manual (izin, sakit, alpha, dll).
create or replace function public.set_attendance_status(
  p_student uuid, p_date date, p_status public.attendance_status, p_notes text default null)
returns void language plpgsql security invoker set search_path = ''
as $$
begin
  insert into public.attendances (tenant_id, student_id, class_id, scanned_by, date, check_in_time, status, notes, updated_by)
  select s.tenant_id, s.id, s.class_id, auth.uid(), p_date, null, p_status, nullif(trim(p_notes), ''), auth.uid()
    from public.students s where s.id = p_student
  on conflict (student_id, date) do update
     set status = excluded.status,
         notes = excluded.notes,
         updated_by = excluded.updated_by,
         updated_at = now();
  if not found then raise exception 'student_not_found'; end if;
end;
$$;

-- Daftar siswa aktif + status pada satu tanggal (LEFT JOIN, tanpa baris = belum hadir).
create or replace function public.daily_attendance(p_date date, p_class uuid default null)
returns table (
  student_id uuid, nis varchar, full_name varchar, class_id uuid, class_name varchar,
  status public.attendance_status, check_in_time timestamptz, notes text)
language sql stable security invoker set search_path = ''
as $$
  select s.id, s.nis, s.full_name, s.class_id, c.name, a.status, a.check_in_time, a.notes
    from public.students s
    join public.classes c on c.id = s.class_id and c.tenant_id = s.tenant_id
    left join public.attendances a on a.student_id = s.id and a.date = p_date
   where s.is_active and (p_class is null or s.class_id = p_class)
   order by c.name, s.full_name
$$;

-- Rekap per siswa pada rentang tanggal. Hari efektif = tanggal yang punya
-- minimal satu catatan absensi di tenant. Alpha = alpha tercatat + hari efektif tanpa catatan.
create or replace function public.attendance_report(p_start date, p_end date, p_class uuid default null)
returns table (
  student_id uuid, nis varchar, full_name varchar, class_name varchar,
  hadir int, terlambat int, izin int, sakit int, alpha int, hari_efektif int)
language sql stable security invoker set search_path = ''
as $$
  with days as (
    select count(distinct date)::int as n from public.attendances
     where date between p_start and p_end
  ),
  agg as (
    select a.student_id,
      count(*) filter (where a.status = 'hadir')::int as hadir,
      count(*) filter (where a.status = 'terlambat')::int as terlambat,
      count(*) filter (where a.status = 'izin')::int as izin,
      count(*) filter (where a.status = 'sakit')::int as sakit,
      count(*) filter (where a.status = 'alpha')::int as alpha_rec,
      count(*)::int as recorded
    from public.attendances a
    where a.date between p_start and p_end
    group by a.student_id
  )
  select s.id, s.nis, s.full_name, c.name,
         coalesce(g.hadir, 0), coalesce(g.terlambat, 0), coalesce(g.izin, 0), coalesce(g.sakit, 0),
         coalesce(g.alpha_rec, 0) + greatest(d.n - coalesce(g.recorded, 0), 0),
         d.n
    from public.students s
    join public.classes c on c.id = s.class_id and c.tenant_id = s.tenant_id
    cross join days d
    left join agg g on g.student_id = s.id
   where s.is_active and (p_class is null or s.class_id = p_class)
   order by c.name, s.full_name
$$;

-- =====================================================================
-- Hak akses
-- =====================================================================
-- Beri akses Data API ke user login. Keamanan data tetap dijaga oleh RLS di atas.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

revoke all on all tables in schema public from anon;
revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.auth_tenant_id(), public.auth_role(),
  public.create_tenant(text, text), public.claim_invitation(),
  public.scan_attendance(uuid, uuid),
  public.set_attendance_status(uuid, date, public.attendance_status, text),
  public.daily_attendance(date, uuid),
  public.attendance_report(date, date, uuid)
to authenticated;
