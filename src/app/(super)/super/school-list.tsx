"use client";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import { ChevronRight, School, Users } from "lucide-react";

export interface SchoolStat {
  id: string;
  name: string;
  admins: number;
  operators: number;
  online: number;
  pending: number;
  students: number;
}

const list: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 260, damping: 22 } },
};

export function SchoolList({ schools }: { schools: SchoolStat[] }) {
  return (
    <motion.ul variants={list} initial="hidden" animate="show" className="grid gap-3 md:grid-cols-2">
      {schools.map((s) => (
        <motion.li key={s.id} variants={item} whileHover={{ y: -3 }} whileTap={{ scale: 0.99 }}>
          <Link
            href={`/super/${s.id}`}
            className="group flex items-center gap-3 rounded-2xl border border-white/70 bg-white/90 p-4 shadow-md shadow-indigo-900/5 transition hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-500/10"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30">
              <School size={22} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold text-slate-900">{s.name}</span>
              <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                <span>{s.admins} admin</span>
                <span>{s.operators} operator</span>
                <span className="inline-flex items-center gap-1">
                  <Users size={12} /> {s.students} siswa
                </span>
              </span>
              {s.pending > 0 && <span className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">{s.pending} undangan menunggu</span>}
            </span>
            {s.online > 0 && (
              <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                {s.online} aktif
              </span>
            )}
            <ChevronRight size={18} className="shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-indigo-600" />
          </Link>
        </motion.li>
      ))}
    </motion.ul>
  );
}
