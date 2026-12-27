"use server";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/lib/auth";
import { isUuid, slugify, str, withMsg } from "@/lib/utils";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function createSchoolBySuper(formData: FormData) {
  const { supabase } = await requireSuperAdmin();
  const name = str(formData, "name");
  if (name.length < 3 || name.length > 150) redirect(withMsg("/super", "error", "Nama sekolah 3-150 karakter."));
  const slug = `${slugify(name)}-${randomBytes(2).toString("hex")}`;
  const { data, error } = await supabase.rpc("admin_create_tenant", { p_name: name, p_slug: slug });
  if (error || !isUuid(data)) redirect(withMsg("/super", "error", "Gagal membuat sekolah. Coba lagi."));
  revalidatePath("/super");
  redirect(withMsg(`/super/${data}`, "ok", "Sekolah dibuat. Undang Admin Sekolah di bawah ini."));
}

export async function inviteBySuper(formData: FormData) {
  const { supabase, userId } = await requireSuperAdmin();
  const tenantId = str(formData, "tenant_id");
  const email = str(formData, "email").toLowerCase();
  const role = str(formData, "role");
  if (!isUuid(tenantId)) redirect("/super");
  const path = `/super/${tenantId}`;
  if (!EMAIL_RE.test(email) || email.length > 255) redirect(withMsg(path, "error", "Email tidak valid."));
  if (role !== "admin" && role !== "operator") redirect(withMsg(path, "error", "Peran tidak valid."));
  const { error } = await supabase.from("invitations").insert({ tenant_id: tenantId, email, role, invited_by: userId });
  if (error) redirect(withMsg(path, "error", error.code === "23505" ? "Email itu sudah diundang. Batalkan undangan lama dulu." : "Gagal membuat undangan."));
  revalidatePath(path);
  redirect(withMsg(path, "ok", `Undangan untuk ${email} dibuat. Salin link-nya dan kirim ke yang bersangkutan.`));
}

export async function cancelInviteBySuper(formData: FormData) {
  const { supabase } = await requireSuperAdmin();
  const id = str(formData, "id");
  const tenantId = str(formData, "tenant_id");
  if (!isUuid(id) || !isUuid(tenantId)) redirect("/super");
  const path = `/super/${tenantId}`;
  const { error } = await supabase.from("invitations").delete().eq("id", id);
  if (error) redirect(withMsg(path, "error", "Gagal membatalkan undangan."));
  revalidatePath(path);
  redirect(withMsg(path, "ok", "Undangan dibatalkan."));
}
