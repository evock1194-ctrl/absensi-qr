"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import {
  ArrowRight, BarChart3, Check, CheckCircle2, ChevronDown, GraduationCap, LogOut, Menu, QrCode, ShieldCheck, Smartphone, X, Zap,
} from "lucide-react";

export interface LandingUser {
  name: string;
  email: string;
  avatar: string | null;
  /** Tujuan tombol utama sesuai peran (dashboard, kartu saya, panel super admin, dst). */
  href: string;
  label: string;
  /** Label singkat untuk navbar agar tidak sesak. */
  short: string;
}

function UserChip({ user }: { user: LandingUser }) {
  return (
    <span className="flex min-w-0 items-center gap-2 rounded-full border border-white/70 bg-white/80 py-1 pl-1 pr-1 text-sm font-semibold text-slate-700 shadow-sm xl:pr-3">
      <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-indigo-100 text-xs font-bold text-indigo-600">
        {user.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.avatar} alt="" width={28} height={28} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
        ) : (
          user.name.slice(0, 1).toUpperCase()
        )}
      </span>
      <span className="hidden max-w-[140px] truncate xl:inline">{user.name}</span>
    </span>
  );
}

function SignOutButton({ className = "" }: { className?: string }) {
  return (
    <form action="/auth/signout" method="post" className="flex">
      <button type="submit" title="Keluar" aria-label="Keluar" className={`flex items-center justify-center rounded-xl p-2 text-slate-500 transition hover:bg-white hover:text-rose-600 ${className}`}>
        <LogOut size={18} />
      </button>
    </form>
  );
}

const NAV = [
  { href: "#fitur", label: "Fitur" },
  { href: "#cara-kerja", label: "Cara Kerja" },
  { href: "#harga", label: "Harga" },
  { href: "#testimoni", label: "Testimoni" },
  { href: "#faq", label: "FAQ" },
];

const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.1 } } };
const item: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

