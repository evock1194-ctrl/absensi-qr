"use server";

import { requireContext } from "@/lib/auth";
import type { ScanResult } from "@/lib/types";
import { isUuid } from "@/lib/utils";

export async function scanAttendance(rawToken: string, classId: string | null): Promise<ScanResult> {
  const { supabase } = await requireContext();

  const token = typeof rawToken === "string" ? rawToken.trim() : "";
  if (!isUuid(token)) return { result: "invalid" };
  if (classId !== null && !isUuid(classId)) return { result: "error", message: "Kelas tidak valid." };

  const { data, error } = await supabase.rpc("scan_attendance", { p_token: token, p_class: classId });
  if (error || !data) return { result: "error", message: "Gagal menghubungi server." };
  return data as ScanResult;
}
