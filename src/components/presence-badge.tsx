import { presenceOf, timeAgo } from "@/lib/presence";

/** Penanda status staf: Aktif / terakhir dilihat / belum pernah login. */
export function PresenceBadge({ lastSeen }: { lastSeen: string | null | undefined }) {
  const state = presenceOf(lastSeen);
  if (state === "online") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
        Aktif
      </span>
    );
  }
  if (state === "offline") {
    return <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">Terakhir {timeAgo(lastSeen!)}</span>;
  }
  return <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700">Belum pernah login</span>;
}
