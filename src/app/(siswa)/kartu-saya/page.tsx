import { requireStudent } from "@/lib/auth";
import { AutoRefresh } from "@/components/auto-refresh";
import { signPhotoUrls } from "@/lib/photos";
import type { AttendanceStatus } from "@/lib/types";
import { isMonth, monthRange, todayIn } from "@/lib/utils";
import { AttendanceCalendar } from "./calendar";
import { HeroCard, HistoryList, MonthPanel } from "./kartu-view";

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
  const stats = [
    { label: "Hadir", value: sum.hadir },
    { label: "Terlambat", value: sum.terlambat },
    { label: "Izin", value: sum.izin },
    { label: "Sakit", value: sum.sakit },
    { label: "Alpha", value: sum.alpha },
  ] as const;
  return (
    <div className="space-y-4">
      <AutoRefresh seconds={30} />
      <HeroCard
        name={me.full_name}
        nis={me.nis}
        className={me.classes?.name ?? "-"}
        photoUrl={photoUrl}
        qrToken={me.qr_token}
        active={me.is_active}
        todayStatus={todayAtt?.status ?? null}
        todayTime={todayAtt?.time ?? null}
        hasPhoto={!!photoUrl}
      />
      <MonthPanel
        monthLabel={`${BULAN[m - 1]} ${y}`}
        prev={shiftMonth(month, -1)}
        next={shiftMonth(month, 1)}
        hasNext={month < currentMonth}
        pct={pct}
        efektif={sum.efektif}
        stats={[...stats]}
      >
        <AttendanceCalendar month={month} statusByDate={statusByDate} today={today} />
      </MonthPanel>
      <HistoryList items={[...sum.days].reverse()} />
    </div>
  );
}
