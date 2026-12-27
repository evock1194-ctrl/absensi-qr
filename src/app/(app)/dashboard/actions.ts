"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireContext } from "@/lib/auth";
import { ATTENDANCE_STATUSES, type AttendanceStatus } from "@/lib/types";
import { isDate, isUuid, str } from "@/lib/utils";

export async function setStatus(formData: FormData) {
  const { supabase } = await requireContext();

  const student = str(formData, "student_id");
  const date = str(formData, "date");
  const status = str(formData, "status") as AttendanceStatus;
  const notes = str(formData, "notes").slice(0, 300);
  const back = str(formData, "back");
  const backPath = back.startsWith("/dashboard") ? back : "/dashboard";
  const sep = backPath.includes("?") ? "&" : "?";

  if (!isUuid(student) || !isDate(date) || !ATTENDANCE_STATUSES.includes(status)) {
    redirect(`${backPath}${sep}error=${encodeURIComponent("Data tidak valid.")}`);
  }

  const { error } = await supabase.rpc("set_attendance_status", {
    p_student: student,
    p_date: date,
    p_status: status,
    p_notes: notes || null,
  });
  if (error) redirect(`${backPath}${sep}error=${encodeURIComponent("Gagal menyimpan status.")}`);

  revalidatePath("/dashboard");
  redirect(`${backPath}${sep}ok=${encodeURIComponent("Status diperbarui.")}`);
}
