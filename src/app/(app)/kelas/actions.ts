"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { isUuid, str, withMsg } from "@/lib/utils";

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
