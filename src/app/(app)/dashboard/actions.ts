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

function backTo(formData: FormData) {
  const back = str(formData, "back");
  return back.startsWith("/dashboard") ? back : "/dashboard";
}

function withParam(path: string, key: string, value: string) {
  return `${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(value)}`;
}

/** Admin: hapus catatan absensi satu siswa pada satu tanggal (kembali ke "belum hadir"). */
export async function resetStudentAttendance(formData: FormData) {
  const { supabase, profile } = await requireContext();
  const back = backTo(formData);
  if (profile.role !== "admin") redirect(withParam(back, "error", "Hanya Admin yang bisa mereset absensi."));

  const student = str(formData, "student_id");
  const date = str(formData, "date");
  if (!isUuid(student) || !isDate(date)) redirect(withParam(back, "error", "Data tidak valid."));

  const { error } = await supabase.from("attendances").delete().eq("student_id", student).eq("date", date);
  if (error) redirect(withParam(back, "error", "Gagal mereset absensi."));

  revalidatePath("/dashboard");
  redirect(withParam(back, "ok", "Absensi siswa direset."));
}

/** Admin: hapus seluruh catatan absensi pada satu tanggal (opsional: satu kelas). */
export async function resetDayAttendance(formData: FormData) {
  const { supabase, profile } = await requireContext();
  const back = backTo(formData);
  if (profile.role !== "admin") redirect(withParam(back, "error", "Hanya Admin yang bisa mereset absensi."));

  const date = str(formData, "date");
  const classId = str(formData, "class_id");
  if (!isDate(date) || (classId && !isUuid(classId))) redirect(withParam(back, "error", "Data tidak valid."));

  let q = supabase.from("attendances").delete({ count: "exact" }).eq("date", date);
  if (classId) q = q.eq("class_id", classId);
  const { error, count } = await q;
  if (error) redirect(withParam(back, "error", "Gagal mereset absensi."));

  revalidatePath("/dashboard");
  redirect(withParam(back, "ok", `${count ?? 0} catatan absensi dihapus.`));
}
