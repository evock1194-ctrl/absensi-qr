import "server-only";
import { headers } from "next/headers";

/** URL dasar aplikasi dari header request (dipakai membentuk link undangan). */
export async function getBaseUrl(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export const inviteUrl = (base: string, token: string) => `${base}/undangan/${token}`;
