import { Check, FileText, X } from "lucide-react";
import { requireContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SubmitButton } from "@/components/submit-button";
import { btnDanger, btnPrimary, card, input, Notice, PageHeader } from "@/components/ui";
import { LEAVE_BUCKET, LEAVE_LABEL, LEAVE_STATUS, type LeaveRow } from "@/lib/leave";
import { signPhotoUrls } from "@/lib/photos";
import { formatDateLong } from "@/lib/utils";
import { reviewLeave } from "./actions";

const SELECT = "id,category,start_date,end_date,reason,doc_path,status,review_note,created_at,students(full_name,nis,classes(name))";

function Period({ r }: { r: LeaveRow }) {
  return <>{r.start_date === r.end_date ? formatDateLong(r.start_date) : `${formatDateLong(r.start_date)} - ${formatDateLong(r.end_date)}`}</>;
}

export default async function PengajuanIzinPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const [, { data: pendingData }, { data: doneData }] = await Promise.all([
    requireContext(),
    supabase.from("leave_requests").select(SELECT).eq("status", "pending").order("created_at").limit(100),
    supabase.from("leave_requests").select(SELECT).in("status", ["approved", "rejected"]).order("reviewed_at", { ascending: false }).limit(15),
  ]);
  const pending = (pendingData ?? []) as unknown as LeaveRow[];
  const done = (doneData ?? []) as unknown as LeaveRow[];
  const urls = await signPhotoUrls(supabase, [...pending, ...done].map((r) => r.doc_path), 3600, LEAVE_BUCKET);

  const DocLink = ({ r }: { r: LeaveRow }) => {
    const url = r.doc_path ? urls.get(r.doc_path) : undefined;
    return url ? (
      <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
        <FileText size={13} /> Lihat lampiran
      </a>
    ) : (
      <span className="text-xs text-slate-400">Tanpa lampiran</span>
    );
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Pengajuan Izin / Sakit" subtitle="Setujui atau tolak pengajuan dari siswa" />
      {sp.ok && <Notice kind="success">{sp.ok}</Notice>}
      {sp.error && <Notice kind="error">{sp.error}</Notice>}

      <ul className="space-y-3">
        {pending.map((r) => (
          <li key={r.id} className={`${card} p-4`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">{r.students?.full_name}</p>
                <p className="text-xs text-slate-500">
                  NIS {r.students?.nis} · {r.students?.classes?.name ?? "-"}
                </p>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.category === "sakit" ? "bg-amber-100 text-amber-700" : "bg-indigo-100 text-indigo-700"}`}>
                {LEAVE_LABEL[r.category]}
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-700">
              <Period r={r} />
            </p>
            {r.reason && <p className="mt-1 text-sm text-slate-600">{r.reason}</p>}
            <div className="mt-1">
              <DocLink r={r} />
            </div>

            <form action={reviewLeave} className="mt-3 flex flex-wrap items-center gap-2">
              <input type="hidden" name="id" value={r.id} />
              <input name="note" maxLength={200} placeholder="Catatan (opsional)" className={`${input} min-w-0 flex-1`} />
              <SubmitButton name="decision" value="approve" className={btnPrimary}>
                <Check size={16} /> Setujui
              </SubmitButton>
              <SubmitButton name="decision" value="reject" confirmMessage={`Tolak pengajuan ${r.students?.full_name}?`} className={btnDanger}>
                <X size={16} /> Tolak
              </SubmitButton>
            </form>
          </li>
        ))}
        {pending.length === 0 && <li className={`${card} px-4 py-10 text-center text-sm text-slate-500`}>Tidak ada pengajuan yang menunggu.</li>}
      </ul>

      {done.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 text-sm font-semibold text-slate-700">Terakhir diproses</h2>
          <ul className={`${card} divide-y divide-slate-100`}>
            {done.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">
                    {r.students?.full_name} <span className="font-normal text-slate-500">· {LEAVE_LABEL[r.category]}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    <Period r={r} />
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <DocLink r={r} />
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${LEAVE_STATUS[r.status].cls}`}>{LEAVE_STATUS[r.status].text}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
