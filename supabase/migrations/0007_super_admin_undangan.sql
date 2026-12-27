-- =====================================================================
-- 0007: Super Admin, link undangan, dan status aktif pengguna
--  - Sekolah baru HANYA dibuat Super Admin (create_tenant mandiri dihapus).
--  - Undangan punya token (link), masa berlaku 7 hari, terikat ke email.
--  - profiles.last_seen_at / joined_at untuk status "sudah login" dan "sedang aktif".
-- Jalankan sebagai satu query di Supabase SQL Editor.
-- =====================================================================
alter table public.profiles
  add column if not exists last_seen_at timestamptz,
  add column if not exists joined_at timestamptz;
update public.profiles set joined_at = created_at where tenant_id is not null and joined_at is null;
alter table public.invitations
  add column if not exists token uuid not null default gen_random_uuid(),
  add column if not exists expires_at timestamptz not null default now() + interval '7 days',
  add column if not exists invited_by uuid references public.profiles (id) on delete set null;
do $$ begin
  alter table public.invitations add constraint invitations_token_key unique (token);
exception when duplicate_object then null; end $$;
-- Helper RLS
create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'super_admin') $$;
-- Policy tambahan untuk Super Admin (digabung OR dengan policy yang sudah ada)
drop policy if exists tenants_super_select on public.tenants;
create policy tenants_super_select on public.tenants for select
  using ((select public.is_super_admin()));
drop policy if exists profiles_super_select on public.profiles;
create policy profiles_super_select on public.profiles for select
  using ((select public.is_super_admin()) and role in ('admin', 'operator'));
drop policy if exists invitations_super on public.invitations;
create policy invitations_super on public.invitations for all
  using ((select public.is_super_admin()))
  with check ((select public.is_super_admin()));
-- Pembuatan sekolah mandiri dihapus; hanya Super Admin lewat fungsi ini.
drop function if exists public.create_tenant(text, text);
create or replace function public.admin_create_tenant(p_name text, p_slug text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_tenant uuid;
begin
  if not public.is_super_admin() then raise exception 'forbidden'; end if;
  if length(trim(p_name)) < 3 then raise exception 'invalid_name'; end if;
  insert into public.tenants (name, slug) values (trim(p_name), lower(trim(p_slug)))
  returning id into v_tenant;
  return v_tenant;
end;
$$;
-- Gabung lewat email yang diundang (tetap ada; kini menghormati masa berlaku).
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
  if not found or v_profile.tenant_id is not null or v_profile.role = 'super_admin' then return false; end if;
  select * into v_inv from public.invitations
   where email = lower(v_profile.email) and expires_at > now() order by created_at limit 1;
  if not found then return false; end if;
  update public.profiles
     set tenant_id = v_inv.tenant_id, role = v_inv.role, joined_at = now(), last_seen_at = now()
   where id = v_uid;
  delete from public.invitations where id = v_inv.id;
  return true;
end;
$$;
-- Gabung lewat link undangan. Mengembalikan kode hasil.
create or replace function public.accept_invitation(p_token uuid)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_inv public.invitations;
begin
  if v_uid is null then return 'not_authenticated'; end if;
  select * into v_profile from public.profiles where id = v_uid;
  if not found then return 'invalid'; end if;
  if v_profile.role = 'super_admin' or v_profile.tenant_id is not null then return 'already_member'; end if;
  select * into v_inv from public.invitations where token = p_token;
  if not found then return 'invalid'; end if;
  if v_inv.expires_at <= now() then return 'expired'; end if;
  if lower(v_profile.email) <> v_inv.email then return 'email_mismatch'; end if;
  update public.profiles
     set tenant_id = v_inv.tenant_id, role = v_inv.role, joined_at = now(), last_seen_at = now()
   where id = v_uid;
  delete from public.invitations where id = v_inv.id;
  return 'ok';
end;
$$;
-- Pratinjau undangan untuk halaman link (boleh dipanggil sebelum login).
create or replace function public.invitation_preview(p_token uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'school', t.name,
    'role', i.role,
    'email_hint', left(i.email, 1) || '***' || substr(i.email, position('@' in i.email)),
    'expired', i.expires_at <= now()
  )
  from public.invitations i join public.tenants t on t.id = i.tenant_id
  where i.token = p_token
$$;
grant execute on function public.invitation_preview(uuid) to anon, authenticated;
-- Penanda aktif: dipanggil berkala oleh aplikasi saat staf membuka halaman.
create or replace function public.touch_presence()
returns void language sql volatile security definer set search_path = ''
as $$
  update public.profiles set last_seen_at = now()
   where id = auth.uid() and (last_seen_at is null or last_seen_at < now() - interval '30 seconds')
$$;
-- Ringkasan semua sekolah untuk Super Admin.
create or replace function public.super_school_stats()
returns table (id uuid, name text, created_at timestamptz, admins int, operators int, online int, pending int, students int)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_super_admin() then raise exception 'forbidden'; end if;
  return query
  select t.id, t.name::text, t.created_at,
    (select count(*)::int from public.profiles p where p.tenant_id = t.id and p.role = 'admin'),
    (select count(*)::int from public.profiles p where p.tenant_id = t.id and p.role = 'operator'),
    (select count(*)::int from public.profiles p
      where p.tenant_id = t.id and p.role in ('admin', 'operator') and p.last_seen_at > now() - interval '2 minutes'),
    (select count(*)::int from public.invitations i where i.tenant_id = t.id),
    (select count(*)::int from public.students s where s.tenant_id = t.id)
  from public.tenants t order by t.created_at desc;
end;
$$;
-- Menjadikan akun Super Admin (jalankan manual, ganti email; sebaiknya akun Google terpisah):
--   update public.profiles set role = 'super_admin', tenant_id = null where email = 'email@anda.com';
