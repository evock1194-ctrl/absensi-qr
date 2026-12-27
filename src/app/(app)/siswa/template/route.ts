import { NextResponse } from "next/server";
import { getContext } from "@/lib/auth";
import { buildWorkbook, head, plain, textCell, xlsxResponse } from "@/lib/xlsx";

export async function GET() {
  const ctx = await getContext();
  if (!ctx || !ctx.tenant || ctx.profile.role !== "admin") return new NextResponse("Forbidden", { status: 403 });
  const { data: classes } = await ctx.supabase.from("classes").select("name,academic_year").order("name");
  const list = (classes ?? []) as { name: string; academic_year: string }[];
  const example = list[0]?.name ?? "X IPA 1";

  const file = await buildWorkbook([
    {
      sheet: "Siswa",
      columns: [{ width: 18 }, { width: 38 }, { width: 18 }],
      stickyRowsCount: 1,
      data: [
        [head("NIS"), head("Nama"), head("Kelas")],
        // Dua baris kosong berformat teks agar NIS berawalan 0 tidak berubah.
        [textCell(""), textCell(""), textCell("")],
      ],
    },
    {
      sheet: "Daftar Kelas",
      columns: [{ width: 24 }, { width: 16 }],
      data: [[head("Nama Kelas"), head("Tahun Ajaran")], ...list.map((c) => [plain(c.name), plain(c.academic_year)])],
    },
    {
      sheet: "Petunjuk",
      columns: [{ width: 90 }],
      data: [
        [plain("Cara mengisi", true)],
        [plain("1. Isi sheet \"Siswa\" mulai baris 2. Jangan mengubah baris judul (NIS, Nama, Kelas).")],
        [plain(`2. Contoh: NIS 1001, Nama Ahmad Fauzi, Kelas ${example}.`)],
        [plain("3. Nama kelas harus sama persis dengan sheet \"Daftar Kelas\". Tambahkan kelas dulu di menu Data Kelas jika belum ada.")],
        [plain("4. Kolom Kelas boleh dikosongkan jika Anda memilih kelas default saat import.")],
        [plain("5. NIS yang sudah terdaftar akan diperbarui (nama dan kelas), QR siswa tidak berubah.")],
        [plain("6. Maksimal 2000 baris per import. Simpan sebagai .xlsx lalu unggah di halaman Data Siswa.")],
      ],
    },
  ]);
  return xlsxResponse(file, "template-siswa.xlsx");
}
