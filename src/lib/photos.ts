import "server-only";
import type { createClient } from "@/lib/supabase/server";

export const PHOTO_BUCKET = "student-photos";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Buat signed URL untuk banyak foto sekaligus (satu panggilan API). Mengembalikan peta path -> URL. */
export async function signPhotoUrls(
  supabase: Supabase,
  paths: (string | null | undefined)[],
  ttlSeconds = 3600,
  bucket: string = PHOTO_BUCKET,
): Promise<Map<string, string>> {
  const unique = [...new Set(paths.filter((p): p is string => !!p))];
  const map = new Map<string, string>();
  if (unique.length === 0) return map;

  const { data } = await supabase.storage.from(bucket).createSignedUrls(unique, ttlSeconds);
  for (const item of data ?? []) {
    if (item.path && item.signedUrl && !item.error) map.set(item.path, item.signedUrl);
  }
  return map;
}
