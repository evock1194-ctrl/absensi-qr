"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireContext } from "@/lib/auth";
import { isUuid, str, withMsg } from "@/lib/utils";

const PATH = "/pengajuan-izin";

export async function reviewLeave(formData: FormData) {
  const { supabase } = await requireContext();
  const id = str(formData, "id");
  const approve = str(formData, "decision") === "approve";
  const note = str(formData, "note").slice(0, 200);
  if (!isUuid(id)) redirect(withMsg(PATH, "error", "Data tidak valid."));

  const { error } = await supabase.rpc("review_leave", { p_id: id, p_approve: approve, p_note: note || null });
  if (error) {
    redirect(withMsg(PATH, "error", error.message.includes("not_found") ? "Pengajuan tidak ditemukan atau sudah diproses." : "Gagal memproses pengajuan."));
  }
  revalidatePath(PATH);
  revalidatePath("/dashboard");
  redirect(withMsg(PATH, "ok", approve ? "Pengajuan disetujui." : "Pengajuan ditolak."));
}
