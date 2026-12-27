-- QR-Hadir: login siswa (klaim data impor + daftar mandiri dengan persetujuan admin)
-- Jalankan SETELAH 0002_siswa_enum.sql.

-- =====================================================================
-- Kode acak (tanpa karakter membingungkan: I, O, 0, 1)
-- =====================================================================
create or replace function public.gen_code(p_len int default 8)
returns text language plpgsql volatile security definer set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- 32 karakter
  idx constant int[] := array[0,1,2,3,4,5,7,9,10,11,12,13,14,15]; -- lewati byte versi/varian UUID
  b bytea := uuid_send(gen_random_uuid());
  result text := '';
  i int;
begin
  if p_len < 1 or p_len > 14 then raise exception 'invalid_length'; end if;
  for i in 1..p_len loop
    result := result || substr(alphabet, (get_byte(b, idx[i]) % 32) + 1, 1);
  end loop;
  return result;
end;
$$;

create or replace function public.norm_code(p text)
returns text language sql immutable set search_path = ''
as $$ select upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g')) $$;

-- =====================================================================
-- Kolom baru
-- =====================================================================
alter table public.tenants
  add column join_code text not null default public.gen_code(8),
  add column registration_open boolean not null default true;
alter table public.tenants add constraint tenants_join_code_key unique (join_code);

alter table public.students
  add column user_id uuid unique references public.profiles (id) on delete set null,
  add column claim_code text not null default public.gen_code(8);
alter table public.students add constraint students_claim_code_key unique (claim_code);

-- Pembatas percobaan tebak kode (anti brute force)
alter table public.profiles
  add column claim_failures int not null default 0,
  add column claim_locked_until timestamptz;

-- =====================================================================
-- Pendaftaran mandiri
-- =====================================================================
create type public.registration_status as enum ('pending', 'approved', 'rejected');

create table public.student_registrations (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references public.tenants (id) on delete cascade,
  user_id       uuid not null references public.profiles (id) on delete cascade,
  class_id      uuid not null,
  nis           varchar(30) not null,
  full_name     varchar(150) not null,
  email         varchar(255) not null,   -- salinan agar admin bisa melihat siapa yang mendaftar
  account_name  varchar(150),
  status        public.registration_status not null default 'pending',
  note          text,
  created_at    timestamptz not null default now(),
  reviewed_by   uuid references public.profiles (id) on delete set null,
  reviewed_at   timestamptz,
  foreign key (class_id, tenant_id) references public.classes (id, tenant_id) on delete cascade
);
create unique index registrations_one_pending on public.student_registrations (user_id) where status = 'pending';
create index registrations_tenant_status_idx on public.student_registrations (tenant_id, status);

alter table public.student_registrations enable row level security;
create policy registrations_self_select on public.student_registrations for select
  using (user_id = auth.uid());
create policy registrations_admin_select on public.student_registrations for select
  using (tenant_id = public.auth_tenant_id() and public.auth_role() = 'admin');
-- Tidak ada policy insert/update: perubahan hanya lewat fungsi RPC di bawah.

-- =====================================================================
-- Perketat hak baca: role siswa TIDAK boleh membaca data siswa lain
-- =====================================================================
drop policy profiles_select on public.profiles;
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or (tenant_id = public.auth_tenant_id() and public.auth_role() in ('admin', 'operator')));

drop policy classes_select on public.classes;
create policy classes_select on public.classes for select
  using (tenant_id = public.auth_tenant_id() and public.auth_role() in ('admin', 'operator'));
create policy classes_self_select on public.classes for select
  using (exists (select 1 from public.students s where s.class_id = classes.id and s.user_id = auth.uid()));

drop policy students_select on public.students;
create policy students_select on public.students for select
  using (tenant_id = public.auth_tenant_id() and public.auth_role() in ('admin', 'operator'));
create policy students_self_select on public.students for select
  using (user_id = auth.uid());

drop policy attendances_select on public.attendances;
create policy attendances_select on public.attendances for select
  using (tenant_id = public.auth_tenant_id() and public.auth_role() in ('admin', 'operator'));
create policy attendances_self_select on public.attendances for select
  using (exists (select 1 from public.students s where s.id = attendances.student_id and s.user_id = auth.uid()));

