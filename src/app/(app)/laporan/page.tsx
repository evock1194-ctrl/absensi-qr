import Form from "next/form";
import { SubmitButton } from "@/components/submit-button";
import { Download } from "lucide-react";
import { requireContext } from "@/lib/auth";
import { btnPrimary, btnSecondary, card, input, PageHeader, Notice } from "@/components/ui";
import type { ClassRow, ReportRow } from "@/lib/types";
import { isMonth, isUuid, monthRange, todayIn } from "@/lib/utils";

export default async function LaporanPage({ searchParams }: { searchParams: Promise<{ month?: string; class?: string }> }) {
  const { supabase, tenant } = await requireContext();
  const sp = await searchParams;

  const month = isMonth(sp.month) ? sp.month : todayIn(tenant.timezone).slice(0, 7);
  const classId = isUuid(sp.class) ? sp.class : null;
  const { start, end } = monthRange(month);

  const [{ data: classes }, { data, error }] = await Promise.all([
    supabase.from("classes").select("id,name,academic_year").order("name"),
    supabase.rpc("attendance_report", { p_start: start, p_end: end, p_class: classId }),
  ]);
  const rows = (data ?? []) as ReportRow[];
  const hariEfektif = rows[0]?.hari_efektif ?? 0;

  const exportParams = new URLSearchParams({ month });
  if (classId) exportParams.set("class", classId);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Laporan Bulanan" subtitle={`Hari efektif bulan ini: ${hariEfektif}`}>
        <a href={`/laporan/export?${exportParams.toString()}`} className={btnSecondary}>
          <Download size={16} /> Export CSV
        </a>
      </PageHeader>
      {error && <Notice kind="error">Gagal memuat laporan.</Notice>}

      <Form action="/laporan" className={`${card} mb-5 grid gap-3 p-4 sm:grid-cols-[180px_1fr_auto]`}>
        <input type="month" name="month" defaultValue={month} className={input} aria-label="Bulan" />
        <select name="class" defaultValue={classId ?? ""} className={input} aria-label="Kelas">
          <option value="">Semua kelas</option>
          {((classes ?? []) as ClassRow[]).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.academic_year})
            </option>
          ))}
        </select>
        <SubmitButton className={btnPrimary}>
          Terapkan
        </SubmitButton>
      </Form>

      <div className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">NIS</th>
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">Kelas</th>
              <th className="px-3 py-3 text-center">Hadir</th>
              <th className="px-3 py-3 text-center">Terlambat</th>
              <th className="px-3 py-3 text-center">Izin</th>
              <th className="px-3 py-3 text-center">Sakit</th>
              <th className="px-3 py-3 text-center">Alpha</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.student_id}>
                <td className="px-4 py-2.5 text-slate-600">{r.nis}</td>
                <td className="px-4 py-2.5 font-medium text-slate-900">{r.full_name}</td>
                <td className="px-4 py-2.5 text-slate-600">{r.class_name}</td>
                <td className="px-3 py-2.5 text-center font-semibold text-emerald-600">{r.hadir}</td>
                <td className="px-3 py-2.5 text-center font-semibold text-orange-600">{r.terlambat}</td>
                <td className="px-3 py-2.5 text-center font-semibold text-amber-600">{r.izin}</td>
                <td className="px-3 py-2.5 text-center font-semibold text-amber-600">{r.sakit}</td>
                <td className="px-3 py-2.5 text-center font-semibold text-rose-600">{r.alpha}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                  Tidak ada data.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-500">
        Hari efektif = tanggal yang memiliki minimal satu catatan absensi. Alpha = alpha yang dicatat + hari efektif tanpa catatan untuk siswa tersebut.
      </p>
    </div>
  );
}
