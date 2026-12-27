import { LogOut, QrCode } from "lucide-react";
import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth";
import { btnSecondary } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export default async function SuperLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireSuperAdmin();
  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-gradient-to-b from-white via-indigo-50/50 to-violet-100/60">
      <div className="bg-grid-fade pointer-events-none absolute inset-x-0 top-0 h-96" />
      <div className="pointer-events-none absolute -left-24 top-32 h-72 w-72 rounded-full bg-violet-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 top-[28rem] h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl" />
      <header className="sticky top-0 z-20 border-b border-white/60 bg-white/75 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
          <Link href="/super" className="flex items-center gap-2 font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30">
              <QrCode size={18} />
            </span>
            <span>QR-Hadir</span>
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700">Super Admin</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/" className="text-xs font-semibold text-slate-500 hover:text-indigo-600">
              Beranda
            </Link>
            <span className="hidden truncate text-xs text-slate-500 sm:block">{profile.email}</span>
            <form action="/auth/signout" method="post">
              <SubmitButton className={`${btnSecondary} px-3 py-1.5 text-xs`}>
                <LogOut size={14} /> Keluar
              </SubmitButton>
            </form>
          </div>
        </div>
      </header>
      <main className="relative mx-auto max-w-5xl px-4 py-6"><div className="animate-rise">{children}</div></main>
    </div>
  );
}
