import { requireSuperAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AutoRefresh } from "@/components/auto-refresh";
import { SubmitButton } from "@/components/submit-button";
import { btnPrimary, card, input, label, Notice, PageHeader } from "@/components/ui";
import { createSchoolBySuper } from "./actions";
import { SchoolList, type SchoolStat } from "./school-list";

type Stat = SchoolStat & { created_at: string };

export default async function SuperPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const [, { data }] = await Promise.all([requireSuperAdmin(), supabase.rpc("super_school_stats")]);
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
        <SchoolList schools={schools} />
      )}
    </div>
  );
}
