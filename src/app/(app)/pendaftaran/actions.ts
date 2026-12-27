"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { isUuid, str, withMsg } from "@/lib/utils";

const PATH = "/pendaftaran";

const ERRORS: Record<string, string> = {
  nis_taken: "NIS itu sudah terhubung ke akun lain.",
  user_has_tenant: "Akun itu sudah bergabung ke sekolah lain.",
  not_found: "Pendaftaran tidak ditemukan atau sudah diproses.",
  forbidden: "Anda tidak punya akses.",
};

export async function reviewRegistration(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  const approve = str(formData, "decision") === "approve";
  const note = str(formData, "note").slice(0, 200);
  if (!isUuid(id)) redirect(withMsg(PATH, "error", "Data tidak valid."));

  const { error } = await supabase.rpc("review_registration", { p_id: id, p_approve: approve, p_note: note || null });
  if (error) {
    const key = Object.keys(ERRORS).find((k) => error.message.includes(k));
    redirect(withMsg(PATH, "error", key ? ERRORS[key] : "Gagal memproses pendaftaran."));
  }
  revalidatePath(PATH);
  redirect(withMsg(PATH, "ok", approve ? "Pendaftaran disetujui." : "Pendaftaran ditolak."));
}
