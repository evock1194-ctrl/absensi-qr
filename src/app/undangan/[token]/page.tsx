import Link from "next/link";
import { LogOut, MailCheck } from "lucide-react";
import { getContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/utils";
import { AuthError, AuthShell, googleBtnClass } from "@/app/login/auth-ui";
import { GoogleButton } from "@/app/login/google-button";
import { SubmitButton } from "@/components/submit-button";
import { acceptInvite } from "./actions";

interface Preview {
  school: string;
  role: "admin" | "operator";
  email_hint: string;
  expired: boolean;
}

const ROLE = { admin: "Admin Sekolah", operator: "Operator" };

export default async function UndanganPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const { error } = await searchParams;
  const invalid = (
    <AuthShell title="Undangan" subtitle="QR-Hadir" back="/login" backLabel="Masuk">
      <AuthError>Undangan tidak valid, sudah dipakai, atau dicabut.</AuthError>
    </AuthShell>
  );
  if (!isUuid(token)) return invalid;

  const supabase = await createClient();
  const { data } = await supabase.rpc("invitation_preview", { p_token: token });
  const inv = data as Preview | null;
  if (!inv) return invalid;
  if (inv.expired) {
    return (
      <AuthShell title="Undangan" subtitle={inv.school} back="/login" backLabel="Masuk">
        <AuthError>Undangan sudah kedaluwarsa. Minta link baru ke pengundang.</AuthError>
      </AuthShell>
    );
  }

  const ctx = await getContext();
  return (
    <AuthShell title="Undangan Bergabung" subtitle="Anda diundang ke QR-Hadir" back="/" backLabel="Beranda">
      <div className="mb-5 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 text-left">
        <p className="text-xs text-slate-500">Sekolah</p>
        <p className="font-bold text-slate-900">{inv.school}</p>
        <p className="mt-2 text-xs text-slate-500">Sebagai</p>
        <p className="text-sm font-semibold text-indigo-700">{ROLE[inv.role]}</p>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
          <MailCheck size={14} className="text-indigo-600" /> Untuk email {inv.email_hint}
        </p>
      </div>
      {error && <AuthError>{error}</AuthError>}
      {ctx ? (
        <div className="space-y-2">
          <p className="text-sm text-slate-600">
            Masuk sebagai <strong>{ctx.profile.email}</strong>
          </p>
          <form action={acceptInvite}>
            <input type="hidden" name="token" value={token} />
            <SubmitButton className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 disabled:opacity-60">
              Gabung ke {inv.school}
            </SubmitButton>
          </form>
          <form action="/auth/signout" method="post">
            <button className={googleBtnClass}>
              <LogOut size={16} /> Ganti akun
            </button>
          </form>
        </div>
      ) : (
        <>
          <GoogleButton intent="staf" next={`/undangan/${token}`} className={googleBtnClass} />
          <p className="mt-4 text-xs text-slate-500">
            Masuk dengan akun Google yang emailnya sesuai undangan.{" "}
            <Link href="/login" className="font-semibold text-indigo-600 hover:underline">
              Pilih peran lain
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
