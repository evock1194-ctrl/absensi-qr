"use server";

import { requireContext } from "@/lib/auth";
import type { ScanResult } from "@/lib/types";
import { signPhotoUrls } from "@/lib/photos";
import { isUuid } from "@/lib/utils";

export async function scanAttendance(rawToken: string, classId: string | null): Promise<ScanResult> {
  const { supabase } = await requireContext();

  const token = typeof rawToken === "string" ? rawToken.trim() : "";
  if (!isUuid(token)) return { result: "invalid" };
  if (classId !== null && !isUuid(classId)) return { result: "error", message: "Kelas tidak valid." };

  const { data, error } = await supabase.rpc("scan_attendance", { p_token: token, p_class: classId });
  if (error || !data) return { result: "error", message: "Gagal menghubungi server." };
  const result = data as ScanResult;

  // Sertakan foto siswa (URL bertanda tangan, berlaku 5 menit) agar petugas bisa mencocokkan wajah.
  if ((result.result === "ok" || result.result === "duplicate") && result.photo) {
    const urls = await signPhotoUrls(supabase, [result.photo], 300);
    result.photoUrl = urls.get(result.photo) ?? null;
  }
  return result;
}
