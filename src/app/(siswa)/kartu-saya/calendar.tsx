"use client";
import { motion } from "framer-motion";
import type { AttendanceStatus } from "@/lib/types";

const DOT: Record<AttendanceStatus, string> = {
  hadir: "bg-emerald-500 text-white",
  terlambat: "bg-orange-500 text-white",
  izin: "bg-amber-400 text-white",
  sakit: "bg-amber-400 text-white",
  alpha: "bg-rose-500 text-white",
};

const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

/** Kalender bulanan: tanggal yang punya catatan absensi diberi warna sesuai status. */
export function AttendanceCalendar({
  month,
  statusByDate,
  today,
}: {
  month: string; // YYYY-MM
  statusByDate: Record<string, AttendanceStatus>;
  today: string;
}) {
  const [y, m] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const firstWeekday = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // Senin = 0

  const cells: (number | null)[] = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  return (
    <div>
      <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-semibold uppercase text-slate-400">
        {HARI.map((h) => (
          <span key={h}>{h}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (d === null) return <span key={`e${i}`} />;
          const date = `${month}-${String(d).padStart(2, "0")}`;
          const status = statusByDate[date];
          return (
            <motion.span
              key={date}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 + d * 0.012, type: "spring", stiffness: 300, damping: 20 }}
              whileHover={{ scale: 1.15 }}
              title={status ? `${date}: ${status}` : date}
              className={`flex aspect-square items-center justify-center rounded-lg text-xs font-medium ${
                status ? `${DOT[status]} shadow-sm` : "bg-white/70 text-slate-500"
              } ${date === today ? "ring-2 ring-indigo-500 ring-offset-1" : ""}`}
            >
              {d}
            </motion.span>
          );
        })}
      </div>
    </div>
  );
}
