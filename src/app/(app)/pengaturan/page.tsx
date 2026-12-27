import { SubmitButton } from "@/components/submit-button";
import { Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { isExpired } from "@/lib/presence";
import { getBaseUrl, inviteUrl } from "@/lib/invite";
import { AutoRefresh } from "@/components/auto-refresh";
import { CopyLink } from "@/components/copy-link";
import { PresenceBadge } from "@/components/presence-badge";
import { btnDanger, btnPrimary, card, input, label, Notice, PageHeader } from "@/components/ui";
import type { Profile } from "@/lib/types";
import { cancelInvite, inviteUser, regenerateJoinCode, toggleRegistration, updateTenant } from "./actions";

interface Invitation {
  id: string;
  email: string;
  role: string;
  token: string;
  expires_at: string;
}

const ROLE_LABEL: Record<string, string> = { admin: "Admin", operator: "Operator", super_admin: "Super Admin", siswa: "Siswa" };

export default async function PengaturanPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { supabase, tenant } = await requireAdmin();
  const sp = await searchParams;

  const [{ data: members }, { data: invites }, base] = await Promise.all([
    supabase.from("profiles").select("id,full_name,email,role,last_seen_at,joined_at").neq("role", "siswa").order("full_name"),
    supabase.from("invitations").select("id,email,role,token,expires_at").order("created_at"),
    getBaseUrl(),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <AutoRefresh seconds={30} />
      <PageHeader title="Pengaturan" subtitle="Sekolah, jam masuk, dan pengguna" />
      {sp.ok && <Notice kind="success">{sp.ok}</Notice>}
      {sp.error && <Notice kind="error">{sp.error}</Notice>}

      <form action={updateTenant} className={`${card} grid gap-3 p-4 sm:grid-cols-[1fr_160px_auto]`}>
        <div>
          <label htmlFor="name" className={label}>
            Nama sekolah
          </label>
          <input id="name" name="name" defaultValue={tenant.name} required minLength={3} maxLength={150} className={input} />
        </div>
        <div>
          <label htmlFor="late_time" className={label}>
            Batas jam masuk
          </label>
          <input id="late_time" name="late_time" type="time" defaultValue={tenant.late_time.slice(0, 5)} required className={input} />
        </div>
        <SubmitButton className={`${btnPrimary} self-end`}>
          Simpan
        </SubmitButton>
        <p className="text-xs text-slate-500 sm:col-span-3">
          Scan setelah jam batas ({tenant.timezone}) dicatat sebagai Terlambat.
        </p>
      </form>

      <section className={`${card} p-4`}>
        <h2 className="mb-1 text-sm font-semibold text-slate-700">Pendaftaran siswa</h2>
        <p className="mb-3 text-xs text-slate-500">
          Bagikan kode ini ke siswa agar mereka bisa mendaftar sendiri di menu &quot;Saya siswa, daftar ke sekolah&quot;. Setiap pendaftaran tetap
          perlu persetujuan Anda.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <code className="rounded-lg bg-slate-100 px-4 py-2 font-mono text-xl font-bold tracking-widest text-slate-900">
            {tenant.join_code.slice(0, 4)}-{tenant.join_code.slice(4)}
          </code>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tenant.registration_open ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}
          >
            {tenant.registration_open ? "Dibuka" : "Ditutup"}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <form action={toggleRegistration}>
            <input type="hidden" name="open" value={String(!tenant.registration_open)} />
            <SubmitButton className={`${btnPrimary} bg-slate-700 hover:bg-slate-800`}>
              {tenant.registration_open ? "Tutup pendaftaran" : "Buka pendaftaran"}
            </SubmitButton>
          </form>
          <form action={regenerateJoinCode}>
            <SubmitButton confirmMessage="Buat kode sekolah baru? Kode lama langsung tidak berlaku." className={btnDanger}>
              Buat kode baru
            </SubmitButton>
          </form>
        </div>
      </section>

      <section className={`${card} p-4`}>
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Undang pengguna lewat link</h2>
        <form action={inviteUser} className="grid gap-3 sm:grid-cols-[1fr_140px_auto]">
          <input name="email" type="email" required maxLength={255} placeholder="guru@gmail.com" className={input} aria-label="Email Google" />
          <select name="role" defaultValue="operator" className={input} aria-label="Peran">
            <option value="operator">Operator</option>
            <option value="admin">Admin</option>
          </select>
          <SubmitButton className={btnPrimary}>
            Buat link
          </SubmitButton>
        </form>
        <p className="mt-2 text-xs text-slate-500">Link berlaku 7 hari dan hanya bisa dipakai oleh akun Google dengan email tersebut.</p>

        {((invites ?? []) as Invitation[]).length > 0 && (
          <ul className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
            {((invites ?? []) as Invitation[]).map((i) => {
              const expired = isExpired(i.expires_at);
              return (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span className="min-w-0 truncate">
                    {i.email}{" "}
                    <span className="text-xs text-slate-500">
                      · {ROLE_LABEL[i.role]} · {expired ? <b className="text-rose-600">kedaluwarsa</b> : "menunggu login"}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    {!expired && <CopyLink url={inviteUrl(base, i.token)} />}
                    <form action={cancelInvite}>
                      <input type="hidden" name="id" value={i.id} />
                      <SubmitButton className={`${btnDanger} px-2 py-1 text-xs`} aria-label={`Batalkan undangan ${i.email}`}>
                        <Trash2 size={13} />
                      </SubmitButton>
                    </form>
                  </span>
                </li>
              );
            })}
            </ul>
        )}
      </section>

      <section className={`${card} p-4`}>
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Pengguna sekolah</h2>
        <ul className="divide-y divide-slate-100">
          {((members ?? []) as Pick<Profile, "id" | "full_name" | "email" | "role" | "last_seen_at">[]).map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900">{m.full_name ?? m.email}</p>
                <p className="truncate text-xs text-slate-500">{m.email}</p>
              </div>
              <span className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                <PresenceBadge lastSeen={m.last_seen_at} />
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">{ROLE_LABEL[m.role]}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
