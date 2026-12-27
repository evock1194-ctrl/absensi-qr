"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, GraduationCap, LogOut, ShieldCheck } from "lucide-react";
import { AuthError, AuthShell, googleBtnClass, item } from "./auth-ui";
import { GoogleButton } from "./google-button";

const COPY = {
  siswa: {
    title: "Masuk Siswa",
    subtitle: "Gunakan akun Google Anda",
    icon: GraduationCap,
    steps: ["Masuk dengan Google", "Klaim data dengan NIS + kode, atau daftar ke sekolah", "Buka kartu QR dan riwayat absensi"],
    foot: "Belum punya kode klaim? Minta ke Admin sekolah, atau daftar mandiri memakai kode sekolah setelah masuk.",
    other: { href: "/login/staf", label: "Saya Admin / Operator" },
  },
  staf: {
    title: "Masuk Admin / Operator",
    subtitle: "Gunakan akun Google yang diundang",
    icon: ShieldCheck,
    steps: ["Buka link undangan dari Admin / Super Admin", "Masuk dengan akun Google yang sama dengan email undangan", "Akun otomatis terhubung ke sekolah"],
    foot: "Sekolah baru didaftarkan oleh Super Admin. Belum punya akses? Minta link undangan ke pengelola sekolah Anda.",
    other: { href: "/login/siswa", label: "Saya Siswa" },
  },
} as const;

const ERRORS: Record<string, { text: string; href: string; cta: string }> = {
  siswa: { text: "Akun ini terdaftar sebagai siswa, bukan staf sekolah.", href: "/kartu-saya", cta: "Buka Kartu Saya" },
  staf: { text: "Akun ini terdaftar sebagai staf sekolah, bukan siswa.", href: "/dashboard", cta: "Buka Dashboard" },
};

export function RoleLogin({ role, error }: { role: "siswa" | "staf"; error?: string }) {
  const c = COPY[role];
  const mismatch = error ? ERRORS[error] : undefined;
  return (
    <AuthShell title={c.title} subtitle={c.subtitle} back="/login" backLabel="Pilih peran">
      {mismatch ? (
        <>
          <AuthError>{mismatch.text}</AuthError>
          <div className="space-y-2">
            <Link href={mismatch.href} className="block rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-md">
              {mismatch.cta}
            </Link>
            <form action="/auth/signout" method="post">
              <button className={`${googleBtnClass} gap-2`}>
                <LogOut size={16} /> Keluar &amp; ganti akun
              </button>
            </form>
          </div>
        </>
      ) : (
        <>
          {error && <AuthError>Login gagal. Silakan coba lagi.</AuthError>}
          <motion.div variants={item} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <GoogleButton intent={role} className={googleBtnClass} />
          </motion.div>
          <motion.ol variants={item} className="mt-6 space-y-2 text-left text-sm text-slate-600">
            {c.steps.map((t, i) => (
              <li key={t} className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-bold text-indigo-600">
                  {i + 1}
                </span>
                {t}
              </li>
            ))}
          </motion.ol>
          <motion.p variants={item} className="mt-5 flex items-start gap-2 rounded-xl bg-indigo-50/70 p-3 text-left text-xs text-slate-600">
            <Check size={14} className="mt-0.5 shrink-0 text-indigo-600" />
            {c.foot}
          </motion.p>
          <motion.div variants={item} className="mt-4">
            <Link href={c.other.href} className="text-sm font-semibold text-indigo-600 hover:underline">
              {c.other.label}
            </Link>
          </motion.div>
        </>
      )}
    </AuthShell>
  );
}
