import { Pencil, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { ConfirmButton } from "@/components/confirm-button";
import { btnDanger, btnPrimary, card, input, label, Notice, PageHeader } from "@/components/ui";
import type { ClassRow } from "@/lib/types";
import { addClass, deleteClass, updateClass } from "./actions";

export default async function KelasPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;

  const { data } = await supabase
    .from("classes")
    .select("id,name,academic_year,students(count)")
    .order("academic_year", { ascending: false })
    .order("name");
  const classes = (data ?? []) as unknown as (ClassRow & { students: { count: number }[] })[];

  const now = new Date().getFullYear();
  const defaultYear = `${now}/${now + 1}`;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Data Kelas" subtitle="Kelola kelas dan tahun ajaran" />
      {sp.ok && <Notice kind="success">{sp.ok}</Notice>}
      {sp.error && <Notice kind="error">{sp.error}</Notice>}

      <form action={addClass} className={`${card} mb-5 grid gap-3 p-4 sm:grid-cols-[1fr_180px_auto]`}>
        <div>
          <label htmlFor="name" className={label}>
            Nama kelas
          </label>
          <input id="name" name="name" required maxLength={100} placeholder="X IPA 1" className={input} />
        </div>
        <div>
          <label htmlFor="academic_year" className={label}>
            Tahun ajaran
          </label>
          <input id="academic_year" name="academic_year" required defaultValue={defaultYear} pattern="\d{4}/\d{4}" className={input} />
        </div>
        <button type="submit" className={`${btnPrimary} self-end`}>
          Tambah
        </button>
      </form>

      <ul className={`${card} divide-y divide-slate-100`}>
        {classes.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="font-semibold text-slate-900">{c.name}</p>
              <p className="text-xs text-slate-500">
                {c.academic_year} · {c.students?.[0]?.count ?? 0} siswa
              </p>
            </div>
            <div className="flex items-center gap-2">
              <details className="relative">
                <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-md px-2 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50">
                  <Pencil size={14} /> Ubah
                </summary>
                <form action={updateClass} className="absolute right-0 z-10 mt-1 w-64 space-y-2 rounded-lg border border-slate-200 bg-white p-3 shadow-lg">
                  <input type="hidden" name="id" value={c.id} />
                  <input name="name" defaultValue={c.name} required maxLength={100} className={input} aria-label="Nama kelas" />
                  <input name="academic_year" defaultValue={c.academic_year} required pattern="\d{4}/\d{4}" className={input} aria-label="Tahun ajaran" />
                  <button type="submit" className={`${btnPrimary} w-full`}>
                    Simpan
                  </button>
                </form>
              </details>
              <form action={deleteClass}>
                <input type="hidden" name="id" value={c.id} />
                <ConfirmButton message={`Hapus kelas ${c.name}?`} className={`${btnDanger} px-2 py-1.5 text-xs`} aria-label={`Hapus ${c.name}`}>
                  <Trash2 size={14} /> Hapus
                </ConfirmButton>
              </form>
            </div>
          </li>
        ))}
        {classes.length === 0 && <li className="px-4 py-10 text-center text-sm text-slate-500">Belum ada kelas.</li>}
      </ul>
    </div>
  );
}
