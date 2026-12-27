import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  // scope "local": hanya keluar dari perangkat ini (tidak mematikan sesi di perangkat lain).
  await supabase.auth.signOut({ scope: "local" });

  const res = NextResponse.redirect(new URL("/login", request.url), { status: 303 });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
