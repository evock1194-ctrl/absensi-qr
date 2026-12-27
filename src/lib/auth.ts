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
  // getClaims memverifikasi JWT secara lokal (kunci publik di-cache), tanpa round-trip ke Auth server.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  // Satu query: profil + sekolah (join), bukan dua round-trip berurutan.
  const { data: row } = await supabase.from("profiles").select("*, tenants(*)").eq("id", userId).maybeSingle();
  if (!row) return null; // user login tapi baris profiles tidak ada / tidak bisa dibaca

  const { tenants, ...profile } = row as Profile & { tenants: Tenant | null };
  return { supabase, userId, profile: profile as Profile, tenant: tenants ?? null };
});

/** Halaman yang butuh login + sudah punya sekolah. */
export async function requireContext(): Promise<AppContext & { tenant: Tenant }> {
  const ctx = await getContext();
  // "?error=profile" mencegah loop: proxy tidak mengalihkan /login ke /dashboard jika ada error.
  if (!ctx) redirect("/login?error=profile");
  if (!ctx.tenant) redirect(ctx.profile.role === "super_admin" ? "/super" : "/onboarding");
  if (ctx.profile.role === "siswa") redirect("/kartu-saya");
  return ctx as AppContext & { tenant: Tenant };
}
/** Halaman khusus Super Admin (pengelola semua sekolah). */
export async function requireSuperAdmin(): Promise<AppContext> {
  const ctx = await getContext();
  if (!ctx) redirect("/login?error=profile");
  if (ctx.profile.role !== "super_admin") redirect("/dashboard");
  return ctx;
}

/** Halaman khusus siswa. */
export async function requireStudent(): Promise<AppContext & { tenant: Tenant }> {
  const ctx = await getContext();
  if (!ctx) redirect("/login?error=profile");
  if (!ctx.tenant) redirect(ctx.profile.role === "super_admin" ? "/super" : "/onboarding");
  if (ctx.profile.role !== "siswa") redirect("/dashboard");
  return ctx as AppContext & { tenant: Tenant };
}

export async function requireAdmin() {
  const ctx = await requireContext();
  if (ctx.profile.role !== "admin") redirect("/dashboard");
  return ctx;
}

export const isAdmin = (role: Profile["role"]) => role === "admin";

/** Halaman onboarding: user login yang belum punya sekolah. */
export async function requireNoTenant(): Promise<AppContext> {
  const ctx = await getContext();
  if (!ctx) redirect("/login?error=profile");
  if (ctx.profile.role === "super_admin") redirect("/super");
  if (ctx.tenant) redirect(ctx.profile.role === "siswa" ? "/kartu-saya" : "/dashboard");
  return ctx;
}
