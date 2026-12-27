import { SubmitButton } from "@/components/submit-button";
import { redirect } from "next/navigation";
import { getContext } from "@/lib/auth";
import { btnPrimary, btnSecondary, card, input, label, Notice } from "@/components/ui";
import { createSchool } from "./actions";

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const ctx = await getContext();
  if (!ctx) redirect("/login?error=profile");
  if (ctx.tenant) redirect("/dashboard");

  // Jika email sudah diundang admin sekolah, langsung gabungkan.
  const { data: claimed } = await ctx.supabase.rpc("claim_invitation");
  if (claimed === true) redirect("/dashboard");

  const { error } = await searchParams;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 p-4">
      <div className={`${card} w-full max-w-md p-6`}>
        <h1 className="text-xl font-bold text-slate-900">Selamat datang, {ctx.profile.full_name ?? ctx.profile.email}</h1>
        <p className="mt-2 text-sm text-slate-600">
          Akun <strong>{ctx.profile.email}</strong> belum terdaftar di sekolah mana pun. Minta Admin sekolah Anda mengundang
          email ini, lalu muat ulang halaman. Atau, jika Anda yang akan mengelola sekolah baru, buat di bawah.
        </p>

        <form action={createSchool} className="mt-6 space-y-4 border-t border-slate-200 pt-6">
          {error && <Notice kind="error">{error}</Notice>}
          <div>
            <label htmlFor="name" className={label}>
              Nama sekolah / instansi
            </label>
            <input id="name" name="name" required maxLength={150} placeholder="SMA Negeri 1 Bojonegoro" className={input} />
          </div>
          <SubmitButton className={`${btnPrimary} w-full`}>
            Buat sekolah baru
          </SubmitButton>
        </form>

        <div className="mt-3 flex gap-2">
          <a href="/onboarding" className={`${btnSecondary} flex-1`}>
            Muat ulang
          </a>
          <form action="/auth/signout" method="post" className="flex-1">
            <SubmitButton className={`${btnSecondary} w-full`}>
              Keluar
            </SubmitButton>
          </form>
        </div>
      </div>
    </main>
  );
}
