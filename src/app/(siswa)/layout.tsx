import { LogOut, QrCode } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { SiswaNav } from "@/components/siswa-nav";

export default async function SiswaLayout({ children }: { children: React.ReactNode }) {
  const { tenant } = await requireStudent();
  return (
    <div className="min-h-dvh bg-slate-50 pb-20">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <QrCode size={18} />
          </span>
          <p className="truncate text-sm font-bold text-slate-900">{tenant.name}</p>
        </div>
        <form action="/auth/signout" method="post">
          <button type="submit" className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100">
            <LogOut size={15} /> Keluar
          </button>
        </form>
      </header>
      <main className="mx-auto max-w-md px-4 py-5">{children}</main>
      <SiswaNav />
    </div>
  );
}
