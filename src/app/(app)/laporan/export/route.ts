import { NextResponse, type NextRequest } from "next/server";
import { getContext } from "@/lib/auth";
import type { ReportRow } from "@/lib/types";
import { csvCell, isMonth, isUuid, monthRange, todayIn } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const ctx = await getContext();
  if (!ctx || !ctx.tenant) return new NextResponse("Unauthorized", { status: 401 });

  const params = request.nextUrl.searchParams;
  const monthParam = params.get("month");
  const classParam = params.get("class");
  const month = isMonth(monthParam) ? monthParam : todayIn(ctx.tenant.timezone).slice(0, 7);
  const classId = isUuid(classParam) ? classParam : null;
  const { start, end } = monthRange(month);

  const { data, error } = await ctx.supabase.rpc("attendance_report", { p_start: start, p_end: end, p_class: classId });
  if (error) return new NextResponse("Gagal membuat laporan", { status: 500 });

  const header = ["NIS", "Nama", "Kelas", "Hadir", "Terlambat", "Izin", "Sakit", "Alpha", "Hari Efektif"];
  const lines = [header.map(csvCell).join(",")];
  for (const r of (data ?? []) as ReportRow[]) {
    lines.push(
      [r.nis, r.full_name, r.class_name, r.hadir, r.terlambat, r.izin, r.sakit, r.alpha, r.hari_efektif].map(csvCell).join(","),
    );
  }

  return new NextResponse("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="laporan-absensi-${month}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
