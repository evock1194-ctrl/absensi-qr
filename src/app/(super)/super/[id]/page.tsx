import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isExpired } from "@/lib/presence";
import { getBaseUrl, inviteUrl } from "@/lib/invite";
import { isUuid } from "@/lib/utils";
import { AutoRefresh } from "@/components/auto-refresh";
import { CopyLink } from "@/components/copy-link";
import { PresenceBadge } from "@/components/presence-badge";
import { SubmitButton } from "@/components/submit-button";
import { btnDanger, btnPrimary, card, input, Notice, PageHeader } from "@/components/ui";
import { cancelInviteBySuper, inviteBySuper } from "../actions";

interface Member {
  id: string;
  full_name: string | null;
  email: string;
  role: "admin" | "operator";
  last_seen_at: string | null;
  joined_at: string | null;
}
interface Invite {
  id: string;
  email: string;
  role: "admin" | "operator";
  token: string;
  expires_at: string;
}
const ROLE = { admin: "Admin Sekolah", operator: "Operator" };

export default async function SchoolPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const sp = await searchParams;
  const supabase = await createClient();
  const [, { data: school }, { data: members }, { data: invites }, base] = await Promise.all([
    requireSuperAdmin(),
    supabase.from("tenants").select("id,name").eq("id", id).maybeSingle(),
    supabase
      .from("profiles")
      .select("id,full_name,email,role,last_seen_at,joined_at")
      .eq("tenant_id", id)
      .in("role", ["admin", "operator"])
      .order("role")
      .order("full_name"),
    supabase.from("invitations").select("id,email,role,token,expires_at").eq("tenant_id", id).order("created_at"),
    getBaseUrl(),
  ]);
  if (!school) notFound();

  return (
    <div className="space-y-5">
      <AutoRefresh seconds={20} />
      <Link href="/super" className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-indigo-600">
        <ArrowLeft size={15} /> Semua sekolah
      </Link>
      <PageHeader title={school.name} subtitle="Kelola Admin Sekolah dan Operator" />
      {sp.ok && <Notice kind="success">{sp.ok}</Notice>}
      {sp.error && <Notice kind="error">{sp.error}</Notice>}

      <section className={`${card} p-4`}>
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Undang lewat link</h2>
        <form action={inviteBySuper} className="grid gap-3 sm:grid-cols-[1fr_160px_auto]">
          <input type="hidden" name="tenant_id" value={id} />
          <input name="email" type="email" required maxLength={255} placeholder="email@gmail.com" className={input} aria-label="Email Google" />
          <select name="role" defaultValue="admin" className={input} aria-label="Peran">
            <option value="admin">Admin Sekolah</option>
            <option value="operator">Operator</option>
          </select>
          <SubmitButton className={btnPrimary}>Buat link</SubmitButton>
        </form>
        <p className="mt-2 text-xs text-slate-500">Link berlaku 7 hari dan hanya bisa dipakai oleh akun Google dengan email tersebut.</p>
        {((invites ?? []) as Invite[]).length > 0 && (
          <ul className="mt-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
            {((invites ?? []) as Invite[]).map((i) => {
              const expired = isExpired(i.expires_at);
              return (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span className="min-w-0 truncate">
                    {i.email}{" "}
                    <span className="text-xs text-slate-500">
                      · {ROLE[i.role]} · {expired ? <b className="text-rose-600">kedaluwarsa</b> : "menunggu login"}
                    </span>
                  </span>
                  <span className="flex items-center gap-2">
                    {!expired && <CopyLink url={inviteUrl(base, i.token)} />}
                    <form action={cancelInviteBySuper}>
                      <input type="hidden" name="id" value={i.id} />
                      <input type="hidden" name="tenant_id" value={id} />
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
        <h2 className="mb-3 text-sm font-semibold text-slate-700">Pengguna ({((members ?? []) as Member[]).length})</h2>
        {((members ?? []) as Member[]).length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada yang bergabung.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {((members ?? []) as Member[]).map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{m.full_name ?? m.email}</p>
                  <p className="truncate text-xs text-slate-500">
                    {m.email} · {ROLE[m.role]}
                  </p>
                </div>
                <PresenceBadge lastSeen={m.last_seen_at} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
