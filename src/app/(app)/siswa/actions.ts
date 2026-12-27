"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { isUuid, str, withMsg } from "@/lib/utils";
import { readRows, UploadError } from "@/lib/xlsx";

const PATH = "/siswa";
const MAX_IMPORT_ROWS = 2000;
const MAX_FILE_BYTES = 2_000_000;

function fields(formData: FormData) {
  const nis = str(formData, "nis");
  const full_name = str(formData, "full_name");
  const class_id = str(formData, "class_id");
  if (!nis || nis.length > 30) redirect(withMsg(PATH, "error", "NIS wajib diisi (maks. 30 karakter)."));
  if (!full_name || full_name.length > 150) redirect(withMsg(PATH, "error", "Nama wajib diisi (maks. 150 karakter)."));
  if (!isUuid(class_id)) redirect(withMsg(PATH, "error", "Pilih kelas."));
  return { nis, full_name, class_id };
}

function dbError(code: string | undefined, fallback: string) {
  if (code === "23505") return "NIS sudah terdaftar.";
  if (code === "23503") return "Kelas tidak valid.";
  return fallback;
}

export async function addStudent(formData: FormData) {
  const { supabase, profile } = await requireAdmin();
  const values = fields(formData);
  const { error } = await supabase.from("students").insert({ ...values, tenant_id: profile.tenant_id });
  if (error) redirect(withMsg(PATH, "error", dbError(error.code, "Gagal menambah siswa.")));
  revalidatePath(PATH);
  redirect(withMsg(PATH, "ok", "Siswa ditambahkan."));
}

export async function updateStudent(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  if (!isUuid(id)) redirect(withMsg(PATH, "error", "Data tidak valid."));
  const values = fields(formData);
  const { error } = await supabase.from("students").update(values).eq("id", id);
  if (error) redirect(withMsg(PATH, "error", dbError(error.code, "Gagal menyimpan siswa.")));
  revalidatePath(PATH);
  redirect(withMsg(PATH, "ok", "Data siswa diperbarui."));
}

export async function toggleStudent(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  if (!isUuid(id)) redirect(withMsg(PATH, "error", "Data tidak valid."));
  const active = str(formData, "active") === "true";
  const { error } = await supabase.from("students").update({ is_active: active }).eq("id", id);
  if (error) redirect(withMsg(PATH, "error", "Gagal mengubah status siswa."));
  revalidatePath(PATH);
  redirect(withMsg(PATH, "ok", active ? "Siswa diaktifkan." : "Siswa dinonaktifkan."));
}

export async function resetQr(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  if (!isUuid(id)) redirect(withMsg(PATH, "error", "Data tidak valid."));
  const { error } = await supabase.from("students").update({ qr_token: randomUUID() }).eq("id", id);
  if (error) redirect(withMsg(PATH, "error", "Gagal membuat QR baru."));
  revalidatePath(PATH);
  redirect(withMsg(PATH, "ok", "QR baru dibuat. Kartu lama tidak berlaku lagi, cetak ulang kartunya."));
}

export async function deleteStudent(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  if (!isUuid(id)) redirect(withMsg(PATH, "error", "Data tidak valid."));
  const { error } = await supabase.from("students").delete().eq("id", id);
  if (error) redirect(withMsg(PATH, "error", "Gagal menghapus siswa."));
  revalidatePath(PATH);
  redirect(withMsg(PATH, "ok", "Siswa dan riwayat absensinya dihapus."));
}

/** Import Excel (.xlsx) atau CSV: kolom `nis, nama, kelas`. `kelas` opsional jika kelas default dipilih. */
export async function importStudents(formData: FormData) {
  const { supabase, profile } = await requireAdmin();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) redirect(withMsg(PATH, "error", "Pilih file Excel (.xlsx) atau CSV."));

  const defaultClass = str(formData, "class_id");
  if (defaultClass && !isUuid(defaultClass)) redirect(withMsg(PATH, "error", "Kelas tidak valid."));

  let rows: string[][];
  try {
    rows = await readRows(file, MAX_FILE_BYTES);
  } catch (e) {
    redirect(withMsg(PATH, "error", e instanceof UploadError ? e.message : "File tidak bisa dibaca."));
  }
  if (rows.length && /^nis$/i.test(rows[0][0] ?? "")) rows = rows.slice(1);
  if (rows.length === 0) redirect(withMsg(PATH, "error", "File kosong."));
  if (rows.length > MAX_IMPORT_ROWS) redirect(withMsg(PATH, "error", `Maksimal ${MAX_IMPORT_ROWS} baris per import.`));

  const { data: classes } = await supabase.from("classes").select("id,name");
  const byName = new Map<string, string[]>();
  for (const c of classes ?? []) {
    const k = c.name.toLowerCase();
    byName.set(k, [...(byName.get(k) ?? []), c.id]);
  }

  const records = new Map<string, { tenant_id: string | null; nis: string; full_name: string; class_id: string }>();
  const problems: string[] = [];

  rows.forEach((r, i) => {
    const line = i + 1;
    const [nis = "", name = "", kelas = ""] = r;
    let classId = defaultClass;
    if (kelas) {
      const ids = byName.get(kelas.toLowerCase());
      if (!ids) return problems.push(`baris ${line}: kelas "${kelas.slice(0, 30)}" tidak ditemukan`);
      if (ids.length > 1) return problems.push(`baris ${line}: kelas "${kelas.slice(0, 30)}" ada di beberapa tahun ajaran`);
      classId = ids[0];
    }
    if (!nis || nis.length > 30) return problems.push(`baris ${line}: NIS tidak valid`);
    if (!name || name.length > 150) return problems.push(`baris ${line}: nama tidak valid`);
    if (!classId) return problems.push(`baris ${line}: kelas belum ditentukan`);
    records.set(nis, { tenant_id: profile.tenant_id, nis, full_name: name, class_id: classId });
  });

  if (problems.length) {
    const shown = problems.slice(0, 5).join("; ");
    redirect(withMsg(PATH, "error", `Import dibatalkan. ${shown}${problems.length > 5 ? `; +${problems.length - 5} masalah lain` : ""}.`));
  }

  const list = [...records.values()];
  for (let i = 0; i < list.length; i += 500) {
    // Upsert per (tenant, nis): data lama diperbarui, qr_token tetap.
    const { error } = await supabase.from("students").upsert(list.slice(i, i + 500), { onConflict: "tenant_id,nis" });
    if (error) redirect(withMsg(PATH, "error", "Import gagal di tengah proses. Periksa data lalu coba lagi."));
  }

  revalidatePath(PATH);
  redirect(withMsg(PATH, "ok", `${list.length} siswa berhasil diimpor.`));
}

export async function unlinkStudent(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  if (!isUuid(id)) redirect(withMsg(PATH, "error", "Data tidak valid."));
  const { error } = await supabase.rpc("unlink_student", { p_student: id });
  if (error) redirect(withMsg(PATH, "error", "Gagal melepas akun siswa."));
  revalidatePath(PATH);
  redirect(withMsg(PATH, "ok", "Akun dilepas. Siswa bisa klaim ulang dengan kode klaim."));
}
