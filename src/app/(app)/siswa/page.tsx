import Form from "next/form";
import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";
import { FileSpreadsheet, KeyRound, Pencil, Printer, QrCode, RotateCcw, Trash2, Upload } from "lucide-react";
import { isAdmin, requireContext } from "@/lib/auth";
import { Popover } from "@/components/popover";
import { btnPrimary, btnSecondary, card, input, label, Notice, PageHeader } from "@/components/ui";
import type { ClassRow, StudentRow } from "@/lib/types";
import { signPhotoUrls } from "@/lib/photos";
import { isUuid } from "@/lib/utils";
import { addStudent, deleteStudent, importStudents, resetQr, toggleStudent, unlinkStudent, updateStudent } from "./actions";

const LIMIT = 300;

type SP = { class?: string; q?: string; ok?: string; error?: string };

export default async function SiswaPage({ searchParams }: { searchParams: Promise<SP> }) {
  const { supabase, profile } = await requireContext();
  const admin = isAdmin(profile.role);
  const sp = await searchParams;

  const classId = isUuid(sp.class) ? sp.class : null;
  // Buang karakter yang bermakna di filter PostgREST (koma, kurung, wildcard).
  const q = (sp.q ?? "").replace(/[^\p{L}\p{N} .'-]/gu, "").trim().slice(0, 60);

  let query = supabase
    .from("students")
    .select(admin ? "id,class_id,nis,full_name,qr_token,is_active,claim_code,user_id,photo_path,classes(name)" : "id,class_id,nis,full_name,qr_token,is_active,photo_path,classes(name)")
    .order("full_name")
    .limit(LIMIT);
  if (classId) query = query.eq("class_id", classId);
  if (q) query = query.or(`full_name.ilike.%${q}%,nis.ilike.%${q}%`);

  const [{ data: classes }, { data: students, error }] = await Promise.all([
    supabase.from("classes").select("id,name,academic_year").order("name"),
    query,
  ]);
  const classList = (classes ?? []) as ClassRow[];
  const list = (students ?? []) as unknown as StudentRow[];
  const photoUrls = await signPhotoUrls(supabase, list.map((s) => s.photo_path));

  const kartuHref = classId ? `/siswa/kartu?class=${classId}` : "/siswa/kartu";

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Data Siswa" subtitle={admin ? "Kelola siswa dan kartu QR" : "Daftar siswa"}>
        {admin && (
          <>
            <a href="/siswa/template" className={btnSecondary}>
              <FileSpreadsheet size={16} /> Template Excel
            </a>
            <a href={`/siswa/kode-klaim/export${classId ? `?class=${classId}` : ""}`} className={btnSecondary}>
              <KeyRound size={16} /> Export kode klaim
            </a>
            <Link href={kartuHref} className={btnSecondary}>
              <Printer size={16} /> Cetak Kartu QR
            </Link>
          </>
        )}
      </PageHeader>

      {sp.ok && <Notice kind="success">{sp.ok}</Notice>}
      {(sp.error || error) && <Notice kind="error">{sp.error ?? "Gagal memuat data siswa."}</Notice>}

      {admin && (
        <div className="mb-5 grid gap-4 lg:grid-cols-2">
          <form action={addStudent} className={`${card} grid gap-3 p-4 sm:grid-cols-2`}>
            <h2 className="text-sm font-semibold text-slate-700 sm:col-span-2">Tambah siswa</h2>
            <div>
              <label htmlFor="nis" className={label}>
                NIS
              </label>
              <input id="nis" name="nis" required maxLength={30} className={input} />
            </div>
            <div>
              <label htmlFor="class_id" className={label}>
                Kelas
              </label>
              <select id="class_id" name="class_id" required className={input} defaultValue={classId ?? ""}>
                <option value="" disabled>
                  Pilih kelas
                </option>
                {classList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.academic_year})
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="full_name" className={label}>
                Nama lengkap
              </label>
              <input id="full_name" name="full_name" required maxLength={150} className={input} />
            </div>
            <SubmitButton className={`${btnPrimary} sm:col-span-2`}>
              Simpan siswa
            </SubmitButton>
          </form>

          <form action={importStudents} className={`${card} grid gap-3 p-4`}>
            <h2 className="text-sm font-semibold text-slate-700">Import dari Excel</h2>
            <p className="text-xs text-slate-500">
              Unduh <a href="/siswa/template" className="font-semibold text-indigo-600 underline">template Excel</a>, isi kolom{" "}
              <code className="rounded bg-slate-100 px-1">NIS, Nama, Kelas</code>, lalu unggah (.xlsx atau .csv). Kolom kelas boleh dikosongkan jika
              memilih kelas default. NIS yang sudah ada akan diperbarui.
            </p>
            <input type="file" name="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" required className="text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-semibold" />
            <select name="class_id" className={input} defaultValue="" aria-label="Kelas default">
              <option value="">Kelas default (opsional)</option>
              {classList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.academic_year})
                </option>
              ))}
            </select>
            <SubmitButton className={btnSecondary}>
              <Upload size={16} /> Import
            </SubmitButton>
          </form>
        </div>
      )}

      <Form action="/siswa" className={`${card} mb-5 grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto]`}>
        <select name="class" defaultValue={classId ?? ""} className={input} aria-label="Kelas">
          <option value="">Semua kelas</option>
          {classList.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.academic_year})
            </option>
          ))}
        </select>
        <input name="q" defaultValue={q} placeholder="Cari nama / NIS..." className={input} />
        <SubmitButton className={btnPrimary}>
          Cari
        </SubmitButton>
      </Form>

      {list.length >= LIMIT && <Notice kind="error">Menampilkan {LIMIT} siswa pertama. Gunakan filter kelas atau pencarian.</Notice>}

      <ul className={`${card} divide-y divide-slate-100`}>
        {list.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-100 text-sm font-bold text-indigo-600">
                {s.photo_path && photoUrls.get(s.photo_path) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photoUrls.get(s.photo_path)} alt="" width={40} height={40} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  s.full_name.slice(0, 1).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
              <p className="truncate font-semibold text-slate-900">
                {s.full_name}
                {!s.is_active && <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600">Nonaktif</span>}
              </p>
              <p className="text-xs text-slate-500">
                {s.nis} · {s.classes?.name ?? "-"}
              </p>
              {admin && (
                <p className="mt-0.5 text-xs">
                  {s.user_id ? (
                    <span className="font-semibold text-emerald-600">Akun terhubung</span>
                  ) : (
                    <span className="text-slate-500">
                      Kode klaim: <code className="font-mono font-semibold text-slate-700">{s.claim_code?.slice(0, 4)}-{s.claim_code?.slice(4)}</code>
                    </span>
                  )}
                </p>
              )}
              </div>
            </div>
            {admin && (
              <div className="flex items-center gap-1.5">
                <Link href={`/siswa/kartu?student=${s.id}`} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50">
                  <QrCode size={14} /> Kartu
                </Link>
                <Popover label={<><Pencil size={14} /> Kelola</>} width="w-72">
                  <form action={updateStudent} className="space-y-2">
                    <input type="hidden" name="id" value={s.id} />
                    <input name="nis" defaultValue={s.nis} required maxLength={30} className={input} aria-label="NIS" />
                    <input name="full_name" defaultValue={s.full_name} required maxLength={150} className={input} aria-label="Nama" />
                    <select name="class_id" defaultValue={s.class_id} className={input} aria-label="Kelas">
                      {classList.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.academic_year})
                        </option>
                      ))}
                    </select>
                    <SubmitButton className={`${btnPrimary} w-full`}>Simpan</SubmitButton>
                  </form>
                  <div className="grid gap-1 border-t border-slate-100 pt-2">
                    {s.user_id && (
                      <form action={unlinkStudent}>
                        <input type="hidden" name="id" value={s.id} />
                        <SubmitButton confirmMessage={`Lepas akun Google dari ${s.full_name}?`} className="w-full rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-slate-600 hover:bg-slate-100">
                          Lepas akun Google
                        </SubmitButton>
                      </form>
                    )}
                    <form action={toggleStudent}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="active" value={String(!s.is_active)} />
                      <SubmitButton className="w-full rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-slate-600 hover:bg-slate-100">
                        {s.is_active ? "Nonaktifkan" : "Aktifkan"}
                      </SubmitButton>
                    </form>
                    <form action={resetQr}>
                      <input type="hidden" name="id" value={s.id} />
                      <SubmitButton confirmMessage="Buat QR baru? Kartu lama tidak akan berlaku lagi." className="inline-flex w-full items-center justify-start gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50">
                        <RotateCcw size={14} /> Reset QR
                      </SubmitButton>
                    </form>
                    <form action={deleteStudent}>
                      <input type="hidden" name="id" value={s.id} />
                      <SubmitButton
                        confirmMessage={`Hapus ${s.full_name} beserta seluruh riwayat absensinya? Gunakan "Nonaktifkan" jika hanya ingin menyembunyikan.`}
                        className="inline-flex w-full items-center justify-start gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 size={14} /> Hapus siswa
                      </SubmitButton>
                    </form>
                  </div>
                </Popover>
              </div>
            )}
          </li>
        ))}
        {list.length === 0 && <li className="px-4 py-10 text-center text-sm text-slate-500">Belum ada siswa.</li>}
      </ul>
    </div>
  );
}
