/** Staf dianggap "sedang aktif" jika terakhir terlihat kurang dari 2 menit lalu. */
export const ONLINE_WINDOW_MS = 2 * 60 * 1000;

export type PresenceState = "online" | "offline" | "never";

export function presenceOf(lastSeen: string | null | undefined, now = Date.now()): PresenceState {
  if (!lastSeen) return "never";
  return now - new Date(lastSeen).getTime() < ONLINE_WINDOW_MS ? "online" : "offline";
}

export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "baru saja";
  if (s < 3600) return `${Math.floor(s / 60)} menit lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  return `${Math.floor(s / 86400)} hari lalu`;
}

export const isExpired = (iso: string) => new Date(iso).getTime() <= Date.now();
