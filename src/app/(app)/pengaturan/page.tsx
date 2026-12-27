import { SubmitButton } from "@/components/submit-button";
import { Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { btnDanger, btnPrimary, card, input, label, Notice, PageHeader } from "@/components/ui";
import type { Profile } from "@/lib/types";
import { cancelInvite, inviteUser, updateTenant } from "./actions";

interface Invitation {
  id: string;
  email: string;
  role: string;
}

const ROLE_LABEL: Record<string, string> = { admin: "Admin", operator: "Operator", super_admin: "Super Admin" };

export default async function PengaturanPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { supabase, tenant } = await requireAdmin();
  const sp = await searchParams;

  const [{ data: members }, { data: invites }] = await Promise.all([
    supabase.from("profiles").select("id,full_name,email,role").order("full_name"),
    supabase.from("invitations").select("id,email,role").order("created_at"),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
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
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Undang pengguna</h2>
        <form action={inviteUser} className="grid gap-3 sm:grid-cols-[1fr_140px_auto]">
          <input name="email" type="email" required maxLength={255} placeholder="guru@gmail.com" className={input} aria-label="Email Google" />
          <select name="role" defaultValue="operator" className={input} aria-label="Peran">
            <option value="operator">Operator</option>
            <option value="admin">Admin</option>
          </select>
          <SubmitButton className={btnPrimary}>
            Undang
          </SubmitButton>
        </form>

        {((invites ?? []) as Invitation[]).length > 0 && (
          <ul className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
            {((invites ?? []) as Invitation[]).map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span className="min-w-0 truncate">
                  {i.email} <span className="text-xs text-slate-500">· {ROLE_LABEL[i.role]} · menunggu login</span>
                </span>
                <form action={cancelInvite}>
                  <input type="hidden" name="id" value={i.id} />
                  <SubmitButton className={`${btnDanger} px-2 py-1 text-xs`} aria-label={`Batalkan undangan ${i.email}`}>
                    <Trash2 size={13} />
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={`${card} p-4`}>
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Pengguna sekolah</h2>
        <ul className="divide-y divide-slate-100">
          {((members ?? []) as Pick<Profile, "id" | "full_name" | "email" | "role">[]).map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900">{m.full_name ?? m.email}</p>
                <p className="truncate text-xs text-slate-500">{m.email}</p>
              </div>
              <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">{ROLE_LABEL[m.role]}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
