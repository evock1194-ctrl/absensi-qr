import { SubmitButton } from "@/components/submit-button";
import { FileSpreadsheet, Pencil, Trash2, Upload } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Popover } from "@/components/popover";
import { btnDanger, btnPrimary, btnSecondary, card, input, label, Notice, PageHeader } from "@/components/ui";
import type { ClassRow } from "@/lib/types";
import { addClass, addClassesBulk, deleteClass, importClasses, updateClass } from "./actions";

export default async function KelasPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  // Cek hak akses dan query data berjalan bersamaan (RLS tetap membatasi data per sekolah).
  const supabase = await createClient();
  const [, { data }] = await Promise.all([requireAdmin(), supabase
    .from("classes")
    .select("id,name,academic_year,students(count)")
    .order("academic_year", { ascending: false })
    .order("name")]);
  const classes = (data ?? []) as unknown as (ClassRow & { students: { count: number }[] })[];

  const now = new Date().getFullYear();
  const defaultYear = `${now}/${now + 1}`;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Data Kelas" subtitle="Kelola kelas dan tahun ajaran">
        <a href="/kelas/template" className={btnSecondary}>
          <FileSpreadsheet size={16} /> Template Excel
        </a>
      </PageHeader>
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
        <SubmitButton className={`${btnPrimary} self-end`}>
          Tambah
        </SubmitButton>
      </form>

      <form action={importClasses} className={`${card} mb-5 grid gap-3 p-4 sm:grid-cols-[1fr_180px_auto] sm:items-end`}>
        <div>
          <label htmlFor="class_file" className={label}>
            Import kelas dari Excel
          </label>
          <input
            id="class_file"
            type="file"
            name="file"
            required
            accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-semibold"
          />
          <p className="mt-1 text-xs text-slate-500">
            Unduh <a href="/kelas/template" className="font-semibold text-indigo-600 underline">template Excel</a>. Kolom: Nama Kelas, Tahun Ajaran (opsional).
          </p>
        </div>
        <div>
          <label htmlFor="import_year" className={label}>
            Tahun ajaran default
          </label>
          <input id="import_year" name="academic_year" required defaultValue={defaultYear} pattern="\d{4}/\d{4}" className={input} />
        </div>
        <SubmitButton className={btnSecondary}>
          <Upload size={16} /> Import
        </SubmitButton>
      </form>
      <details className={`${card} mb-5`}>
        <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-indigo-600">+ Tambah banyak kelas sekaligus</summary>
        <form action={addClassesBulk} className="grid gap-3 border-t border-slate-100 p-4">
          <div>
            <label htmlFor="names" className={label}>
              Daftar kelas (satu per baris)
            </label>
            <textarea
              id="names"
              name="names"
              required
              rows={6}
              maxLength={10000}
              placeholder={"X IPA {1-5}\nX IPS {1-3}\nXI IPA 1; 2025/2026"}
              className={`${input} font-mono`}
            />
            <p className="mt-1 text-xs text-slate-500">
              Pola <code className="rounded bg-slate-100 px-1">{"{1-5}"}</code> membuat kelas bernomor 1 sampai 5. Tambahkan{" "}
              <code className="rounded bg-slate-100 px-1">; 2025/2026</code> di akhir baris untuk tahun ajaran berbeda. Kelas yang sudah ada dilewati.
            </p>
          </div>
          <div className="sm:max-w-[200px]">
            <label htmlFor="bulk_year" className={label}>
              Tahun ajaran (default)
            </label>
            <input id="bulk_year" name="academic_year" required defaultValue={defaultYear} pattern="\d{4}/\d{4}" className={input} />
          </div>
          <SubmitButton className={`${btnPrimary} sm:w-fit`}>Tambah semua</SubmitButton>
        </form>
      </details>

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
              <Popover label={<><Pencil size={14} /> Ubah</>} width="w-64">
                <form action={updateClass} className="space-y-2">
                  <input type="hidden" name="id" value={c.id} />
                  <input name="name" defaultValue={c.name} required maxLength={100} className={input} aria-label="Nama kelas" />
                  <input name="academic_year" defaultValue={c.academic_year} required pattern="\d{4}/\d{4}" className={input} aria-label="Tahun ajaran" />
                  <SubmitButton className={`${btnPrimary} w-full`}>Simpan</SubmitButton>
                </form>
              </Popover>
              <form action={deleteClass}>
                <input type="hidden" name="id" value={c.id} />
                <SubmitButton confirmMessage={`Hapus kelas ${c.name}?`} className={`${btnDanger} px-2 py-1.5 text-xs`} aria-label={`Hapus ${c.name}`}>
                  <Trash2 size={14} /> Hapus
                </SubmitButton>
              </form>
            </div>
          </li>
        ))}
        {classes.length === 0 && <li className="px-4 py-10 text-center text-sm text-slate-500">Belum ada kelas.</li>}
      </ul>
    </div>
  );
}
