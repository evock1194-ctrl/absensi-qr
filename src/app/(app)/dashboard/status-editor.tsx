import { SubmitButton } from "@/components/submit-button";
import { Pencil } from "lucide-react";
import { btnPrimary, input } from "@/components/ui";
import { ATTENDANCE_STATUSES, type DailyRow } from "@/lib/types";
import { setStatus } from "./actions";

const LABEL: Record<string, string> = { hadir: "Hadir", terlambat: "Terlambat", izin: "Izin", sakit: "Sakit", alpha: "Alpha" };

export function StatusEditor({ row, date, back }: { row: DailyRow; date: string; back: string }) {
  return (
    <details className="relative">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50">
        <Pencil size={13} /> Ubah
      </summary>
      <form
        action={setStatus}
        className="absolute right-0 z-10 mt-1 w-60 space-y-2 rounded-lg border border-slate-200 bg-white p-3 shadow-lg"
      >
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
        <SubmitButton className={`${btnPrimary} w-full`}>
          Simpan
        </SubmitButton>
      </form>
    </details>
  );
}
