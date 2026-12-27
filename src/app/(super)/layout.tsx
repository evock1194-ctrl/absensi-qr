import { LogOut, QrCode } from "lucide-react";
import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth";
import { btnSecondary } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export default async function SuperLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireSuperAdmin();
  return (
    <div className="min-h-dvh bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
          <Link href="/super" className="flex items-center gap-2 font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
              <QrCode size={18} />
            </span>
            <span>QR-Hadir</span>
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700">Super Admin</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden truncate text-xs text-slate-500 sm:block">{profile.email}</span>
            <form action="/auth/signout" method="post">
              <SubmitButton className={`${btnSecondary} px-3 py-1.5 text-xs`}>
                <LogOut size={14} /> Keluar
              </SubmitButton>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