-- =====================================================================
-- Fungsi internal (hanya dipanggil dari fungsi SECURITY DEFINER lain)
-- =====================================================================
-- 'ok' | 'locked' | 'has_tenant' | 'no_profile'
create or replace function public._guard(p_uid uuid)
returns text language plpgsql security definer set search_path = ''
as $$
declare v_p public.profiles;
begin
  select * into v_p from public.profiles where id = p_uid;
  if not found then return 'no_profile'; end if;
  if v_p.tenant_id is not null then return 'has_tenant'; end if;
  if v_p.claim_locked_until is not null and v_p.claim_locked_until > now() then return 'locked'; end if;
  return 'ok';
end;
$$;

-- Catat percobaan gagal; kunci 15 menit setelah 5 kali gagal.
create or replace function public._fail(p_uid uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  update public.profiles
     set claim_failures = case when claim_failures + 1 >= 5 then 0 else claim_failures + 1 end,
         claim_locked_until = case when claim_failures + 1 >= 5 then now() + interval '15 minutes' else claim_locked_until end
   where id = p_uid;
end;
$$;

-- =====================================================================
-- RPC siswa
-- =====================================================================

-- Jalur A: klaim data hasil impor dengan NIS + kode klaim dari admin.
create or replace function public.claim_student(p_nis text, p_code text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_g text;
  v_s public.students;
  v_school text;
  v_n int;
begin
  if v_uid is null then return jsonb_build_object('result', 'forbidden'); end if;
  v_g := public._guard(v_uid);
  if v_g <> 'ok' then return jsonb_build_object('result', v_g); end if;

  select * into v_s from public.students
   where claim_code = public.norm_code(p_code) and lower(nis) = lower(trim(coalesce(p_nis, '')));
  if not found then
    perform public._fail(v_uid);
    return jsonb_build_object('result', 'not_found');
  end if;
  if v_s.user_id is not null then return jsonb_build_object('result', 'already_claimed'); end if;
  if not v_s.is_active then return jsonb_build_object('result', 'inactive'); end if;

  update public.students set user_id = v_uid where id = v_s.id and user_id is null;
  get diagnostics v_n = row_count;
  if v_n = 0 then return jsonb_build_object('result', 'already_claimed'); end if;

  update public.profiles
     set tenant_id = v_s.tenant_id, role = 'siswa', claim_failures = 0, claim_locked_until = null
   where id = v_uid;
  select name into v_school from public.tenants where id = v_s.tenant_id;
  return jsonb_build_object('result', 'ok', 'school', v_school, 'name', v_s.full_name);
end;
$$;

-- Jalur B (langkah 1): cari sekolah dari kode sekolah.
create or replace function public.lookup_school(p_code text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_g text;
  v_t public.tenants;
begin
  if v_uid is null then return jsonb_build_object('result', 'forbidden'); end if;
  v_g := public._guard(v_uid);
  if v_g <> 'ok' then return jsonb_build_object('result', v_g); end if;

  select * into v_t from public.tenants
   where join_code = public.norm_code(p_code) and registration_open;
  if not found then
    perform public._fail(v_uid);
    return jsonb_build_object('result', 'not_found');
  end if;

  return jsonb_build_object(
    'result', 'ok',
    'school', v_t.name,
    'classes', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'academic_year', c.academic_year) order by c.name)
        from public.classes c where c.tenant_id = v_t.id), '[]'::jsonb));
end;
$$;

