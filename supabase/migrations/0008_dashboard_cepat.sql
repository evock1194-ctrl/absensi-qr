-- =====================================================================
-- 0008: Dashboard lebih cepat
-- daily_attendance menerima p_date NULL = "hari ini menurut zona waktu sekolah",
-- sehingga halaman tidak perlu menunggu data sekolah dimuat dulu (satu round-trip, bukan dua).
-- Jalankan sebagai satu query di Supabase SQL Editor.
-- =====================================================================
create or replace function public.daily_attendance(p_date date, p_class uuid default null)
returns table (
  student_id uuid, nis varchar, full_name varchar, class_id uuid, class_name varchar,
  status public.attendance_status, check_in_time timestamptz, notes text, from_leave boolean)
language sql stable security invoker set search_path = ''
as $$
  with d as (
    select coalesce(
      p_date,
      (now() at time zone coalesce((select t.timezone from public.tenants t where t.id = (select public.auth_tenant_id())), 'Asia/Jakarta'))::date
    ) as day
  )
  select s.id, s.nis, s.full_name, s.class_id, c.name,
         coalesce(a.status, lv.status), a.check_in_time, coalesce(a.notes, lv.notes),
         (a.id is null and lv.status is not null)
    from d
    cross join public.students s
    join public.classes c on c.id = s.class_id and c.tenant_id = s.tenant_id
    left join public.attendances a on a.student_id = s.id and a.date = d.day
    left join lateral (
      select (case when r.category = 'sakit' then 'sakit' else 'izin' end)::public.attendance_status as status,
             r.reason as notes
        from public.leave_requests r
       where r.student_id = s.id and r.status = 'approved' and d.day between r.start_date and r.end_date
       order by r.created_at desc
       limit 1
    ) lv on a.id is null
   where s.is_active and (p_class is null or s.class_id = p_class)
   order by c.name, s.full_name
$$;