function Navbar({ user }: { user: LandingUser | null }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all ${
        scrolled || open ? "border-b border-white/60 bg-white/80 shadow-sm backdrop-blur-md" : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
            <QrCode size={20} />
          </span>
          QR-Hadir
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 lg:flex xl:gap-8">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="transition hover:text-indigo-600">{n.label}</a>
          ))}
        </nav>
        <div className="hidden shrink-0 items-center gap-2 lg:flex xl:gap-3">
          {user ? (
            <>
              <UserChip user={user} />
              <Link
                href={user.href}
                className="whitespace-nowrap rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:shadow-lg"
              >
                {user.short}
              </Link>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/login/siswa" className="px-3 py-2 text-sm font-semibold text-slate-700 hover:text-indigo-600">Masuk Siswa</Link>
              <Link
                href="/login/staf"
                className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:shadow-lg"
              >
                Admin / Operator
              </Link>
            </>
          )}
        </div>
        <button
          className="rounded-lg p-2 text-slate-700 lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Tutup menu" : "Buka menu"}
          aria-expanded={open}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {open && (
        <div className="space-y-1 border-t border-slate-100 px-4 pb-4 pt-2 lg:hidden">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50">
              {n.label}
            </a>
          ))}
          {user ? (
            <div className="space-y-2 pt-2">
              <p className="px-1 text-xs text-slate-500">
                Masuk sebagai <strong className="text-slate-700">{user.name}</strong>
              </p>
              <div className="flex gap-2">
                <Link href={user.href} className="flex flex-1 items-center justify-center rounded-xl bg-indigo-600 py-2.5 text-center text-sm font-semibold text-white">{user.label}</Link>
                <SignOutButton className="h-full border border-slate-200 bg-white px-3" />
              </div>
            </div>
          ) : (
            <div className="flex gap-2 pt-2">
              <Link href="/login/siswa" className="flex-1 rounded-xl border border-slate-200 bg-white py-2 text-center text-sm font-semibold text-slate-700">Masuk Siswa</Link>
              <Link href="/login/staf" className="flex-1 rounded-xl bg-indigo-600 py-2 text-center text-sm font-semibold text-white">Admin / Operator</Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

const AVATARS = ["bg-indigo-400", "bg-violet-400", "bg-fuchsia-400", "bg-sky-400"];

function Avatars({ n, size = "h-7 w-7" }: { n: number; size?: string }) {
  return (
    <div className="flex -space-x-2">
      {AVATARS.slice(0, n).map((c, i) => (
        <span key={i} className={`${size} ${c} rounded-full border-2 border-white`} />
      ))}
    </div>
  );
}

const glass = "rounded-2xl border border-white/70 bg-white/80 shadow-xl shadow-indigo-900/10 backdrop-blur-md";

function PhoneVisual() {
  return (
    <div className="relative mx-auto flex h-[520px] w-full max-w-md items-center justify-center sm:h-[560px]">
      {/* orbs */}
      <div className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-400/40 blur-3xl" />
      <div className="absolute right-2 top-6 h-32 w-32 rounded-full bg-indigo-400/40 blur-2xl" />
      <motion.div
        className="absolute right-0 top-14 hidden text-emerald-500 sm:block"
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
      >
        <CheckCircle2 size={28} />
      </motion.div>

      {/* phone */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        style={{ perspective: 1000 }}
        className="relative z-10"
      >
        <div
          className="h-[430px] w-[215px] rounded-[2.4rem] border-[6px] border-slate-900 bg-slate-900 shadow-2xl shadow-indigo-900/40 sm:h-[470px] sm:w-[235px]"
          style={{ transform: "rotateY(-12deg) rotateX(4deg) rotate(3deg)" }}
        >
          <div className="relative flex h-full flex-col items-center overflow-hidden rounded-[1.9rem] bg-gradient-to-b from-indigo-600 to-violet-700 px-4 pt-6 text-white">
            <span className="absolute top-2 h-4 w-16 rounded-full bg-slate-900" />
            <p className="mt-4 text-xs font-semibold tracking-wide">Pindai QR Code</p>
            <div className="relative mt-5 flex h-40 w-40 items-center justify-center rounded-2xl border-2 border-white/80 bg-white/10 sm:h-44 sm:w-44">
              <QrCode size={96} className="text-white/90" strokeWidth={1.5} />
              <div className="animate-laser absolute inset-x-2 h-0.5 rounded-full bg-white shadow-[0_0_14px_4px_rgba(196,181,253,0.9)]" />
            </div>
            <p className="mt-5 text-center text-[11px] text-indigo-100">Arahkan kamera ke kartu QR siswa</p>
            <span className="mt-4 rounded-full bg-white/20 px-3 py-1 text-[10px] font-medium">XII-IPA 1</span>
          </div>
        </div>
      </motion.div>

      {/* card 1 */}
      <div className="animate-float absolute left-0 top-10 z-20" style={{ animationDelay: "0s" }}>
        <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 }} className={`${glass} w-44 p-3 sm:w-48`}>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-600"><Check size={12} /></span>
            Siswa Hadir
          </div>
          <div className="mt-2 flex items-center gap-2">
            <Avatars n={3} size="h-6 w-6" />
            <span className="text-xs font-bold text-slate-900">+24 Siswa</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-indigo-100">
            <div className="animate-fill h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600" style={{ width: 0, ["--fill" as string]: "98%" }} />
          </div>
          <p className="mt-1 text-[10px] text-slate-500">Kehadiran: 98%</p>
        </motion.div>
      </div>

      {/* card 2 */}
      <div className="animate-float absolute bottom-16 left-0 z-20" style={{ animationDelay: "1.3s" }}>
        <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.8 }} className={`${glass} w-40 p-3 sm:w-44`}>
          <p className="text-[10px] text-slate-500">Kehadiran Kelas</p>
          <p className="text-sm font-bold text-slate-900">XII-IPA 1</p>
          <div className="mt-2 h-1 rounded-full bg-indigo-100"><div className="h-full w-2/3 rounded-full bg-indigo-500" /></div>
          <p className="mt-1 text-[10px] font-medium text-indigo-600">Tersimpan</p>
        </motion.div>
      </div>

      {/* card 3 */}
      <div className="animate-float absolute bottom-6 right-0 z-20" style={{ animationDelay: "2.4s" }}>
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 15, delay: 1.1 }}
          className={`${glass} flex items-center gap-2 p-3`}
        >
          <span className="h-8 w-8 rounded-full bg-violet-400" />
          <div>
            <p className="text-xs font-semibold text-slate-900">Ahmad Fauzi · 07:15 WIB</p>
            <p className="text-[11px] font-semibold text-emerald-600">✓ Hadir</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function Hero({ user }: { user: LandingUser | null }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-white via-white to-violet-100/70 pt-28 sm:pt-32">
      <div className="bg-grid-fade pointer-events-none absolute inset-y-0 right-0 w-full md:w-1/2" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 sm:px-6 lg:grid-cols-2 lg:pb-24">
        <motion.div variants={container} initial="hidden" animate="show" className="text-center lg:text-left">
          <motion.span variants={item} className="inline-block rounded-full border border-indigo-100 bg-white/80 px-4 py-1.5 text-xs font-semibold text-indigo-600 shadow-sm backdrop-blur">
            ✨ Sistem Absensi Digital Terkini
          </motion.span>
          <motion.h1 variants={item} className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">QR-Hadir</span>
            <br />
            <span className="text-slate-900">Absensi Kelas Berbasis QR Code</span>
          </motion.h1>
          <motion.p variants={item} className="mx-auto mt-5 max-w-xl text-base text-slate-600 sm:text-lg lg:mx-0">
            Solusi absensi digital praktis, cepat, dan akurat untuk sekolah &amp; kampus. Catat kehadiran siswa secara real-time dalam hitungan detik tanpa kertas.
          </motion.p>
          <motion.div variants={item} className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:justify-center lg:justify-start">
            {user ? (
              <>
                <div className="flex flex-col items-stretch gap-2 sm:items-center lg:items-start">
                  <Link
                    href={user.href}
                    className="group inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition duration-200 hover:scale-[1.03] hover:shadow-xl hover:shadow-indigo-500/40"
                  >
                    {user.label}
                    <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                  </Link>
                  <p className="break-all text-center text-xs text-slate-500 lg:text-left">
                    Masuk sebagai <strong className="text-slate-700">{user.email}</strong>
                  </p>
                </div>
              </>
            ) : (
              <>
                <Link
                  href="/login/siswa"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
                >
                  <GraduationCap size={17} className="text-indigo-600" /> Masuk Siswa
                </Link>
                <Link
                  href="/login/staf"
                  className="group inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition duration-200 hover:scale-[1.03] hover:shadow-xl hover:shadow-indigo-500/40"
                >
                  Admin / Operator
                  <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                </Link>
              </>
            )}
          </motion.div>
          <motion.ul variants={item} className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-slate-600 lg:justify-start">
            {["Real-time Tracking", "Rekap Otomatis", "Anti-Manipulasi"].map((t) => (
              <li key={t} className="flex items-center gap-1.5"><Check size={15} className="text-emerald-500" />{t}</li>
            ))}
          </motion.ul>
          <motion.div variants={item} className="mt-8 flex items-center justify-center gap-3 lg:justify-start">
            <Avatars n={3} size="h-9 w-9" />
            <p className="text-sm text-slate-600">Dipercaya oleh <b className="text-slate-900">500+ Institusi Pendidikan</b></p>
          </motion.div>
        </motion.div>
        <PhoneVisual />
      </div>
    </section>
  );
}