-- Jalur B (langkah 2): ajukan pendaftaran, menunggu persetujuan admin.
create or replace function public.submit_registration(p_code text, p_class uuid, p_nis text, p_name text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_g text;
  v_t public.tenants;
  v_p public.profiles;
  v_nis text := trim(coalesce(p_nis, ''));
  v_name text := trim(coalesce(p_name, ''));
begin
  if v_uid is null then return jsonb_build_object('result', 'forbidden'); end if;
  v_g := public._guard(v_uid);
  if v_g <> 'ok' then return jsonb_build_object('result', v_g); end if;

  select * into v_t from public.tenants where join_code = public.norm_code(p_code) and registration_open;
  if not found then
    perform public._fail(v_uid);
    return jsonb_build_object('result', 'not_found');
  end if;

  if length(v_nis) not between 1 and 30 or length(v_name) not between 1 and 150
     or not exists (select 1 from public.classes where id = p_class and tenant_id = v_t.id) then
    return jsonb_build_object('result', 'invalid');
  end if;

  if exists (select 1 from public.students where tenant_id = v_t.id and lower(nis) = lower(v_nis) and user_id is not null) then
    return jsonb_build_object('result', 'nis_taken');
  end if;
  if exists (select 1 from public.student_registrations where user_id = v_uid and status = 'pending') then
    return jsonb_build_object('result', 'already_pending');
  end if;

  select * into v_p from public.profiles where id = v_uid;
  insert into public.student_registrations (tenant_id, user_id, class_id, nis, full_name, email, account_name)
  values (v_t.id, v_uid, p_class, v_nis, v_name, v_p.email, v_p.full_name);

  return jsonb_build_object('result', 'ok', 'school', v_t.name);
end;
$$;

-- Admin: setujui / tolak pendaftaran.
create or replace function public.review_registration(p_id uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_r public.student_registrations;
  v_s public.students;
  v_has_tenant uuid;
begin
  if v_uid is null or public.auth_role() <> 'admin' then raise exception 'forbidden'; end if;

  select * into v_r from public.student_registrations
   where id = p_id and tenant_id = public.auth_tenant_id() and status = 'pending' for update;
  if not found then raise exception 'not_found'; end if;

  if not p_approve then
    update public.student_registrations
       set status = 'rejected', note = nullif(trim(p_note), ''), reviewed_by = v_uid, reviewed_at = now()
     where id = p_id;
    return;
  end if;

  select tenant_id into v_has_tenant from public.profiles where id = v_r.user_id;
  if v_has_tenant is not null then raise exception 'user_has_tenant'; end if;

  select * into v_s from public.students where tenant_id = v_r.tenant_id and lower(nis) = lower(v_r.nis);
  if found then
    if v_s.user_id is not null then raise exception 'nis_taken'; end if;
    update public.students set user_id = v_r.user_id where id = v_s.id;   -- tautkan ke data impor
  else
    insert into public.students (tenant_id, class_id, nis, full_name, user_id)
    values (v_r.tenant_id, v_r.class_id, v_r.nis, v_r.full_name, v_r.user_id);
  end if;

  update public.profiles
     set tenant_id = v_r.tenant_id, role = 'siswa', claim_failures = 0, claim_locked_until = null
   where id = v_r.user_id;
  update public.student_registrations
     set status = 'approved', note = nullif(trim(p_note), ''), reviewed_by = v_uid, reviewed_at = now()
   where id = p_id;
end;
$$;

-- Admin: lepas akun dari siswa (misal salah klaim). Siswa kembali ke halaman onboarding.
create or replace function public.unlink_student(p_student uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_s public.students;
begin
  if auth.uid() is null or public.auth_role() <> 'admin' then raise exception 'forbidden'; end if;
  select * into v_s from public.students where id = p_student and tenant_id = public.auth_tenant_id();
  if not found or v_s.user_id is null then raise exception 'not_found'; end if;

  update public.profiles set tenant_id = null, role = 'operator'
   where id = v_s.user_id and role = 'siswa' and tenant_id = v_s.tenant_id;
  update public.students set user_id = null where id = v_s.id;
end;
$$;

-- =====================================================================
-- Hak akses
-- =====================================================================
revoke all on public.student_registrations from anon;
grant select on public.student_registrations to authenticated;

revoke execute on function
  public.gen_code(int), public.norm_code(text), public._guard(uuid), public._fail(uuid),
  public.claim_student(text, text), public.lookup_school(text),
  public.submit_registration(text, uuid, text, text),
  public.review_registration(uuid, boolean, text), public.unlink_student(uuid)
from public, anon, authenticated;

-- gen_code dipakai sebagai DEFAULT kolom saat user login menambah siswa.
grant execute on function public.gen_code(int) to authenticated;
grant execute on function
  public.claim_student(text, text), public.lookup_school(text),
  public.submit_registration(text, uuid, text, text),
  public.review_registration(uuid, boolean, text), public.unlink_student(uuid)
to authenticated;
