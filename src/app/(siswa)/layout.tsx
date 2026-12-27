import Link from "next/link";
import { LogOut, QrCode } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { MotionRoot } from "@/components/motion-root";
import { SiswaNav } from "@/components/siswa-nav";

export default async function SiswaLayout({ children }: { children: React.ReactNode }) {
  const { tenant } = await requireStudent();
  return (
    <MotionRoot>
      <div className="relative min-h-dvh overflow-x-hidden bg-gradient-to-b from-white via-indigo-50/60 to-violet-100/70 pb-28">
        <div className="bg-grid-fade pointer-events-none absolute inset-x-0 top-0 h-80" />
        <div className="animate-float pointer-events-none absolute -left-20 top-24 h-64 w-64 rounded-full bg-violet-400/25 blur-3xl" />
        <div className="animate-float pointer-events-none absolute -right-16 top-96 h-64 w-64 rounded-full bg-indigo-400/25 blur-3xl" style={{ animationDelay: "1.5s" }} />
        <header className="sticky top-0 z-20 border-b border-white/60 bg-white/70 backdrop-blur-md">
          <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-4 py-3">
            <Link href="/" title="Ke beranda" className="flex min-w-0 items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30">
                <QrCode size={18} />
              </span>
              <div className="min-w-0 leading-tight">
                <p className="text-sm font-bold text-slate-900">QR-Hadir</p>
                <p className="truncate text-[11px] text-slate-500">{tenant.name}</p>
              </div>
            </Link>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="flex items-center gap-1 rounded-xl border border-white/70 bg-white/70 px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:bg-white"
              >
                <LogOut size={14} /> Keluar
              </button>
            </form>
          </div>
        </header>
        <main className="relative mx-auto max-w-md px-4 py-5">{children}</main>
        <SiswaNav />
      </div>
    </MotionRoot>
  );
}
