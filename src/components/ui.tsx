import type { AttendanceStatus } from "@/lib/types";

export const btn =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:opacity-50";
export const btnPrimary = `${btn} bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25 hover:shadow-lg hover:shadow-indigo-500/35 hover:brightness-110`;
export const btnSecondary = `${btn} border border-slate-200 bg-white text-slate-700 shadow-sm hover:border-indigo-200 hover:bg-indigo-50/50`;
export const btnDanger = `${btn} border border-rose-200 bg-white text-rose-600 hover:bg-rose-50`;
export const input =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200";
/** Kartu konten. Tanpa backdrop-blur agar daftar panjang tetap ringan. */
export const card = "rounded-2xl border border-white/70 bg-white/90 shadow-md shadow-indigo-900/5";
/** Permukaan kaca (header, navigasi, panel kecil). Jangan dipakai berulang di daftar panjang. */
export const glass = "border border-white/70 bg-white/75 shadow-xl shadow-indigo-900/10 backdrop-blur-md";
export const cardGlass = "rounded-3xl border border-white/70 bg-white/80 shadow-xl shadow-indigo-900/5 backdrop-blur-md";
export const label = "mb-1 block text-xs font-semibold text-slate-600";
const STATUS_STYLE: Record<AttendanceStatus | "belum", { text: string; cls: string }> = {
  hadir: { text: "Hadir", cls: "bg-emerald-100 text-emerald-700" },
  terlambat: { text: "Terlambat", cls: "bg-orange-100 text-orange-700" },
  izin: { text: "Izin", cls: "bg-amber-100 text-amber-700" },
  sakit: { text: "Sakit", cls: "bg-amber-100 text-amber-700" },
  alpha: { text: "Alpha", cls: "bg-rose-100 text-rose-700" },
  belum: { text: "Belum hadir", cls: "bg-rose-100 text-rose-700" },
};

export function StatusBadge({ status }: { status: AttendanceStatus | null }) {
  const s = STATUS_STYLE[status ?? "belum"];
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.cls}`}>{s.text}</span>;
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="h-9 w-1.5 rounded-full bg-gradient-to-b from-indigo-600 to-violet-600" aria-hidden />
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">{title}</h1>
          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
export function Notice({ kind, children }: { kind: "error" | "success"; children: React.ReactNode }) {
  const cls = kind === "error" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700";
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`animate-rise mb-4 rounded-xl border px-4 py-3 text-sm ${cls}`}>
      {children}
    </div>
  );
}
