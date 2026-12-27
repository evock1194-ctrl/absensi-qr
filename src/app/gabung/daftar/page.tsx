import Link from "next/link";
import Form from "next/form";
import { requireNoTenant } from "@/lib/auth";
import { btnPrimary, card, input, label, Notice } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { submitRegistration } from "../actions";
import { gabungMessage } from "../messages";

interface School {
  result: string;
  school?: string;
  classes?: { id: string; name: string; academic_year: string }[];
}

export default async function DaftarPage({ searchParams }: { searchParams: Promise<{ kode?: string; error?: string }> }) {
  const { supabase, profile } = await requireNoTenant();
  const sp = await searchParams;
  const kode = (sp.kode ?? "").slice(0, 20);

  let school: School | null = null;
  let lookupError: string | null = null;
  if (kode) {
    const { data } = await supabase.rpc("lookup_school", { p_code: kode });
    school = data as School | null;
    if (school?.result !== "ok") {
      lookupError = gabungMessage(school?.result);
      school = null;
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 p-4">
      <div className={`${card} w-full max-w-md space-y-4 p-6`}>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Daftar ke sekolah</h1>
          <p className="mt-1 text-sm text-slate-600">Pendaftaran akan diperiksa oleh Admin sekolah sebelum aktif.</p>
        </div>
        {(sp.error || lookupError) && <Notice kind="error">{sp.error ?? lookupError}</Notice>}

        {!school ? (
          <Form action="/gabung/daftar" className="space-y-4">
            <div>
              <label htmlFor="kode" className={label}>
                Kode sekolah
              </label>
              <input
                id="kode"
                name="kode"
                required
                maxLength={20}
                autoComplete="off"
                autoCapitalize="characters"
                placeholder="ABCD-EFGH"
                className={`${input} font-mono uppercase tracking-widest`}
              />
            </div>
            <SubmitButton className={`${btnPrimary} w-full`}>Cari sekolah</SubmitButton>
          </Form>
        ) : (
          <form action={submitRegistration} className="space-y-4">
            <input type="hidden" name="code" value={kode} />
            <p className="rounded-lg bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-800">{school.school}</p>
            <div>
              <label htmlFor="class_id" className={label}>
                Kelas
              </label>
              <select id="class_id" name="class_id" required defaultValue="" className={input}>
                <option value="" disabled>
                  Pilih kelas
                </option>
                {(school.classes ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.academic_year})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="nis" className={label}>
                NIS / NISN
              </label>
              <input id="nis" name="nis" required maxLength={30} inputMode="numeric" autoComplete="off" className={input} />
            </div>
            <div>
              <label htmlFor="full_name" className={label}>
                Nama lengkap
              </label>
              <input id="full_name" name="full_name" required maxLength={150} defaultValue={profile.full_name ?? ""} className={input} />
            </div>
            <SubmitButton className={`${btnPrimary} w-full`}>Kirim pendaftaran</SubmitButton>
          </form>
        )}
        <Link href="/onboarding" className="block text-center text-sm text-slate-500 underline">
          Kembali
        </Link>
      </div>
    </main>
  );
}
