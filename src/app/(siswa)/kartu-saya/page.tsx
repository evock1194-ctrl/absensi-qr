import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { requireStudent } from "@/lib/auth";
import { AutoRefresh } from "@/components/auto-refresh";
import { QrImage } from "@/components/qr-image";
import { signPhotoUrls } from "@/lib/photos";
import { card, StatusBadge } from "@/components/ui";
import type { AttendanceStatus } from "@/lib/types";
import { isMonth, monthRange, todayIn } from "@/lib/utils";
import { AttendanceCalendar } from "./calendar";

interface Me {
  id: string;
  nis: string;
  full_name: string;
  qr_token: string;
  is_active: boolean;
  photo_path: string | null;
  classes: { name: string } | null;
}

interface Summary {
  efektif: number;
  hadir: number;
  terlambat: number;
  izin: number;
  sakit: number;
  alpha: number;
  days: { date: string; status: AttendanceStatus; time: string | null }[];
}

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default async function KartuSayaPage({ searchParams }: { searchParams: Promise<{ bulan?: string }> }) {
  const { supabase, userId, tenant } = await requireStudent();
  const sp = await searchParams;

  const today = todayIn(tenant.timezone);
  const currentMonth = today.slice(0, 7);
  const month = isMonth(sp.bulan) && sp.bulan <= currentMonth ? sp.bulan : currentMonth;
  const { start, end } = monthRange(month);

  // Dua query paralel: data siswa + ringkasan absensi bulan terpilih.
  const [{ data }, { data: sumData }] = await Promise.all([
    supabase
      .from("students")
      .select("id,nis,full_name,qr_token,is_active,photo_path,classes(name)")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase.rpc("my_attendance_summary", { p_start: start, p_end: end }),
  ]);
  const me = data as unknown as Me | null;
  if (!me) return <p className="text-center text-sm text-slate-600">Data siswa tidak ditemukan. Hubungi Admin sekolah.</p>;

  const sum = (sumData as Summary | null) ?? { efektif: 0, hadir: 0, terlambat: 0, izin: 0, sakit: 0, alpha: 0, days: [] };
  const urls = await signPhotoUrls(supabase, [me.photo_path]);
  const photoUrl = me.photo_path ? urls.get(me.photo_path) : undefined;

  const statusByDate = Object.fromEntries(sum.days.map((d) => [d.date, d.status])) as Record<string, AttendanceStatus>;
  const todayAtt = sum.days.find((d) => d.date === today);
  const pct = sum.efektif > 0 ? Math.round(((sum.hadir + sum.terlambat) / sum.efektif) * 100) : null;

  const [y, m] = month.split("-").map(Number);
  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);

  const stats = [
    { label: "Hadir", value: sum.hadir, cls: "text-emerald-600" },
    { label: "Terlambat", value: sum.terlambat, cls: "text-orange-600" },
    { label: "Izin", value: sum.izin, cls: "text-amber-600" },
    { label: "Sakit", value: sum.sakit, cls: "text-amber-600" },
    { label: "Alpha", value: sum.alpha, cls: "text-rose-600" },
  ];

  return (
    <div className="space-y-4">
      <AutoRefresh seconds={30} />

      <div className={`${card} p-5 text-center`}>
        <div className="mb-4 flex items-center gap-3 text-left">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-100 text-lg font-bold text-indigo-600">
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl} alt="" width={56} height={56} className="h-full w-full object-cover" />
            ) : (
              me.full_name.slice(0, 1).toUpperCase()
            )}
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold text-slate-900">{me.full_name}</h1>
            <p className="text-xs text-slate-500">
              NIS {me.nis} · {me.classes?.name ?? "-"}
            </p>
          </div>
        </div>

        {me.is_active ? (
          <>
            <QrImage value={me.qr_token} size={220} />
            <p className="mt-2 text-xs text-slate-500">Tunjukkan QR ini ke petugas. Naikkan kecerahan layar.</p>
          </>
        ) : (
          <p className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">Akun siswa nonaktif. Hubungi Admin sekolah.</p>
        )}

        <div className="mt-3 flex items-center justify-center gap-2 text-sm">
          <span className="text-slate-500">Hari ini:</span>
          {todayAtt ? (
            <>
              <StatusBadge status={todayAtt.status} />
              <span className="text-slate-500">{todayAtt.time ?? "-"}</span>
            </>
          ) : (
            <span className="font-semibold text-slate-700">Belum absen</span>
          )}
        </div>
        <Link href="/izin-saya" className="mt-3 inline-block rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
          Ajukan izin / sakit
        </Link>
        {!photoUrl && (
          <Link href="/profil-saya" className="ml-3 mt-3 inline-block text-xs font-semibold text-indigo-600 underline">
            Tambahkan foto profil
          </Link>
        )}
      </div>

      <div className={`${card} p-4`}>
        <div className="mb-3 flex items-center justify-between">
          <Link href={`/kartu-saya?bulan=${prev}`} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Bulan sebelumnya">
            <ChevronLeft size={20} />
          </Link>
          <h2 className="text-sm font-semibold text-slate-800">
            {BULAN[m - 1]} {y}
          </h2>
          {month < currentMonth ? (
            <Link href={`/kartu-saya?bulan=${next}`} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Bulan berikutnya">
              <ChevronRight size={20} />
            </Link>
          ) : (
            <span className="p-1.5 text-slate-200">
              <ChevronRight size={20} />
            </span>
          )}
        </div>

        <div className="mb-4 flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-full bg-indigo-50 text-indigo-700">
            <span className="text-lg font-bold leading-none">{pct === null ? "-" : `${pct}%`}</span>
            <span className="text-[9px] font-medium">hadir</span>
          </div>
          <div className="grid flex-1 grid-cols-5 gap-1 text-center">
            {stats.map((s) => (
              <div key={s.label}>
                <p className={`text-lg font-bold ${s.cls}`}>{s.value}</p>
                <p className="text-[10px] text-slate-500">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        <AttendanceCalendar month={month} statusByDate={statusByDate} today={today} />
        <p className="mt-3 text-[11px] text-slate-400">
          {sum.efektif} hari efektif bulan ini. Alpha mencakup hari tanpa catatan kehadiran.
        </p>
      </div>

      <div className={card}>
        <h2 className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-700">Riwayat bulan ini</h2>
        <ul className="divide-y divide-slate-100">
          {[...sum.days].reverse().map((a) => (
            <li key={a.date} className="flex items-center justify-between px-4 py-2.5 text-sm">
              <span className="text-slate-700">{a.date}</span>
              <span className="flex items-center gap-2">
                <span className="text-xs text-slate-500">{a.time ?? "-"}</span>
                <StatusBadge status={a.status} />
              </span>
            </li>
          ))}
          {sum.days.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">Belum ada riwayat.</li>}
        </ul>
      </div>
    </div>
  );
}
