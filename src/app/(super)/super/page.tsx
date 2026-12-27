import Link from "next/link";
import { ChevronRight, School } from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth";
import { AutoRefresh } from "@/components/auto-refresh";
import { SubmitButton } from "@/components/submit-button";
import { btnPrimary, card, input, label, Notice, PageHeader } from "@/components/ui";
import { createSchoolBySuper } from "./actions";

interface Stat {
  id: string;
  name: string;
  created_at: string;
  admins: number;
  operators: number;
  online: number;
  pending: number;
  students: number;
}

export default async function SuperPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { supabase } = await requireSuperAdmin();
  const sp = await searchParams;
  const { data } = await supabase.rpc("super_school_stats");
  const schools = (data ?? []) as Stat[];

  return (
    <div className="space-y-5">
      <AutoRefresh seconds={30} />
      <PageHeader title="Sekolah" subtitle={`${schools.length} sekolah terdaftar`} />
      {sp.ok && <Notice kind="success">{sp.ok}</Notice>}
      {sp.error && <Notice kind="error">{sp.error}</Notice>}

      <form action={createSchoolBySuper} className={`${card} grid gap-3 p-4 sm:grid-cols-[1fr_auto]`}>
        <div>
          <label htmlFor="name" className={label}>
            Daftarkan sekolah baru
          </label>
          <input id="name" name="name" required minLength={3} maxLength={150} placeholder="SMA Negeri 1 Bojonegoro" className={input} />
        </div>
        <SubmitButton className={`${btnPrimary} self-end`}>Buat sekolah</SubmitButton>
      </form>

      {schools.length === 0 ? (
        <div className={`${card} p-8 text-center text-sm text-slate-500`}>Belum ada sekolah. Buat sekolah pertama di atas.</div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {schools.map((s) => (
            <li key={s.id}>
              <Link href={`/super/${s.id}`} className={`${card} group flex items-center gap-3 p-4 transition hover:border-indigo-300 hover:shadow-md`}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                  <School size={22} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-slate-900">{s.name}</span>
                  <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-slate-500">
                    <span>{s.admins} admin</span>
                    <span>{s.operators} operator</span>
                    <span>{s.students} siswa</span>
                    {s.pending > 0 && <span className="font-medium text-amber-600">{s.pending} undangan menunggu</span>}
                  </span>
                </span>
                {s.online > 0 && (
                  <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> {s.online} aktif
                  </span>
                )}
                <ChevronRight size={18} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
