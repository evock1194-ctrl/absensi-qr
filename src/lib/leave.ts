export type LeaveCategory = "sakit" | "izin_keluarga" | "izin_ibadah" | "dispensasi" | "izin_lainnya";
export type LeaveStatus = "pending" | "approved" | "rejected" | "cancelled";

export interface LeaveOption {
  value: LeaveCategory;
  label: string;
  hint: string;
  /** Status absensi yang dihasilkan jika disetujui. */
  result: "izin" | "sakit";
}

export const LEAVE_OPTIONS: LeaveOption[] = [
  { value: "sakit", label: "Sakit", hint: "Lampirkan surat dokter / keterangan sakit bila ada", result: "sakit" },
  { value: "izin_keluarga", label: "Izin keluarga", hint: "Acara atau keperluan keluarga", result: "izin" },
  { value: "izin_ibadah", label: "Izin ibadah / keagamaan", hint: "Kegiatan ibadah atau hari besar keagamaan", result: "izin" },
  { value: "dispensasi", label: "Dispensasi kegiatan sekolah", hint: "Lomba, delegasi, atau kegiatan resmi (lampirkan surat tugas)", result: "izin" },
  { value: "izin_lainnya", label: "Izin lainnya", hint: "Wajib menjelaskan alasan", result: "izin" },
];

export const LEAVE_LABEL: Record<LeaveCategory, string> = Object.fromEntries(LEAVE_OPTIONS.map((o) => [o.value, o.label])) as Record<
  LeaveCategory,
  string
>;

export const LEAVE_STATUS: Record<LeaveStatus, { text: string; cls: string }> = {
  pending: { text: "Menunggu", cls: "bg-amber-100 text-amber-700" },
  approved: { text: "Disetujui", cls: "bg-emerald-100 text-emerald-700" },
  rejected: { text: "Ditolak", cls: "bg-rose-100 text-rose-700" },
  cancelled: { text: "Dibatalkan", cls: "bg-slate-200 text-slate-600" },
};

export interface LeaveRow {
  id: string;
  category: LeaveCategory;
  start_date: string;
  end_date: string;
  reason: string | null;
  doc_path: string | null;
  status: LeaveStatus;
  review_note: string | null;
  created_at: string;
  students?: { full_name: string; nis: string; classes: { name: string } | null } | null;
}

export const LEAVE_BUCKET = "leave-docs";
export const MAX_DOC_BYTES = 3 * 1024 * 1024;
