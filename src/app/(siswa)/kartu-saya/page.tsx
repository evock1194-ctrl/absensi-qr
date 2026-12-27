import { LogOut } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { AutoRefresh } from "@/components/auto-refresh";
import { QrImage } from "@/components/qr-image";
import { SubmitButton } from "@/components/submit-button";
import { btnSecondary, card, StatusBadge } from "@/components/ui";
import type { AttendanceStatus } from "@/lib/types";
import { formatTime, todayIn } from "@/lib/utils";

interface Me {
  id: string;
  nis: string;
  full_name: string;
  qr_token: string;
  is_active: boolean;
  classes: { name: string } | null;
}
interface Att {
  date: string;
  status: AttendanceStatus;
  check_in_time: string | null;
}

export default async function KartuSayaPage() {
  const { supabase, userId, tenant } = await requireStudent();

  const { data } = await supabase
    .from("students")
    .select("id,nis,full_name,qr_token,is_active,classes(name)")
    .eq("user_id", userId)
    .maybeSingle();
  const me = data as unknown as Me | null;

  if (!me) {
    return (
      <div className={`${card} p-6 text-center text-sm text-slate-600`}>
        Data siswa Anda tidak ditemukan. Hubungi Admin sekolah.
        <form action="/auth/signout" method="post" className="mt-4">
          <SubmitButton className={`${btnSecondary} w-full`}>Keluar</SubmitButton>
        </form>
      </div>
    );
  }

  const { data: att } = await supabase
    .from("attendances")
    .select("date,status,check_in_time")
    .eq("student_id", me.id)
    .order("date", { ascending: false })
    .limit(14);
  const history = (att ?? []) as Att[];
  const today = todayIn(tenant.timezone);
  const todayAtt = history.find((a) => a.date === today);

  return (
    <div className="space-y-4">
      <AutoRefresh seconds={20} />
      <div className={`${card} p-6 text-center`}>
        {me.is_active ? (
          <>
            <QrImage value={me.qr_token} size={240} />
            <p className="mt-3 text-xs text-slate-500">Tunjukkan QR ini ke petugas saat absen. Naikkan kecerahan layar.</p>
          </>
        ) : (
          <p className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">Akun siswa nonaktif. Hubungi Admin sekolah.</p>
        )}
        <h1 className="mt-4 text-lg font-bold text-slate-900">{me.full_name}</h1>
        <p className="text-sm text-slate-500">
          NIS {me.nis} · {me.classes?.name ?? "-"}
        </p>
        <div className="mt-3 flex items-center justify-center gap-2 text-sm">
          <span className="text-slate-500">Hari ini:</span>
          {todayAtt ? (
            <>
              <StatusBadge status={todayAtt.status} />
              <span className="text-slate-500">{formatTime(todayAtt.check_in_time, tenant.timezone)}</span>
            </>
          ) : (
            <span className="font-semibold text-slate-700">Belum absen</span>
          )}
        </div>
        <p className="mt-4 text-[11px] text-slate-400">Jangan bagikan QR ini ke orang lain.</p>
      </div>

      <div className={card}>
        <h2 className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-700">Riwayat 14 hari terakhir</h2>
        <ul className="divide-y divide-slate-100">
          {history.map((a) => (
            <li key={a.date} className="flex items-center justify-between px-4 py-2.5 text-sm">
              <span className="text-slate-700">{a.date}</span>
              <span className="flex items-center gap-2">
                <span className="text-xs text-slate-500">{formatTime(a.check_in_time, tenant.timezone)}</span>
                <StatusBadge status={a.status} />
              </span>
            </li>
          ))}
          {history.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">Belum ada riwayat.</li>}
        </ul>
      </div>

      <form action="/auth/signout" method="post">
        <SubmitButton className={`${btnSecondary} w-full`}>
          <LogOut size={16} /> Keluar
        </SubmitButton>
      </form>
    </div>
  );
}
