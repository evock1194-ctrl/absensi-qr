import Link from "next/link";
import { requireNoTenant } from "@/lib/auth";
import { btnPrimary, card, input, label, Notice } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { claimStudent } from "../actions";

export default async function KlaimPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireNoTenant();
  const { error } = await searchParams;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 p-4">
      <form action={claimStudent} className={`${card} w-full max-w-md space-y-4 p-6`}>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Klaim data siswa</h1>
          <p className="mt-1 text-sm text-slate-600">Masukkan NIS dan kode klaim yang Anda terima dari Admin sekolah.</p>
        </div>
        {error && <Notice kind="error">{error}</Notice>}
        <div>
          <label htmlFor="nis" className={label}>
            NIS / NISN
          </label>
          <input id="nis" name="nis" required maxLength={30} inputMode="numeric" autoComplete="off" className={input} />
        </div>
        <div>
          <label htmlFor="code" className={label}>
            Kode klaim
          </label>
          <input
            id="code"
            name="code"
            required
            maxLength={20}
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="ABCD-EFGH"
            className={`${input} font-mono uppercase tracking-widest`}
          />
        </div>
        <SubmitButton className={`${btnPrimary} w-full`}>Klaim</SubmitButton>
        <Link href="/onboarding" className="block text-center text-sm text-slate-500 underline">
          Kembali
        </Link>
      </form>
    </main>
  );
}
