import { NextResponse } from "next/server";
import { getContext } from "@/lib/auth";
import { buildWorkbook, head, plain, textCell, xlsxResponse } from "@/lib/xlsx";

export async function GET() {
  const ctx = await getContext();
  if (!ctx || !ctx.tenant || ctx.profile.role !== "admin") return new NextResponse("Forbidden", { status: 403 });
  const y = new Date().getFullYear();
  const year = `${y}/${y + 1}`;

  const file = await buildWorkbook([
    {
      sheet: "Kelas",
      columns: [{ width: 28 }, { width: 18 }],
      stickyRowsCount: 1,
      data: [[head("Nama Kelas"), head("Tahun Ajaran")], [textCell(""), textCell("")]],
    },
    {
      sheet: "Petunjuk",
      columns: [{ width: 90 }],
      data: [
        [plain("Cara mengisi", true)],
        [plain("1. Isi sheet \"Kelas\" mulai baris 2. Jangan mengubah baris judul (Nama Kelas, Tahun Ajaran).")],
        [plain(`2. Contoh: Nama Kelas "X IPA 1", Tahun Ajaran "${year}".`)],
        [plain("3. Tahun Ajaran boleh dikosongkan; akan memakai tahun ajaran default yang Anda isi saat import. Formatnya 2026/2027.")],
        [plain("4. Pola {1-5} didukung: \"X IPA {1-5}\" membuat X IPA 1 sampai X IPA 5.")],
        [plain("5. Kelas yang sudah ada dilewati. Maksimal 100 kelas per import. Simpan sebagai .xlsx lalu unggah di halaman Data Kelas.")],
      ],
    },
  ]);
  return xlsxResponse(file, "template-kelas.xlsx");
}