const FEATURES = [
  { icon: Zap, title: "Real-time Tracking", text: "Kehadiran tercatat dan tampil di dashboard saat QR dipindai." },
  { icon: BarChart3, title: "Rekap Otomatis", text: "Laporan kehadiran per kelas siap diekspor tanpa input manual." },
  { icon: ShieldCheck, title: "Anti-Manipulasi", text: "Setiap siswa punya QR unik sehingga titip absen sulit dilakukan." },
];
const STEPS = [
  { icon: Smartphone, title: "Masuk dengan Google", text: "Operator masuk lewat link undangan, siswa lewat kode klaim atau pendaftaran sekolah." },
  { icon: QrCode, title: "Pindai QR", text: "Operator memindai kartu QR siswa saat masuk kelas." },
  { icon: BarChart3, title: "Pantau & Rekap", text: "Lihat kehadiran langsung dan unduh laporan." },
];
const FAQ = [
  { q: "Apakah perlu aplikasi tambahan?", a: "Tidak. QR-Hadir berjalan di browser pada ponsel maupun komputer." },
  { q: "Bagaimana siswa mendapatkan kartu QR?", a: "Siswa mendaftar atau mengeklaim akun, lalu kartu QR pribadi tersedia di halaman Kartu Saya." },
  { q: "Apakah data bisa diekspor?", a: "Ya, laporan kehadiran dapat diekspor dari halaman Laporan." },
];

