"use client";
import Link from "next/link";
import { motion, useMotionValue, useSpring, useTransform, type Variants } from "framer-motion";
import { ArrowLeft, QrCode, TriangleAlert } from "lucide-react";

export const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } } };
export const item: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

/** Kerangka halaman autentikasi: latar beranimasi + kartu yang miring mengikuti kursor. */
export function AuthShell({
  title,
  subtitle,
  back = "/",
  backLabel = "Beranda",
  wide = false,
  children,
}: {
  title: string;
  subtitle: string;
  back?: string;
  backLabel?: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-4, 4]), { stiffness: 150, damping: 20 });
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [4, -4]), { stiffness: 150, damping: 20 });

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-gradient-to-b from-white via-indigo-50/60 to-violet-100/70 p-4">
      <div className="bg-grid-fade pointer-events-none absolute inset-y-0 right-0 w-full md:w-1/2" />
      <div className="animate-float pointer-events-none absolute -left-16 top-10 h-64 w-64 rounded-full bg-violet-400/30 blur-3xl" />
      <div className="animate-float pointer-events-none absolute -right-10 bottom-10 h-72 w-72 rounded-full bg-indigo-400/30 blur-3xl" style={{ animationDelay: "1.5s" }} />
      <Link
        href={back}
        className="absolute left-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-white/70 hover:text-indigo-600"
      >
        <ArrowLeft size={16} /> {backLabel}
      </Link>
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 140, damping: 18 }}
        style={{ perspective: 900 }}
        className={`relative z-10 w-full ${wide ? "max-w-2xl" : "max-w-sm"}`}
      >
        <motion.div
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            mx.set((e.clientX - r.left) / r.width - 0.5);
            my.set((e.clientY - r.top) / r.height - 0.5);
          }}
          onMouseLeave={() => {
            mx.set(0);
            my.set(0);
          }}
          style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
          className="rounded-3xl border border-white/70 bg-white/80 p-6 text-center shadow-2xl shadow-indigo-900/10 backdrop-blur-md sm:p-8"
        >
          <motion.div variants={container} initial="hidden" animate="show">
            <motion.div variants={item} className="relative mx-auto mb-4 h-16 w-16">
              <span className="absolute inset-0 animate-ping rounded-2xl bg-indigo-400/30 [animation-duration:2.8s]" />
              <motion.span
                whileHover={{ rotate: -8, scale: 1.08 }}
                whileTap={{ scale: 0.95 }}
                className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/40"
              >
                <QrCode size={32} />
                <span className="animate-laser absolute inset-x-2 h-0.5 rounded-full bg-white shadow-[0_0_10px_3px_rgba(196,181,253,0.9)]" />
              </motion.span>
            </motion.div>
            <motion.h1 variants={item} className="text-2xl font-extrabold">
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">{title}</span>
            </motion.h1>
            <motion.p variants={item} className="mb-6 mt-1 text-sm text-slate-500">
              {subtitle}
            </motion.p>
            {children}
          </motion.div>
        </motion.div>
      </motion.div>
    </main>
  );
}

export function AuthError({ children }: { children: React.ReactNode }) {
  return (
    <motion.p
      role="alert"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, x: [0, -8, 8, -6, 6, 0] }}
      transition={{ duration: 0.5, delay: 0.5 }}
      className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-left text-sm text-rose-700"
    >
      <TriangleAlert size={16} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </motion.p>
  );
}

export const googleBtnClass =
  "inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:shadow-md disabled:opacity-60";
