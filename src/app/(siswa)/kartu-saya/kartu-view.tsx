"use client";
import Link from "next/link";
import { useEffect } from "react";
import { animate, motion, useMotionValue, useTransform, type Variants } from "framer-motion";
import { Camera, CheckCircle2, ChevronLeft, ChevronRight, FileText, Sparkles } from "lucide-react";
import { QrImage } from "@/components/qr-image";
import { StatusBadge } from "@/components/ui";
import type { AttendanceStatus } from "@/lib/types";

const list: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const rise: Variants = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } } };
const glass = "rounded-3xl border border-white/70 bg-white/80 shadow-xl shadow-indigo-900/5 backdrop-blur-md";

function CountUp({ to, className }: { to: number; className?: string }) {
  const v = useMotionValue(0);
  const text = useTransform(v, (n) => Math.round(n).toString());
  useEffect(() => {
    const c = animate(v, to, { duration: 1, ease: "easeOut" });
    return () => c.stop();
  }, [to, v]);
  return <motion.span className={className}>{text}</motion.span>;
}

/** Kartu utama: identitas siswa + QR dengan efek pemindai. */
export function HeroCard({
  name, nis, className, photoUrl, qrToken, active, todayStatus, todayTime, hasPhoto,
}: {
  name: string; nis: string; className: string; photoUrl?: string; qrToken: string; active: boolean;
  todayStatus: AttendanceStatus | null; todayTime: string | null; hasPhoto: boolean;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 140, damping: 18 }}
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 p-5 text-white shadow-2xl shadow-indigo-600/30"
    >
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-12 -left-10 h-44 w-44 rounded-full bg-fuchsia-400/25 blur-3xl" />
      <div className="relative flex items-center gap-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/20 text-lg font-bold ring-2 ring-white/60">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl} alt="" width={56} height={56} className="h-full w-full object-cover" />
          ) : (
            name.slice(0, 1).toUpperCase()
          )}
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-1 text-xs text-indigo-100">
            <Sparkles size={12} /> Halo,
          </p>
          <h1 className="truncate text-lg font-extrabold leading-tight">{name}</h1>
          <p className="text-xs text-indigo-100">
            NIS {nis} · {className}
          </p>
        </div>
      </div>

      <div className="relative mt-5 flex flex-col items-center">
        {active ? (
          <>
            <div className="relative rounded-3xl bg-white p-2 shadow-2xl shadow-indigo-900/40">
              <motion.span
                aria-hidden
                className="absolute -inset-2 -z-10 rounded-[2rem] bg-white/30 blur-xl"
                animate={{ opacity: [0.4, 0.9, 0.4] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
              />
              <QrImage value={qrToken} size={200} />
              <span className="animate-laser pointer-events-none absolute inset-x-3 h-0.5 rounded-full bg-violet-500 shadow-[0_0_14px_4px_rgba(139,92,246,0.7)]" />
              {["left-1 top-1 border-l-4 border-t-4 rounded-tl-2xl", "right-1 top-1 border-r-4 border-t-4 rounded-tr-2xl", "bottom-1 left-1 border-b-4 border-l-4 rounded-bl-2xl", "bottom-1 right-1 border-b-4 border-r-4 rounded-br-2xl"].map((c) => (
                <span key={c} className={`pointer-events-none absolute h-6 w-6 border-indigo-600 ${c}`} />
              ))}
            </div>
            <p className="mt-3 text-center text-xs text-indigo-100">Tunjukkan QR ini ke petugas. Naikkan kecerahan layar.</p>
          </>
        ) : (
          <p className="w-full rounded-2xl bg-rose-500/30 p-4 text-center text-sm">Akun siswa nonaktif. Hubungi Admin sekolah.</p>
        )}
        <div className="mt-4 flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-sm backdrop-blur">
          <span className="text-indigo-100">Hari ini</span>
          {todayStatus ? (
            <>
              <StatusBadge status={todayStatus} />
              <span className="text-xs text-indigo-100">{todayTime ?? ""}</span>
            </>
          ) : (
            <span className="font-semibold">Belum absen</span>
          )}
        </div>
      </div>

      <div className="relative mt-4 grid grid-cols-2 gap-2">
        <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
          <Link href="/izin-saya" className="flex items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2.5 text-xs font-bold text-indigo-700 shadow-md">
            <FileText size={15} /> Ajukan izin / sakit
          </Link>
        </motion.div>
        <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
          <Link href="/profil-saya" className="flex items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3 py-2.5 text-xs font-bold text-white backdrop-blur">
            <Camera size={15} /> {hasPhoto ? "Ubah profil" : "Tambah foto"}
          </Link>
        </motion.div>
      </div>
    </motion.section>
  );
}

