import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const SAFE_NEXT = /^\/(?!\/)[A-Za-z0-9/_-]*$/;

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const failed = NextResponse.redirect(`${origin}/login?error=1`);
  if (!code) return failed;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return failed;

  const intent = request.cookies.get("qh_intent")?.value;
  let next = decodeURIComponent(request.cookies.get("qh_next")?.value ?? "");
  if (!SAFE_NEXT.test(next)) next = "";

  // Cocokkan pintu masuk yang dipilih dengan peran akun sebenarnya (hak akses tetap dijaga RLS).
  const { data: p } = await supabase.from("profiles").select("role,tenant_id").eq("id", data.user.id).maybeSingle();
  const isStudent = p?.role === "siswa";
  const isStaff = p?.role === "super_admin" || (!!p?.tenant_id && (p.role === "admin" || p.role === "operator"));
  let target = next || "/dashboard";
  if (intent === "staf" && isStudent) target = "/login/staf?error=siswa";
  else if (intent === "siswa" && isStaff) target = "/login/siswa?error=staf";

  const res = NextResponse.redirect(`${origin}${target}`);
  res.cookies.delete("qh_intent");
  res.cookies.delete("qh_next");
  // Diingat agar halaman onboarding hanya menampilkan pilihan yang sesuai dengan pintu masuk yang dipilih.
  if (intent === "siswa" || intent === "staf") {
    res.cookies.set("qh_role", intent, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax", httpOnly: true });
  } else {
    res.cookies.delete("qh_role");
  }
  return res;
}
