"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getContext } from "@/lib/auth";
import { isUuid, str } from "@/lib/utils";

const MESSAGES: Record<string, string> = {
  invalid: "Undangan tidak valid, sudah dipakai, atau dicabut.",
  expired: "Undangan sudah kedaluwarsa. Minta link baru ke pengundang.",
  email_mismatch: "Email akun Google ini berbeda dengan email yang diundang. Keluar lalu masuk dengan email yang benar.",
  already_member: "Akun ini sudah terhubung ke sekolah atau tidak bisa memakai undangan.",
  not_authenticated: "Silakan masuk terlebih dahulu.",
};

export async function acceptInvite(formData: FormData) {
  const token = str(formData, "token");
  if (!isUuid(token)) redirect("/login");
  const ctx = await getContext();
  if (!ctx) redirect(`/undangan/${token}`);
  const { data, error } = await ctx.supabase.rpc("accept_invitation", { p_token: token });
  if (error) redirect(`/undangan/${token}?error=${encodeURIComponent("Gagal memproses undangan. Coba lagi.")}`);
  if (data === "ok") {
    revalidatePath("/", "layout");
    redirect("/dashboard");
  }
  redirect(`/undangan/${token}?error=${encodeURIComponent(MESSAGES[String(data)] ?? MESSAGES.invalid)}`);
}
