"use server";

import { redirect } from "next/navigation";
import { requireNoTenant } from "@/lib/auth";
import { isUuid, str, withMsg } from "@/lib/utils";
import { gabungMessage } from "./messages";

export async function claimStudent(formData: FormData) {
  const { supabase } = await requireNoTenant();
  const nis = str(formData, "nis").slice(0, 30);
  const code = str(formData, "code").slice(0, 20);
  if (!nis || !code) redirect(withMsg("/gabung/klaim", "error", "NIS dan kode klaim wajib diisi."));

  const { data, error } = await supabase.rpc("claim_student", { p_nis: nis, p_code: code });
  const result = (data as { result?: string } | null)?.result;
  if (error || result !== "ok") redirect(withMsg("/gabung/klaim", "error", gabungMessage(result)));
  redirect("/kartu-saya");
}

export async function submitRegistration(formData: FormData) {
  const { supabase } = await requireNoTenant();
  const code = str(formData, "code").slice(0, 20);
  const classId = str(formData, "class_id");
  const nis = str(formData, "nis");
  const name = str(formData, "full_name");
  const back = (error: string) => redirect(withMsg("/gabung/daftar", "error", error, { kode: code }));

  if (!isUuid(classId) || !nis || nis.length > 30 || !name || name.length > 150) back("Lengkapi semua data dengan benar.");

  const { data, error } = await supabase.rpc("submit_registration", {
    p_code: code,
    p_class: classId,
    p_nis: nis,
    p_name: name,
  });
  const result = (data as { result?: string } | null)?.result;
  if (error || result !== "ok") back(gabungMessage(result));
  redirect(withMsg("/onboarding", "ok", "Pendaftaran terkirim. Tunggu persetujuan Admin sekolah."));
}
