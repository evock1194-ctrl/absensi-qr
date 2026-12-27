"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, GraduationCap, ShieldCheck } from "lucide-react";
import { AuthError, AuthShell, item } from "./auth-ui";

const ROLES = [
  {
    href: "/login/siswa",
    icon: GraduationCap,
    title: "Saya Siswa",
    text: "Lihat kartu QR, riwayat kehadiran, dan ajukan izin atau sakit.",
    tint: "from-sky-500 to-indigo-600",
  },
  {
    href: "/login/staf",
    icon: ShieldCheck,
    title: "Admin / Operator",
    text: "Scan QR, kelola siswa, dan lihat laporan kehadiran sekolah.",
    tint: "from-indigo-600 to-violet-600",
  },
];

export function LoginCard({ error }: { error?: string }) {
  const message =
    error === "profile"
      ? "Login Google berhasil, tetapi data profil tidak ditemukan di database. Pastikan migrasi SQL (supabase/migrations/0001_init.sql) sudah dijalankan, lalu coba lagi."
      : error
        ? "Login gagal. Silakan coba lagi."
        : null;
  return (
    <AuthShell title="Masuk ke QR-Hadir" subtitle="Pilih peran Anda untuk melanjutkan" wide>
      {message && <AuthError>{message}</AuthError>}
      <div className="grid gap-4 sm:grid-cols-2">
        {ROLES.map(({ href, icon: Icon, title, text, tint }) => (
          <motion.div key={href} variants={item} whileHover={{ y: -4, scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Link
              href={href}
              className="group flex h-full flex-col items-center rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm transition hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-500/10"
            >
              <span className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${tint} text-white shadow-md`}>
                <Icon size={28} />
              </span>
              <span className="mt-4 text-base font-bold text-slate-900">{title}</span>
              <span className="mt-1 text-sm text-slate-500">{text}</span>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-indigo-600">
                Lanjut <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </motion.div>
        ))}
      </div>
    </AuthShell>
  );
}
