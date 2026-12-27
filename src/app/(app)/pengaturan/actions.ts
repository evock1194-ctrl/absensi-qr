"use server";

import { randomInt } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { isUuid, str, withMsg } from "@/lib/utils";

const PATH = "/pengaturan";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function updateTenant(formData: FormData) {
  const { supabase, profile } = await requireAdmin();
  const name = str(formData, "name");
  const lateTime = str(formData, "late_time");
  if (name.length < 3 || name.length > 150) redirect(withMsg(PATH, "error", "Nama sekolah 3-150 karakter."));
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(lateTime)) redirect(withMsg(PATH, "error", "Format jam batas tidak valid."));

  const { error } = await supabase.from("tenants").update({ name, late_time: lateTime }).eq("id", profile.tenant_id!);
  if (error) redirect(withMsg(PATH, "error", "Gagal menyimpan pengaturan."));
  revalidatePath("/", "layout");
  redirect(withMsg(PATH, "ok", "Pengaturan disimpan."));
}

export async function inviteUser(formData: FormData) {
  const { supabase, profile, userId } = await requireAdmin();
  const email = str(formData, "email").toLowerCase();
  const role = str(formData, "role");
  if (!EMAIL_RE.test(email) || email.length > 255) redirect(withMsg(PATH, "error", "Email tidak valid."));
  if (role !== "operator" && role !== "admin") redirect(withMsg(PATH, "error", "Peran tidak valid."));

  const { error } = await supabase.from("invitations").insert({ tenant_id: profile.tenant_id, email, role, invited_by: userId });
  if (error) redirect(withMsg(PATH, "error", error.code === "23505" ? "Email itu sudah diundang. Batalkan undangan lama dulu." : "Gagal membuat undangan."));

  // Jika orangnya sudah punya akun tapi belum punya sekolah, ia akan bergabung saat membuka /onboarding.
  revalidatePath(PATH);
  redirect(withMsg(PATH, "ok", `Undangan untuk ${email} dibuat. Salin link-nya dan kirim ke yang bersangkutan.`));
}

export async function cancelInvite(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = str(formData, "id");
  if (!isUuid(id)) redirect(withMsg(PATH, "error", "Data tidak valid."));
  const { error } = await supabase.from("invitations").delete().eq("id", id);
  if (error) redirect(withMsg(PATH, "error", "Gagal membatalkan undangan."));
  revalidatePath(PATH);
  redirect(withMsg(PATH, "ok", "Undangan dibatalkan."));
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export async function toggleRegistration(formData: FormData) {
  const { supabase, profile } = await requireAdmin();
  const open = str(formData, "open") === "true";
  const { error } = await supabase.from("tenants").update({ registration_open: open }).eq("id", profile.tenant_id!);
  if (error) redirect(withMsg(PATH, "error", "Gagal mengubah pendaftaran."));
  revalidatePath("/", "layout");
  redirect(withMsg(PATH, "ok", open ? "Pendaftaran siswa dibuka." : "Pendaftaran siswa ditutup."));
}

export async function regenerateJoinCode() {
  const { supabase, profile } = await requireAdmin();
  const code = Array.from({ length: 8 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
  const { error } = await supabase.from("tenants").update({ join_code: code }).eq("id", profile.tenant_id!);
  if (error) redirect(withMsg(PATH, "error", "Gagal membuat kode baru. Coba lagi."));
  revalidatePath("/", "layout");
  redirect(withMsg(PATH, "ok", "Kode sekolah baru dibuat. Kode lama tidak berlaku lagi."));
}
