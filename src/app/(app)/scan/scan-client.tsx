"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Scanner, type IDetectedBarcode, type IScannerError } from "@yudiel/react-qr-scanner";
import { Camera, CameraOff, CheckCircle2, RefreshCw, XCircle, AlertTriangle } from "lucide-react";
import { btnPrimary, btnSecondary, card, input, StatusBadge } from "@/components/ui";
import type { AttendanceStatus, ClassRow, ScanResult } from "@/lib/types";
import { scanAttendance } from "./actions";

interface LogItem {
  id: number;
  name: string;
  nis: string;
  class: string;
  status: AttendanceStatus | null;
  time: string;
  ok: boolean;
  note: string;
}

const DUPLICATE_WINDOW_MS = 4000;

function describe(r: ScanResult): { ok: boolean; tone: "ok" | "warn" | "error"; title: string; detail: string; photoUrl?: string | null } {
  switch (r.result) {
    case "ok":
      return { ok: true, tone: "ok", title: r.status === "terlambat" ? "Berhasil (Terlambat)" : "Berhasil!", detail: `${r.name} - ${r.class}`, photoUrl: r.photoUrl };
    case "duplicate":
      return { ok: false, tone: "warn", title: "Sudah absen hari ini", detail: `${r.name} - ${r.class}${r.time ? ` (${r.time})` : ""}`, photoUrl: r.photoUrl };
    case "inactive":
      return { ok: false, tone: "error", title: "Siswa nonaktif", detail: `${r.name} - ${r.class}` };
    case "wrong_class":
      return { ok: false, tone: "warn", title: "Bukan siswa kelas ini", detail: `${r.name} - ${r.class}` };
    case "not_found":
      return { ok: false, tone: "error", title: "QR tidak dikenali", detail: "Kode tidak terdaftar di sekolah ini." };
    case "invalid":
      return { ok: false, tone: "error", title: "QR tidak valid", detail: "Bukan kartu QR-Hadir." };
    case "forbidden":
      return { ok: false, tone: "error", title: "Tidak diizinkan", detail: "Akun Anda tidak punya akses scan." };
    default:
      return { ok: false, tone: "error", title: "Gagal", detail: r.message ?? "Terjadi kesalahan. Coba lagi." };
  }
}

const TONE = {
  ok: { box: "border-emerald-300 bg-emerald-50 text-emerald-800", Icon: CheckCircle2 },
  warn: { box: "border-amber-300 bg-amber-50 text-amber-800", Icon: AlertTriangle },
  error: { box: "border-rose-300 bg-rose-50 text-rose-800", Icon: XCircle },
};

