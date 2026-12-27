"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireStudent } from "@/lib/auth";
import { LEAVE_OPTIONS } from "@/lib/leave";
import { isDate, isUuid, str, withMsg } from "@/lib/utils";

const MESSAGES: Record<string, string> = {
  invalid_dates: "Tanggal tidak valid. Mulai paling lambat 3 hari lalu, maksimal 60 hari ke depan, durasi maksimal 31 hari.",
  invalid_reason: "Alasan maksimal 300 karakter.",
  reason_required: "Untuk 'Izin lainnya', alasan wajib diisi.",
  invalid_doc: "Dokumen tidak valid. Coba unggah ulang.",
  overlap: "Sudah ada pengajuan (menunggu/disetujui) yang tanggalnya bertumpuk.",
  too_many: "Terlalu banyak pengajuan yang masih menunggu (maksimal 5).",
  forbidden: "Akun siswa Anda tidak aktif atau tidak ditemukan.",
};

export async function submitLeave(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const { supabase } = await requireStudent();

  const category = str(formData, "category");
  const start = str(formData, "start_date");
  const end = str(formData, "end_date");
  const reason = str(formData, "reason").slice(0, 300);
  const doc = str(formData, "doc");

  if (!LEAVE_OPTIONS.some((o) => o.value === category)) return { ok: false, error: "Pilih jenis izin." };
  if (!isDate(start) || !isDate(end)) return { ok: false, error: "Tanggal tidak valid." };

  const { data, error } = await supabase.rpc("submit_leave", {
    p_category: category,
    p_start: start,
    p_end: end,
    p_reason: reason || null,
    p_doc: doc || null,
  });
  const result = (data as { result?: string } | null)?.result;
  if (error || result !== "ok") return { ok: false, error: MESSAGES[result ?? ""] ?? "Gagal mengirim pengajuan. Coba lagi." };

  revalidatePath("/izin-saya");
  revalidatePath("/kartu-saya");
  return { ok: true };
}

export async function cancelLeave(formData: FormData) {
  const { supabase } = await requireStudent();
  const id = str(formData, "id");
  if (!isUuid(id)) redirect(withMsg("/izin-saya", "error", "Data tidak valid."));
  const { error } = await supabase.rpc("cancel_leave", { p_id: id });
  if (error) redirect(withMsg("/izin-saya", "error", "Pengajuan tidak bisa dibatalkan (mungkin sudah diproses)."));
  revalidatePath("/izin-saya");
  redirect(withMsg("/izin-saya", "ok", "Pengajuan dibatalkan."));
}