const STAT_STYLE = {
  Hadir: "from-emerald-500 to-emerald-600",
  Terlambat: "from-orange-400 to-orange-600",
  Izin: "from-amber-400 to-amber-500",
  Sakit: "from-yellow-400 to-amber-500",
  Alpha: "from-rose-500 to-rose-600",
} as const;

/** Ringkasan bulan: cincin persentase + angka per status + kalender. */
export function MonthPanel({
  monthLabel, prev, next, hasNext, pct, efektif, stats, children,
}: {
  monthLabel: string; prev: string; next: string; hasNext: boolean; pct: number | null; efektif: number;
  stats: { label: keyof typeof STAT_STYLE; value: number }[]; children: React.ReactNode;
}) {
  const R = 30;
  const C = 2 * Math.PI * R;
  return (
    <motion.section variants={rise} initial="hidden" animate="show" className={`${glass} p-4`}>
      <div className="mb-3 flex items-center justify-between">
        <motion.div whileTap={{ scale: 0.9 }}>
          <Link href={`/kartu-saya?bulan=${prev}`} className="block rounded-xl p-1.5 text-slate-500 hover:bg-indigo-50" aria-label="Bulan sebelumnya">
            <ChevronLeft size={20} />
          </Link>
        </motion.div>
        <h2 className="text-sm font-bold text-slate-800">{monthLabel}</h2>
        {hasNext ? (
          <motion.div whileTap={{ scale: 0.9 }}>
            <Link href={`/kartu-saya?bulan=${next}`} className="block rounded-xl p-1.5 text-slate-500 hover:bg-indigo-50" aria-label="Bulan berikutnya">
              <ChevronRight size={20} />
            </Link>
          </motion.div>
        ) : (
          <span className="p-1.5 text-slate-200">
            <ChevronRight size={20} />
          </span>
        )}
      </div>
      <div className="mb-4 flex items-center gap-4">
        <div className="relative h-20 w-20 shrink-0">
          <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90">
            <circle cx="36" cy="36" r={R} fill="none" stroke="#e0e7ff" strokeWidth="7" />
            <motion.circle
              cx="36" cy="36" r={R} fill="none" stroke="url(#ring)" strokeWidth="7" strokeLinecap="round"
              strokeDasharray={C}
              initial={{ strokeDashoffset: C }}
              animate={{ strokeDashoffset: C * (1 - (pct ?? 0) / 100) }}
              transition={{ duration: 1.2, ease: "easeOut" }}
            />
            <defs>
              <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#4F46E5" />
                <stop offset="100%" stopColor="#7C3AED" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-base font-extrabold leading-none text-indigo-700">{pct === null ? "-" : <><CountUp to={pct} />%</>}</span>
            <span className="text-[9px] font-medium text-slate-500">hadir</span>
          </div>
        </div>
        <div className="grid flex-1 grid-cols-5 gap-1.5 text-center">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.15 + i * 0.06, type: "spring", stiffness: 260, damping: 18 }}
              className={`rounded-xl bg-gradient-to-b ${STAT_STYLE[s.label]} px-0.5 py-2 text-white shadow-sm`}
            >
              <CountUp to={s.value} className="block text-base font-extrabold leading-none" />
              <span className="text-[9px] font-medium opacity-90">{s.label}</span>
            </motion.div>
          ))}
        </div>
      </div>
      {children}
      <p className="mt-3 text-[11px] text-slate-400">{efektif} hari efektif bulan ini. Alpha mencakup hari tanpa catatan kehadiran.</p>
    </motion.section>
  );
}

export function HistoryList({ items }: { items: { date: string; status: AttendanceStatus; time: string | null }[] }) {
  return (
    <section className={glass}>
      <h2 className="border-b border-slate-100 px-4 py-3 text-sm font-bold text-slate-700">Riwayat bulan ini</h2>
      <motion.ul variants={list} initial="hidden" animate="show" className="divide-y divide-slate-100">
        {items.map((a) => (
          <motion.li key={a.date} variants={rise} className="flex items-center justify-between px-4 py-2.5 text-sm">
            <span className="flex items-center gap-2 text-slate-700">
              <CheckCircle2 size={15} className="text-indigo-400" /> {a.date}
            </span>
            <span className="flex items-center gap-2">
              <span className="text-xs text-slate-500">{a.time ?? "-"}</span>
              <StatusBadge status={a.status} />
            </span>
          </motion.li>
        ))}
        {items.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">Belum ada riwayat.</li>}
      </motion.ul>
    </section>
  );
}
