"use client";
import { useState } from "react";
import { Pencil } from "lucide-react";
import { SubmitButton } from "@/components/submit-button";
import { btnPrimary, input } from "@/components/ui";
import { ATTENDANCE_STATUSES, type DailyRow } from "@/lib/types";
import { resetStudentAttendance, setStatus } from "./actions";

const LABEL: Record<string, string> = { hadir: "Hadir", terlambat: "Terlambat", izin: "Izin", sakit: "Sakit", alpha: "Alpha" };

export function StatusEditor({
  row,
  date,
  back,
  canReset = false,
}: {
  row: DailyRow;
  date: string;
  back: string;
  canReset?: boolean;
}) {
  // Formulir baru dirender saat dibuka: ratusan baris tidak lagi membawa ratusan form ke halaman.
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
      >
        <Pencil size={13} /> Ubah
      </button>
      {open && (
      <div className="absolute right-0 z-10 mt-1 w-60 space-y-2 rounded-lg border border-slate-200 bg-white p-3 text-left shadow-lg">
        <form action={setStatus} className="space-y-2">
          <input type="hidden" name="student_id" value={row.student_id} />
          <input type="hidden" name="date" value={date} />
          <input type="hidden" name="back" value={back} />
          <select name="status" defaultValue={row.status ?? "izin"} className={input} aria-label="Status">
            {ATTENDANCE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {LABEL[s]}
              </option>
            ))}
          </select>
          <input name="notes" defaultValue={row.notes ?? ""} maxLength={300} placeholder="Catatan (opsional)" className={input} />
          <SubmitButton className={`${btnPrimary} w-full`}>Simpan</SubmitButton>
        </form>
        {canReset && row.status !== null && !row.from_leave && (
          <form action={resetStudentAttendance}>
            <input type="hidden" name="student_id" value={row.student_id} />
            <input type="hidden" name="date" value={date} />
            <input type="hidden" name="back" value={back} />
            <SubmitButton
              confirmMessage={`Reset absensi ${row.full_name} pada tanggal ini? Catatannya dihapus dan statusnya kembali "belum hadir".`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
            >
              Reset (hapus catatan)
            </SubmitButton>
          </form>
        )}
      </div>
      )}
    </div>
  );
}
