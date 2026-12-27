import Form from "next/form";
import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";
import { isAdmin, requireContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AutoRefresh } from "@/components/auto-refresh";
import { btnPrimary, card, input, Notice, PageHeader, StatusBadge } from "@/components/ui";
import type { ClassRow, DailyRow } from "@/lib/types";
import { formatDateLong, formatTime, isDate, isUuid, todayIn } from "@/lib/utils";
import { resetDayAttendance } from "./actions";
import { StatusEditor } from "./status-editor";

type SP = { date?: string; class?: string; q?: string; n?: string; ok?: string; error?: string };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const dateArg = isDate(sp.date) ? sp.date : null;
  const classId = isUuid(sp.class) ? sp.class : null;
  const q = (sp.q ?? "").trim().toLowerCase().slice(0, 60);
  // Semua query dijalankan bersamaan dengan pemuatan profil/sekolah (RLS yang memfilter tenant,
  // dan p_date NULL = hari ini di zona waktu sekolah), jadi hanya satu round-trip ke database.
  const supabase = await createClient();
  const [{ tenant, profile }, { data: classes }, { data: daily, error }, pending, pendingLeave] = await Promise.all([
    requireContext(),
    supabase.from("classes").select("id,name,academic_year").order("name"),
    supabase.rpc("daily_attendance", { p_date: dateArg, p_class: classId }),
    supabase.from("student_registrations").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("leave_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);
  const today = todayIn(tenant.timezone);
  const date = dateArg ?? today;
  const pendingLeaveCount = pendingLeave.count ?? 0;
  const pendingCount = isAdmin(profile.role) ? (pending.count ?? 0) : 0;
  const canReset = isAdmin(profile.role);
  const className = classId ? ((classes ?? []) as ClassRow[]).find((c) => c.id === classId)?.name : null;

  const all = (daily ?? []) as DailyRow[];
  const rows = q ? all.filter((r) => r.full_name.toLowerCase().includes(q) || r.nis.toLowerCase().includes(q)) : all;

  const limit = Math.min(1000, Math.max(100, Number.parseInt(sp.n ?? "", 10) || 100));
  const shown = rows.slice(0, limit);
  const count = (pred: (r: DailyRow) => boolean) => all.filter(pred).length;
  const stats = [
    { label: "Hadir", value: count((r) => r.status === "hadir"), cls: "text-emerald-600" },
    { label: "Terlambat", value: count((r) => r.status === "terlambat"), cls: "text-orange-600" },
    { label: "Izin", value: count((r) => r.status === "izin"), cls: "text-amber-600" },
    { label: "Sakit", value: count((r) => r.status === "sakit"), cls: "text-amber-600" },
    { label: "Belum / Alpha", value: count((r) => r.status === null || r.status === "alpha"), cls: "text-rose-600" },
  ];

  const backParams = new URLSearchParams({ date });
  if (classId) backParams.set("class", classId);
  if (q) backParams.set("q", q);
  const back = `/dashboard?${backParams.toString()}`;

  return (
    <div className="mx-auto max-w-6xl">
      {date === today && <AutoRefresh seconds={30} />}
      <PageHeader title="Dashboard Absensi" subtitle={formatDateLong(date)} />

      {sp.ok && <Notice kind="success">{sp.ok}</Notice>}
      {(sp.error || error) && <Notice kind="error">{sp.error ?? "Gagal memuat data absensi."}</Notice>}

      {pendingLeaveCount > 0 && (
        <Link
          href="/pengajuan-izin"
          className="mb-4 block rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800"
        >
          {pendingLeaveCount} pengajuan izin/sakit menunggu persetujuan. Tinjau sekarang →
        </Link>
      )}

      {pendingCount > 0 && (
        <Link
          href="/pendaftaran"
          className="mb-4 block rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-800"
        >
          {pendingCount} pendaftaran siswa menunggu persetujuan. Tinjau sekarang →
        </Link>
      )}

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className={`${card} p-4`}>
            <p className="text-xs font-medium text-slate-500">{s.label}</p>
            <p className={`mt-1 text-3xl font-bold ${s.cls}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <Form action="/dashboard" className={`${card} mb-5 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[160px_1fr_1fr_auto]`}>
        <input type="date" name="date" defaultValue={date} className={input} aria-label="Tanggal" />
        <select name="class" defaultValue={classId ?? ""} className={input} aria-label="Kelas">
          <option value="">Semua kelas</option>
          {((classes ?? []) as ClassRow[]).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.academic_year})
            </option>
          ))}
        </select>
        <input name="q" defaultValue={q} placeholder="Cari nama / NIS..." className={input} />
        <SubmitButton className={btnPrimary}>
          Terapkan
        </SubmitButton>
      </Form>

      {canReset && (
        <details className="mb-5">
          <summary className="inline-block cursor-pointer list-none rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50">
            Reset absensi...
          </summary>
          <form action={resetDayAttendance} className={`${card} mt-2 flex flex-wrap items-center justify-between gap-3 border-rose-200 p-4`}>
            <input type="hidden" name="date" value={date} />
            <input type="hidden" name="class_id" value={classId ?? ""} />
            <input type="hidden" name="back" value={back} />
            <p className="text-sm text-slate-700">
              Hapus <strong>semua catatan absensi</strong> tanggal <strong>{formatDateLong(date)}</strong> untuk{" "}
              <strong>{className ?? "SEMUA kelas"}</strong>. Tindakan ini tidak bisa dibatalkan.
            </p>
            <SubmitButton
              confirmMessage={`Yakin hapus semua absensi ${formatDateLong(date)} untuk ${className ?? "SEMUA kelas"}? Tidak bisa dibatalkan.`}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              Reset absensi
            </SubmitButton>
          </form>
        </details>
      )}


      {all.length >= 1000 && <Notice kind="error">Daftar dibatasi 1000 siswa. Pilih kelas tertentu untuk melihat semuanya.</Notice>}

      {/* Mobile: kartu */}
      <ul className="space-y-2 md:hidden">
        {shown.map((r) => (
          <li key={r.student_id} className={`${card} flex items-center justify-between gap-3 p-3`}>
            <div className="min-w-0">
              <p className="truncate font-semibold text-slate-900">{r.full_name}</p>
              <p className="text-xs text-slate-500">
                {r.nis} · {r.class_name} · {formatTime(r.check_in_time, tenant.timezone)}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <StatusBadge status={r.status} />
              {r.from_leave && <span className="text-[10px] text-slate-500">izin disetujui</span>}
              <StatusEditor row={r} date={date} back={back} canReset={canReset} />
            </div>
          </li>
        ))}
        {rows.length === 0 && <li className="py-8 text-center text-sm text-slate-500">Tidak ada data.</li>}
      </ul>

      {/* Tablet/Desktop: tabel */}
      <div className={`${card} hidden overflow-x-auto md:block`}>
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">NIS</th>
              <th className="px-4 py-3">Nama Siswa</th>
              <th className="px-4 py-3">Kelas</th>
              <th className="px-4 py-3">Jam</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Catatan</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shown.map((r) => (
              <tr key={r.student_id}>
                <td className="px-4 py-3 text-slate-600">{r.nis}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{r.full_name}</td>
                <td className="px-4 py-3 text-slate-600">{r.class_name}</td>
                <td className="px-4 py-3 text-slate-600">{formatTime(r.check_in_time, tenant.timezone)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={r.status} />
                  {r.from_leave && <span className="ml-2 text-[10px] text-slate-500">izin disetujui</span>}
                </td>
                <td className="max-w-[200px] truncate px-4 py-3 text-slate-500">{r.notes ?? ""}</td>
                <td className="px-4 py-3 text-right">
                  <StatusEditor row={r} date={date} back={back} canReset={canReset} />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                  Tidak ada data. Tambahkan kelas dan siswa terlebih dahulu.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {rows.length > shown.length && (
        <div className="mt-4 text-center">
          <Link
            href={`/dashboard?${new URLSearchParams({ ...Object.fromEntries(backParams), n: String(limit + 100) }).toString()}`}
            className="inline-block rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Tampilkan lebih banyak ({shown.length} dari {rows.length})
          </Link>
        </div>
      )}
    </div>
  );
}
