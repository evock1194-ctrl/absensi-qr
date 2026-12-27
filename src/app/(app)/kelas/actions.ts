"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { isUuid, str, withMsg } from "@/lib/utils";
import { readRows, UploadError } from "@/lib/xlsx";

const PATH = "/kelas";

function validate(formData: FormData) {
  const name = str(formData, "name");
  const year = str(formData, "academic_year");
  if (!name || name.length > 100) redirect(withMsg(PATH, "error", "Nama kelas wajib diisi (maks. 100 karakter)."));
  if (!/^\d{4}\/\d{4}$/.test(year)) redirect(withMsg(PATH, "error", "Tahun ajaran harus berformat 2026/2027."));
  return { name, academic_year: year };
}

export async function addClass(formData: FormData) {
  const { supabase, profile } = await requireAdmin();
  const values = validate(formData);
  const { error } = await supabase.from("classes").insert({ ...values, tenant_id: profile.tenant_id });
  if (error) {
    redirect(withMsg(PATH, "error", error.code === "23505" ? "Kelas dengan nama dan tahun ajaran itu sudah ada." : "Gagal menambah kelas."));
  }
  revalidatePath(PATH);
  redirect(withMsg(PATH, "ok", "Kelas ditambahkan."));
}

export async function updateClass(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  if (!isUuid(id)) redirect(withMsg(PATH, "error", "Data tidak valid."));
  const values = validate(formData);
  const { error } = await supabase.from("classes").update(values).eq("id", id);
  if (error) {
    redirect(withMsg(PATH, "error", error.code === "23505" ? "Kelas dengan nama dan tahun ajaran itu sudah ada." : "Gagal menyimpan kelas."));
  }
  revalidatePath(PATH);
  redirect(withMsg(PATH, "ok", "Kelas diperbarui."));
}

export async function deleteClass(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  if (!isUuid(id)) redirect(withMsg(PATH, "error", "Data tidak valid."));
  const { error } = await supabase.from("classes").delete().eq("id", id);
  if (error) {
    redirect(
      withMsg(
        PATH,
        "error",
        error.code === "23503"
          ? "Kelas masih memiliki siswa atau riwayat absensi. Pindahkan/hapus siswa terlebih dahulu."
          : "Gagal menghapus kelas.",
      ),
    );
  }
  revalidatePath(PATH);
  redirect(withMsg(PATH, "ok", "Kelas dihapus."));
}

const MAX_BULK = 100;

/** Perluas pola `X IPA {1-5}` menjadi X IPA 1 ... X IPA 5. */
function expand(line: string): string[] {
  const m = line.match(/\{(\d{1,3})-(\d{1,3})\}/);
  if (!m) return [line];
  const from = Number(m[1]);
  const to = Number(m[2]);
  if (to < from || to - from >= MAX_BULK) return [];
  const out: string[] = [];
  for (let i = from; i <= to; i++) out.push(line.replace(m[0], String(i)));
  return out;
}

/**
 * Tambah banyak kelas sekaligus. Satu kelas per baris, boleh memakai pola {a-b}.
 * Format baris: `Nama` atau `Nama; 2026/2027` (tahun ajaran per baris, opsional).
 */
export async function addClassesBulk(formData: FormData) {
  const defaultYear = str(formData, "academic_year");
  if (!/^\d{4}\/\d{4}$/.test(defaultYear)) redirect(withMsg(PATH, "error", "Tahun ajaran harus berformat 2026/2027."));
  const raw = str(formData, "names").slice(0, 10000);
  await saveClassLines(raw.split(/\r?\n/), defaultYear);
}

/** Import kelas dari Excel (.xlsx) atau CSV: kolom `Nama Kelas`, `Tahun Ajaran` (opsional). */
export async function importClasses(formData: FormData) {
  await requireAdmin();
  const defaultYear = str(formData, "academic_year");
  if (!/^\d{4}\/\d{4}$/.test(defaultYear)) redirect(withMsg(PATH, "error", "Tahun ajaran default harus berformat 2026/2027."));
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) redirect(withMsg(PATH, "error", "Pilih file Excel (.xlsx) atau CSV."));
  let rows: string[][];
  try {
    rows = await readRows(file, 1_000_000);
  } catch (e) {
    redirect(withMsg(PATH, "error", e instanceof UploadError ? e.message : "File tidak bisa dibaca."));
  }
  if (rows.length && /^(nama|kelas)/i.test(rows[0][0] ?? "")) rows = rows.slice(1);
  if (rows.length === 0) redirect(withMsg(PATH, "error", "File tidak berisi data kelas."));
  if (rows.length > 500) redirect(withMsg(PATH, "error", "Maksimal 500 baris per import."));
  const lines = rows.map(([name = "", year = ""]) => (year ? `${name}; ${year}` : name));
  await saveClassLines(lines, defaultYear);
}

async function saveClassLines(lines: string[], defaultYear: string) {
  const { supabase, profile } = await requireAdmin();
  const seen = new Set<string>();
  const rows: { tenant_id: string | null; name: string; academic_year: string }[] = [];
  for (const line of lines) {
    const [namePart, yearPart] = line.split(";").map((p) => p.trim());
    if (!namePart) continue;
    const year = yearPart || defaultYear;
    if (!/^\d{4}\/\d{4}$/.test(year)) redirect(withMsg(PATH, "error", `Tahun ajaran tidak valid pada baris "${namePart.slice(0, 30)}".`));
    const names = expand(namePart);
    if (names.length === 0) redirect(withMsg(PATH, "error", `Pola tidak valid pada baris "${namePart.slice(0, 30)}".`));
    for (const name of names) {
      if (name.length > 100) redirect(withMsg(PATH, "error", "Nama kelas maksimal 100 karakter."));
      const key = `${name.toLowerCase()}|${year}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({ tenant_id: profile.tenant_id, name, academic_year: year });
    }
  }
  if (rows.length === 0) redirect(withMsg(PATH, "error", "Isi minimal satu nama kelas."));
  if (rows.length > MAX_BULK) redirect(withMsg(PATH, "error", `Maksimal ${MAX_BULK} kelas sekali tambah.`));
  // ignoreDuplicates: kelas yang sudah ada dilewati, hanya yang baru dikembalikan.
  const { data, error } = await supabase
    .from("classes")
    .upsert(rows, { onConflict: "tenant_id,name,academic_year", ignoreDuplicates: true })
    .select("id");
  if (error) redirect(withMsg(PATH, "error", "Gagal menambah kelas."));
  const added = data?.length ?? 0;
  const skipped = rows.length - added;
  revalidatePath(PATH);
  redirect(withMsg(PATH, "ok", `${added} kelas ditambahkan${skipped > 0 ? `, ${skipped} sudah ada dan dilewati` : ""}.`));
}
