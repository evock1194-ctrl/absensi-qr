"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { getContext } from "@/lib/auth";
import { slugify, str } from "@/lib/utils";

export async function createSchool(formData: FormData) {
  const ctx = await getContext();
  if (!ctx) redirect("/login?error=profile");

  const name = str(formData, "name");
  if (name.length < 3) redirect("/onboarding?error=" + encodeURIComponent("Nama sekolah minimal 3 karakter."));

  const slug = `${slugify(name)}-${randomBytes(2).toString("hex")}`;
  const { error } = await ctx.supabase.rpc("create_tenant", { p_name: name, p_slug: slug });
  if (error) redirect("/onboarding?error=" + encodeURIComponent("Gagal membuat sekolah. Coba lagi."));

  redirect("/dashboard");
}
