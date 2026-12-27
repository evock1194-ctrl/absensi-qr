-- QR-Hadir: optimasi RLS.
-- Membungkus auth.uid() / auth_tenant_id() / auth_role() dengan (select ...) membuat Postgres
-- menghitungnya SEKALI per query (initPlan), bukan sekali per baris. Hasilnya sama, query lebih cepat.
-- Jalankan SETELAH 0004_siswa_profil.sql.

-- tenants
drop policy if exists tenants_select on public.tenants;
drop policy if exists tenants_update on public.tenants;
create policy tenants_select on public.tenants for select
  using (id = (select public.auth_tenant_id()));
create policy tenants_update on public.tenants for update
  using (id = (select public.auth_tenant_id()) and (select public.auth_role()) = 'admin')
  with check (id = (select public.auth_tenant_id()) and (select public.auth_role()) = 'admin');

-- profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select
  using (
    id = (select auth.uid())
    or (tenant_id = (select public.auth_tenant_id()) and (select public.auth_role()) in ('admin', 'operator'))
  );

-- invitations
drop policy if exists invitations_admin on public.invitations;
create policy invitations_admin on public.invitations for all
  using (tenant_id = (select public.auth_tenant_id()) and (select public.auth_role()) = 'admin')
  with check (tenant_id = (select public.auth_tenant_id()) and (select public.auth_role()) = 'admin');

-- classes
drop policy if exists classes_select on public.classes;
drop policy if exists classes_admin_write on public.classes;
drop policy if exists classes_self_select on public.classes;
create policy classes_select on public.classes for select
  using (tenant_id = (select public.auth_tenant_id()) and (select public.auth_role()) in ('admin', 'operator'));
create policy classes_admin_write on public.classes for all
  using (tenant_id = (select public.auth_tenant_id()) and (select public.auth_role()) = 'admin')
  with check (tenant_id = (select public.auth_tenant_id()) and (select public.auth_role()) = 'admin');
create policy classes_self_select on public.classes for select
  using (exists (select 1 from public.students s where s.class_id = classes.id and s.user_id = (select auth.uid())));

-- students
drop policy if exists students_select on public.students;
drop policy if exists students_admin_write on public.students;
drop policy if exists students_self_select on public.students;
create policy students_select on public.students for select
  using (tenant_id = (select public.auth_tenant_id()) and (select public.auth_role()) in ('admin', 'operator'));
create policy students_admin_write on public.students for all
  using (tenant_id = (select public.auth_tenant_id()) and (select public.auth_role()) = 'admin')
  with check (tenant_id = (select public.auth_tenant_id()) and (select public.auth_role()) = 'admin');
create policy students_self_select on public.students for select
  using (user_id = (select auth.uid()));

-- attendances
drop policy if exists attendances_select on public.attendances;
drop policy if exists attendances_insert on public.attendances;
drop policy if exists attendances_update on public.attendances;
drop policy if exists attendances_delete on public.attendances;
drop policy if exists attendances_self_select on public.attendances;
create policy attendances_select on public.attendances for select
  using (tenant_id = (select public.auth_tenant_id()) and (select public.auth_role()) in ('admin', 'operator'));
create policy attendances_insert on public.attendances for insert
  with check (tenant_id = (select public.auth_tenant_id()) and (select public.auth_role()) in ('admin', 'operator'));
create policy attendances_update on public.attendances for update
  using (tenant_id = (select public.auth_tenant_id()) and (select public.auth_role()) in ('admin', 'operator'))
  with check (tenant_id = (select public.auth_tenant_id()) and (select public.auth_role()) in ('admin', 'operator'));
create policy attendances_delete on public.attendances for delete
  using (tenant_id = (select public.auth_tenant_id()) and (select public.auth_role()) = 'admin');
create policy attendances_self_select on public.attendances for select
  using (exists (select 1 from public.students s where s.id = attendances.student_id and s.user_id = (select auth.uid())));

-- student_registrations
drop policy if exists registrations_self_select on public.student_registrations;
drop policy if exists registrations_admin_select on public.student_registrations;
create policy registrations_self_select on public.student_registrations for select
  using (user_id = (select auth.uid()));
create policy registrations_admin_select on public.student_registrations for select
  using (tenant_id = (select public.auth_tenant_id()) and (select public.auth_role()) = 'admin');

-- storage (foto siswa)
drop policy if exists student_photos_own on storage.objects;
drop policy if exists student_photos_staff_read on storage.objects;
create policy student_photos_own on storage.objects for all to authenticated
  using (
    bucket_id = 'student-photos'
    and (storage.foldername(name))[1] = (select public.auth_tenant_id())::text
    and (storage.foldername(name))[2] = (select s.id::text from public.students s where s.user_id = (select auth.uid()))
  )
  with check (
    bucket_id = 'student-photos'
    and (storage.foldername(name))[1] = (select public.auth_tenant_id())::text
    and (storage.foldername(name))[2] = (select s.id::text from public.students s where s.user_id = (select auth.uid()))
  );
create policy student_photos_staff_read on storage.objects for select to authenticated
  using (
    bucket_id = 'student-photos'
    and (storage.foldername(name))[1] = (select public.auth_tenant_id())::text
    and (select public.auth_role()) in ('admin', 'operator')
  );

-- Index tambahan untuk pencarian umum
create index if not exists students_user_idx on public.students (user_id) where user_id is not null;
create index if not exists attendances_student_date_idx on public.attendances (student_id, date);
