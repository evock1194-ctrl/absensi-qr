import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Tenant } from "@/lib/types";

export interface AppContext {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
  profile: Profile;
  tenant: Tenant | null;
}

/** Konteks user saat ini (di-cache per request). Null jika belum login. */
export const getContext = cache(async (): Promise<AppContext | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (!profile) return null; // user login tapi baris profiles tidak ada / tabel belum dibuat

  let tenant: Tenant | null = null;
  if (profile.tenant_id) {
    const { data } = await supabase.from("tenants").select("*").eq("id", profile.tenant_id).maybeSingle();
    tenant = data as Tenant | null;
  }
  return { supabase, userId: user.id, profile: profile as Profile, tenant };
});

/** Halaman yang butuh login + sudah punya sekolah. */
export async function requireContext(): Promise<AppContext & { tenant: Tenant }> {
  const ctx = await getContext();
  // "?error=profile" mencegah loop: proxy tidak mengalihkan /login ke /dashboard jika ada error.
  if (!ctx) redirect("/login?error=profile");
  if (!ctx.tenant) redirect("/onboarding");
  return ctx as AppContext & { tenant: Tenant };
}

export async function requireAdmin() {
  const ctx = await requireContext();
  if (ctx.profile.role !== "admin") redirect("/dashboard");
  return ctx;
}

export const isAdmin = (role: Profile["role"]) => role === "admin";
