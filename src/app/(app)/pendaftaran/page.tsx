import { Check, X } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SubmitButton } from "@/components/submit-button";
import { btnDanger, btnPrimary, card, input, Notice, PageHeader } from "@/components/ui";
import type { RegistrationRow } from "@/lib/types";
import { reviewRegistration } from "./actions";

export default async function PendaftaranPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const [, { data }] = await Promise.all([requireAdmin(), supabase
    .from("student_registrations")
    .select("id,class_id,nis,full_name,email,account_name,status,note,created_at,classes(name,academic_year)")
    .eq("status", "pending")
    .order("created_at")
    .limit(200)]);
  const rows = (data ?? []) as unknown as RegistrationRow[];

  // Tandai NIS yang cocok dengan data impor (belum punya akun) atau sudah dipakai akun lain.
  const nises = [...new Set(rows.map((r) => r.nis))];
  const { data: existing } = nises.length
    ? await supabase.from("students").select("nis,user_id,full_name").in("nis", nises)
    : { data: [] as { nis: string; user_id: string | null; full_name: string }[] };
  const byNis = new Map((existing ?? []).map((s) => [s.nis.toLowerCase(), s]));

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Pendaftaran Siswa" subtitle="Setujui atau tolak siswa yang mendaftar mandiri" />
      {sp.ok && <Notice kind="success">{sp.ok}</Notice>}
      {sp.error && <Notice kind="error">{sp.error}</Notice>}

      <ul className="space-y-3">
        {rows.map((r) => {
          const match = byNis.get(r.nis.toLowerCase());
          return (
            <li key={r.id} className={`${card} p-4`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">{r.full_name}</p>
                  <p className="text-sm text-slate-600">
                    NIS {r.nis} · {r.classes?.name ?? "-"} ({r.classes?.academic_year})
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    Akun Google: {r.account_name ?? "-"} · {r.email}
                  </p>
                </div>
                {match ? (
                  match.user_id ? (
                    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">NIS sudah dipakai akun lain</span>
                  ) : (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      Cocok dengan data impor ({match.full_name})
                    </span>
                  )
                ) : (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">NIS baru (belum ada di data)</span>
                )}
              </div>

              <form action={reviewRegistration} className="mt-3 flex flex-wrap items-center gap-2">
                <input type="hidden" name="id" value={r.id} />
                <input name="note" maxLength={200} placeholder="Catatan (opsional, tampil ke siswa jika ditolak)" className={`${input} min-w-0 flex-1`} />
                <SubmitButton name="decision" value="approve" className={btnPrimary}>
                  <Check size={16} /> Setujui
                </SubmitButton>
                <SubmitButton name="decision" value="reject" confirmMessage={`Tolak pendaftaran ${r.full_name}?`} className={btnDanger}>
                  <X size={16} /> Tolak
                </SubmitButton>
              </form>
            </li>
          );
        })}
        {rows.length === 0 && <li className={`${card} px-4 py-10 text-center text-sm text-slate-500`}>Tidak ada pendaftaran yang menunggu.</li>}
      </ul>
    </div>
  );
}