export function ScanClient({ classes }: { classes: ClassRow[] }) {
  const [running, setRunning] = useState(false);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [classId, setClassId] = useState("");
  const [current, setCurrent] = useState<ReturnType<typeof describe> | null>(null);
  const [log, setLog] = useState<LogItem[]>([]);
  const [camError, setCamError] = useState<string | null>(null);

  const busy = useRef(false);
  const last = useRef<{ value: string; at: number } | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const seq = useRef(0);
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (clearTimer.current) clearTimeout(clearTimer.current);
      audio.current?.close().catch(() => {});
    },
    [],
  );

  const beep = useCallback((good: boolean) => {
    const ctx = audio.current;
    if (!ctx) return;
    const tones = good ? [[880, 0, 0.12]] : [[220, 0, 0.18], [220, 0.24, 0.18]];
    for (const [freq, offset, dur] of tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = "sine";
      gain.gain.value = 0.2;
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + dur);
    }
  }, []);

  const handleScan = useCallback(
    async (codes: IDetectedBarcode[]) => {
      const value = codes[0]?.rawValue?.trim();
      if (!value || busy.current) return;
      const now = Date.now();
      if (last.current && last.current.value === value && now - last.current.at < DUPLICATE_WINDOW_MS) return;

      busy.current = true;
      last.current = { value, at: now };
      let result: ScanResult;
      try {
        result = await scanAttendance(value, classId || null);
      } catch {
        result = { result: "error", message: "Koneksi bermasalah. Coba scan ulang." };
        last.current = null; // izinkan scan ulang segera
      }
      const d = describe(result);
      beep(d.ok);
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(d.ok ? 80 : [120, 60, 120]);
      setCurrent(d);
      if (clearTimer.current) clearTimeout(clearTimer.current);
      clearTimer.current = setTimeout(() => setCurrent(null), 4000);

      const info = "name" in result ? result : null;
      setLog((prev) =>
        [
          {
            id: ++seq.current,
            name: info ? info.name : "-",
            nis: info ? info.nis : "",
            class: info ? info.class : "",
            status: "status" in result ? result.status : null,
            time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }),
            ok: d.ok,
            note: d.ok ? "" : d.title,
          },
          ...prev,
        ].slice(0, 30),
      );
      busy.current = false;
    },
    [classId, beep],
  );

  function start() {
    // Dibuat saat ada interaksi user (syarat autoplay audio di iOS Safari).
    if (!audio.current) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audio.current = new AC();
    }
    audio.current.resume().catch(() => {});
    setCamError(null);
    setRunning(true);
  }

  const onError = useCallback((e: IScannerError) => {
    setCamError(e.message || "Kamera tidak dapat dibuka. Pastikan izin kamera diberikan dan halaman memakai HTTPS.");
    setRunning(false);
  }, []);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section>
        <div className="mb-3 flex items-center gap-2">
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className={input}
            aria-label="Filter kelas"
          >
            <option value="">Semua kelas (otomatis)</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.academic_year})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setFacing((f) => (f === "environment" ? "user" : "environment"))}
            className={`${btnSecondary} shrink-0`}
            aria-label="Ganti kamera"
          >
            <RefreshCw size={16} />
            <span className="hidden sm:inline">Kamera</span>
          </button>
        </div>

        <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-slate-900 lg:aspect-[4/3]">
          {running ? (
            <Scanner
              key={facing}
              onScan={handleScan}
              onError={onError}
              constraints={{ facingMode: facing }}
              allowMultiple
              scanDelay={700}
              formats={["qr_code"]}
              sound={false}
              components={{ finder: true, torch: true }}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-slate-300">
              <CameraOff size={44} />
              <p className="text-sm">{camError ?? "Kamera belum aktif"}</p>
              <button type="button" onClick={start} className={btnPrimary}>
                <Camera size={18} /> {camError ? "Coba lagi" : "Mulai Scan"}
              </button>
            </div>
          )}
        </div>
        {running && (
          <button type="button" onClick={() => setRunning(false)} className={`${btnSecondary} mt-3 w-full`}>
            <CameraOff size={16} /> Hentikan kamera
          </button>
        )}
      </section>

      <section>
        {current && (
          <div
            role="status"
            aria-live="assertive"
            className={`fixed inset-x-3 bottom-20 z-40 rounded-2xl border-2 p-4 shadow-xl md:static md:mb-4 md:shadow-none ${TONE[current.tone].box}`}
          >
            <div className="flex items-center gap-3">
              {current.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={current.photoUrl} alt="" width={64} height={64} className="h-16 w-16 shrink-0 rounded-xl object-cover" />
              ) : (
                (() => {
                  const I = TONE[current.tone].Icon;
                  return <I size={36} className="shrink-0" />;
                })()
              )}
              <div className="min-w-0">
                <p className="text-lg font-bold leading-tight">{current.title}</p>
                <p className="truncate text-sm">{current.detail}</p>
              </div>
            </div>
          </div>
        )}

        <h2 className="mb-2 text-sm font-semibold text-slate-700">Scan terakhir</h2>
        <ul className={`${card} divide-y divide-slate-100`}>
          {log.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{l.name}</p>
                <p className="text-xs text-slate-500">
                  {l.nis && `${l.nis} · `}
                  {l.class && `${l.class} · `}
                  {l.time}
                </p>
              </div>
              {l.ok ? <StatusBadge status={l.status} /> : <span className="text-xs font-semibold text-rose-600">{l.note}</span>}
            </li>
          ))}
          {log.length === 0 && <li className="px-4 py-8 text-center text-sm text-slate-500">Belum ada scan.</li>}
        </ul>
      </section>
    </div>
  );
}
