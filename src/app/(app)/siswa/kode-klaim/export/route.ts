import { NextResponse, type NextRequest } from "next/server";
import { getContext } from "@/lib/auth";
import { csvCell, isUuid } from "@/lib/utils";

interface Row {
  nis: string;
  full_name: string;
  claim_code: string;
  user_id: string | null;
  classes: { name: string } | null;
}

export async function GET(request: NextRequest) {
  const ctx = await getContext();
  if (!ctx || !ctx.tenant || ctx.profile.role !== "admin") return new NextResponse("Forbidden", { status: 403 });

  const classParam = request.nextUrl.searchParams.get("class");
  const classId = isUuid(classParam) ? classParam : null;

  // Ambil per halaman 1000 baris (batas default API).
  const rows: Row[] = [];
  for (let from = 0; from < 20000; from += 1000) {
    let q = ctx.supabase
      .from("students")
      .select("nis,full_name,claim_code,user_id,classes(name)")
      .order("id")
      .range(from, from + 999);
    if (classId) q = q.eq("class_id", classId);
    const { data, error } = await q;
    if (error) return new NextResponse("Gagal membuat export", { status: 500 });
    rows.push(...((data ?? []) as unknown as Row[]));
    if (!data || data.length < 1000) break;
  }
  rows.sort((a, b) => (a.classes?.name ?? "").localeCompare(b.classes?.name ?? "") || a.full_name.localeCompare(b.full_name));

  const lines = [["NIS", "Nama", "Kelas", "Kode Klaim", "Status"].map(csvCell).join(",")];
  for (const r of rows) {
    lines.push(
      [r.nis, r.full_name, r.classes?.name ?? "", r.claim_code, r.user_id ? "Terhubung" : "Belum klaim"].map(csvCell).join(","),
    );
  }

  return new NextResponse("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="kode-klaim-siswa.csv"',
      "Cache-Control": "no-store",
    },
  });
}
