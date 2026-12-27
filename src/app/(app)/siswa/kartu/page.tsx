import Form from "next/form";
import { SubmitButton } from "@/components/submit-button";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { btnPrimary, card, input, Notice, PageHeader } from "@/components/ui";
import type { ClassRow, StudentRow } from "@/lib/types";
import { isUuid } from "@/lib/utils";
import { PrintButton, QrCard } from "./qr-card";

const LIMIT = 200;

export default async function KartuPage({ searchParams }: { searchParams: Promise<{ class?: string; student?: string }> }) {
  const { supabase, tenant } = await requireAdmin();
  const sp = await searchParams;
  const classId = isUuid(sp.class) ? sp.class : null;
  const studentId = isUuid(sp.student) ? sp.student : null;

  let studentQuery = null as ReturnType<typeof buildQuery> | null;
  function buildQuery() {
    let query = supabase
      .from("students")
      .select("id,class_id,nis,full_name,qr_token,is_active,classes(name)")
      .eq("is_active", true)
      .order("full_name")
      .limit(LIMIT);
    query = studentId ? query.eq("id", studentId) : query.eq("class_id", classId!);
    return query;
  }
  if (classId || studentId) studentQuery = buildQuery();

  // Daftar kelas dan daftar siswa diambil bersamaan.
  const [{ data: classes }, studentRes] = await Promise.all([
    supabase.from("classes").select("id,name,academic_year").order("name"),
    studentQuery ?? Promise.resolve({ data: [] }),
  ]);
  const students = (studentRes.data ?? []) as unknown as StudentRow[];

  return (
    <div className="mx-auto max-w-5xl">
      <div className="print:hidden">
        <PageHeader title="Cetak Kartu QR" subtitle="Pilih kelas, lalu cetak (ukuran A4, 2 kolom)">
          {students.length > 0 && <PrintButton />}
        </PageHeader>
        <Form action="/siswa/kartu" className={`${card} mb-5 flex flex-wrap gap-3 p-4`}>
          <select name="class" defaultValue={classId ?? ""} className={`${input} max-w-xs`} aria-label="Kelas">
            <option value="" disabled>
              Pilih kelas
            </option>
            {((classes ?? []) as ClassRow[]).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.academic_year})
              </option>
            ))}
          </select>
          <SubmitButton className={btnPrimary}>
            Tampilkan
          </SubmitButton>
          <Link href="/siswa" className="self-center text-sm text-slate-500 underline">
            Kembali
          </Link>
        </Form>
        {students.length >= LIMIT && <Notice kind="error">Dibatasi {LIMIT} kartu per cetak.</Notice>}
        {!classId && !studentId && <p className="text-sm text-slate-500">Pilih kelas untuk menampilkan kartu.</p>}
        <Notice kind="success">
          Kartu berisi kode rahasia siswa. Jangan dibagikan lewat grup chat; cetak lalu simpan filenya dengan aman.
        </Notice>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2 print:gap-2">
        {students.map((s) => (
          <QrCard key={s.id} token={s.qr_token} name={s.full_name} nis={s.nis} className={s.classes?.name ?? ""} school={tenant.name} />
        ))}
      </div>
    </div>
  );
}
