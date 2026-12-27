import { FileText } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { SubmitButton } from "@/components/submit-button";
import { cardGlass, Notice } from "@/components/ui";
import { LEAVE_BUCKET, LEAVE_LABEL, LEAVE_STATUS, type LeaveRow } from "@/lib/leave";
import { signPhotoUrls } from "@/lib/photos";
import { formatDateLong, todayIn } from "@/lib/utils";
import { cancelLeave } from "./actions";
import { LeaveForm } from "./leave-form";

function addDays(date: string, delta: number) {
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + delta));
  return t.toISOString().slice(0, 10);
}

export default async function IzinSayaPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { supabase, userId, tenant } = await requireStudent();
  const sp = await searchParams;
  const today = todayIn(tenant.timezone);

  const [{ data: me }, { data }] = await Promise.all([
    supabase.from("students").select("id").eq("user_id", userId).maybeSingle(),
    supabase
      .from("leave_requests")
      .select("id,category,start_date,end_date,reason,doc_path,status,review_note,created_at")
      .order("created_at", { ascending: false })
      .limit(30),
  ]);
  if (!me) return <p className="text-center text-sm text-slate-600">Data siswa tidak ditemukan. Hubungi Admin sekolah.</p>;

  const rows = (data ?? []) as LeaveRow[];
  const urls = await signPhotoUrls(supabase, rows.map((r) => r.doc_path), 3600, LEAVE_BUCKET);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-900">Izin / Sakit</h1>
      {sp.ok && <Notice kind="success">{sp.ok}</Notice>}
      {sp.error && <Notice kind="error">{sp.error}</Notice>}

      <LeaveForm tenantId={tenant.id} studentId={me.id} today={today} minDate={addDays(today, -3)} maxDate={addDays(today, 60)} />

      <div className={cardGlass}>
        <h2 className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-700">Pengajuan saya</h2>
        <ul className="divide-y divide-slate-100">
          {rows.map((r) => {
            const st = LEAVE_STATUS[r.status];
            const docUrl = r.doc_path ? urls.get(r.doc_path) : undefined;
            return (
              <li key={r.id} className="space-y-1.5 px-4 py-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">{LEAVE_LABEL[r.category]}</p>
                    <p className="text-xs text-slate-500">
                      {r.start_date === r.end_date ? formatDateLong(r.start_date) : `${formatDateLong(r.start_date)} - ${formatDateLong(r.end_date)}`}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}>{st.text}</span>
                </div>
                {r.reason && <p className="text-slate-600">{r.reason}</p>}
                {r.review_note && <p className="rounded-md bg-slate-50 px-2 py-1 text-xs text-slate-600">Catatan guru: {r.review_note}</p>}
                <div className="flex items-center gap-3">
                  {docUrl && (
                    <a href={docUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
                      <FileText size={13} /> Lihat lampiran
                    </a>
                  )}
                  {r.status === "pending" && (
                    <form action={cancelLeave}>
                      <input type="hidden" name="id" value={r.id} />
                      <SubmitButton confirmMessage="Batalkan pengajuan ini?" className="text-xs font-semibold text-rose-600 hover:underline">
                        Batalkan
                      </SubmitButton>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
          {rows.length === 0 && <li className="px-4 py-8 text-center text-sm text-slate-500">Belum ada pengajuan.</li>}
        </ul>
      </div>
    </div>
  );
}
