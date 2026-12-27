"use client";
import { useEffect } from "react";
import { animate, motion, useMotionValue, useTransform, type Variants } from "framer-motion";
import { AlertCircle, CheckCircle2, Clock, FileText, HeartPulse } from "lucide-react";

const TONES = {
  hadir: { grad: "from-emerald-500 to-emerald-600", text: "text-emerald-600", Icon: CheckCircle2 },
  terlambat: { grad: "from-orange-400 to-orange-600", text: "text-orange-600", Icon: Clock },
  izin: { grad: "from-amber-400 to-amber-500", text: "text-amber-600", Icon: FileText },
  sakit: { grad: "from-yellow-400 to-amber-500", text: "text-amber-600", Icon: HeartPulse },
  belum: { grad: "from-rose-500 to-rose-600", text: "text-rose-600", Icon: AlertCircle },
} as const;

export type StatTone = keyof typeof TONES;

const list: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.96 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 260, damping: 22 } },
};

function CountUp({ to }: { to: number }) {
  const v = useMotionValue(0);
  const text = useTransform(v, (n) => Math.round(n).toString());
  useEffect(() => {
    const c = animate(v, to, { duration: 0.8, ease: "easeOut" });
    return () => c.stop();
  }, [to, v]);
  return <motion.span>{text}</motion.span>;
}

export function StatCards({ stats, total }: { stats: { label: string; value: number; tone: StatTone }[]; total: number }) {
  return (
    <div className="mb-5">
      <motion.div variants={list} initial="hidden" animate="show" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map(({ label, value, tone }) => {
          const { grad, text, Icon } = TONES[tone];
          return (
            <motion.div
              key={label}
              variants={item}
              whileHover={{ y: -3 }}
              className="relative overflow-hidden rounded-2xl border border-white/70 bg-white/90 p-4 shadow-md shadow-indigo-900/5"
            >
              <span className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br ${grad} text-white shadow-sm`}>
                <Icon size={16} />
              </span>
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <p className={`mt-1 text-3xl font-extrabold ${text}`}>
                <CountUp to={value} />
              </p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-100">
                <motion.div
                  className={`h-full rounded-full bg-gradient-to-r ${grad}`}
                  initial={{ width: 0 }}
                  animate={{ width: total > 0 ? `${Math.round((value / total) * 100)}%` : 0 }}
                  transition={{ duration: 0.9, ease: "easeOut", delay: 0.2 }}
                />
              </div>
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}
