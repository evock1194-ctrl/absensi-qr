import Link from "next/link";
import { redirect } from "next/navigation";
import { KeyRound, School, UserPlus } from "lucide-react";
import { requireNoTenant } from "@/lib/auth";
import { btnPrimary, btnSecondary, card, input, label, Notice } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { createSchool } from "./actions";

interface Reg {
  status: "pending" | "approved" | "rejected";
  note: string | null;
  nis: string;
}

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const ctx = await requireNoTenant();

  // Dua query paralel: cek undangan (guru/operator) dan status pendaftaran siswa terakhir.
  const [{ data: claimed }, { data: regs }] = await Promise.all([
    ctx.supabase.rpc("claim_invitation"),
    ctx.supabase
      .from("student_registrations")
      .select("status,note,nis")
      .eq("user_id", ctx.userId)
      .order("created_at", { ascending: false })
      .limit(1),
  ]);
  if (claimed === true) redirect("/dashboard");
  const reg = ((regs ?? []) as Reg[])[0];
  const sp = await searchParams;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md space-y-4">
        <div className={`${card} p-6`}>
          <h1 className="text-xl font-bold text-slate-900">Selamat datang, {ctx.profile.full_name ?? ctx.profile.email}</h1>
          <p className="mt-1 text-sm text-slate-600">
            Akun <strong>{ctx.profile.email}</strong> belum terhubung ke sekolah. Pilih salah satu:
          </p>
          {sp.ok && <div className="mt-4"><Notice kind="success">{sp.ok}</Notice></div>}
          {sp.error && <div className="mt-4"><Notice kind="error">{sp.error}</Notice></div>}

          {reg?.status === "pending" && (
            <div className="mt-4"><Notice kind="success">
              Pendaftaran NIS <strong>{reg.nis}</strong> sedang menunggu persetujuan Admin sekolah. Muat ulang halaman ini nanti.
            </Notice></div>
          )}
          {reg?.status === "rejected" && (
            <div className="mt-4"><Notice kind="error">
              Pendaftaran NIS {reg.nis} ditolak{reg.note ? `: ${reg.note}` : "."} Anda bisa mendaftar ulang dengan data yang benar.
            </Notice></div>
          )}
        </div>

        <div className={`${card} divide-y divide-slate-100`}>
          <Link href="/gabung/klaim" className="flex items-center gap-3 p-4 hover:bg-slate-50">
            <KeyRound className="shrink-0 text-indigo-600" />
            <span>
              <span className="block text-sm font-semibold text-slate-900">Saya siswa, punya kode klaim</span>
              <span className="block text-xs text-slate-500">Data saya sudah dimasukkan sekolah. Klaim dengan NIS dan kode dari Admin.</span>
            </span>
          </Link>
          <Link href="/gabung/daftar" className="flex items-center gap-3 p-4 hover:bg-slate-50">
            <UserPlus className="shrink-0 text-indigo-600" />
            <span>
              <span className="block text-sm font-semibold text-slate-900">Saya siswa, daftar ke sekolah</span>
              <span className="block text-xs text-slate-500">Pakai kode sekolah. Perlu persetujuan Admin.</span>
            </span>
          </Link>
          <details className="group p-4">
            <summary className="flex cursor-pointer list-none items-center gap-3">
              <School className="shrink-0 text-indigo-600" />
              <span>
                <span className="block text-sm font-semibold text-slate-900">Saya guru / pengelola sekolah</span>
                <span className="block text-xs text-slate-500">Buat sekolah baru, atau minta Admin mengundang email Anda lalu muat ulang.</span>
              </span>
            </summary>
            <form action={createSchool} className="mt-4 space-y-3">
              <div>
                <label htmlFor="name" className={label}>
                  Nama sekolah / instansi
                </label>
                <input id="name" name="name" required maxLength={150} placeholder="SMA Negeri 1 Bojonegoro" className={input} />
              </div>
              <SubmitButton className={`${btnPrimary} w-full`}>Buat sekolah baru</SubmitButton>
            </form>
          </details>
        </div>

        <div className="flex gap-2">
          <a href="/onboarding" className={`${btnSecondary} flex-1`}>
            Muat ulang
          </a>
          <form action="/auth/signout" method="post" className="flex-1">
            <SubmitButton className={`${btnSecondary} w-full`}>Keluar</SubmitButton>
          </form>
        </div>
      </div>
    </main>
  );
}