function Sections({ user }: { user: LandingUser | null }) {
  return (
    <>
      <section id="fitur" className="scroll-mt-20 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-bold text-slate-900">Fitur Utama</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-slate-100 bg-gradient-to-b from-white to-violet-50/60 p-6 shadow-sm">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600"><Icon size={22} /></span>
                <h3 className="mt-4 font-semibold text-slate-900">{title}</h3>
                <p className="mt-1 text-sm text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="cara-kerja" className="scroll-mt-20 bg-violet-50/60 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-bold text-slate-900">Cara Kerja</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <div key={title} className={`${glass} p-6`}>
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">{i + 1}</span>
                  <Icon size={20} className="text-indigo-600" />
                </div>
                <h3 className="mt-4 font-semibold text-slate-900">{title}</h3>
                <p className="mt-1 text-sm text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="harga" className="scroll-mt-20 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-md px-4 text-center sm:px-6">
          <h2 className="text-3xl font-bold text-slate-900">Harga</h2>
          <div className="mt-8 rounded-2xl border border-indigo-100 bg-gradient-to-b from-white to-violet-50 p-8 shadow-lg shadow-indigo-900/5">
            <p className="text-sm font-semibold text-indigo-600">Gratis</p>
            <p className="mt-1 text-4xl font-extrabold text-slate-900">Rp 0</p>
            <ul className="mt-5 space-y-2 text-left text-sm text-slate-600">
              {["Absensi QR tanpa batas", "Rekap & ekspor laporan", "Akses operator dan siswa"].map((t) => (
                <li key={t} className="flex items-center gap-2"><Check size={16} className="text-emerald-500" />{t}</li>
              ))}
            </ul>
            <Link href={user ? user.href : "/login"} className="mt-6 block rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3 text-sm font-semibold text-white">{user ? user.label : "Masuk"}</Link>
            <p className="mt-3 text-xs text-slate-500">Sekolah baru didaftarkan oleh Super Admin.</p>
          </div>
        </div>
      </section>

      <section id="testimoni" className="scroll-mt-20 bg-violet-50/60 py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="text-3xl font-bold text-slate-900">Testimoni</h2>
          <figure className={`${glass} mt-8 p-6`}>
            <blockquote className="text-slate-700">“Absensi jadi jauh lebih cepat. Rekap kehadiran langsung tersedia tanpa perlu menghitung manual.”</blockquote>
            <figcaption className="mt-3 text-sm font-semibold text-slate-900">Guru Wali Kelas</figcaption>
          </figure>
        </div>
      </section>

      <section id="faq" className="scroll-mt-20 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-bold text-slate-900">FAQ</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map(({ q, a }) => (
              <details key={q} className="group rounded-xl border border-slate-200 bg-white p-4">
                <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-slate-900">
                  {q}
                  <ChevronDown size={18} className="shrink-0 text-slate-400 transition group-open:rotate-180" />
                </summary>
                <p className="mt-2 text-sm text-slate-600">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-100 bg-white py-8 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} QR-Hadir
      </footer>
    </>
  );
}

export function Landing({ user }: { user: LandingUser | null }) {
  return (
    <div className="overflow-x-hidden">
      <Navbar user={user} />
      <main>
        <Hero user={user} />
        <Sections user={user} />
      </main>
    </div>
  );
}
