import { QrCode } from "lucide-react";
import { requireStudent } from "@/lib/auth";

export default async function SiswaLayout({ children }: { children: React.ReactNode }) {
  const { tenant } = await requireStudent();
  return (
    <div className="min-h-dvh bg-slate-50">
      <header className="flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
          <QrCode size={18} />
        </span>
        <p className="truncate text-sm font-bold text-slate-900">{tenant.name}</p>
      </header>
      <main className="mx-auto max-w-md px-4 py-6">{children}</main>
    </div>
  );
}
