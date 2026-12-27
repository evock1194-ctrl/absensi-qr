"use client";

import { QRCodeSVG } from "qrcode.react";
import { Printer } from "lucide-react";
import { btnPrimary } from "@/components/ui";

export function QrCard({ token, name, nis, className, school }: { token: string; name: string; nis: string; className: string; school: string }) {
  return (
    <div className="flex break-inside-avoid items-center gap-3 rounded-xl border-2 border-slate-300 bg-white p-3">
      <QRCodeSVG value={token} size={104} level="M" marginSize={1} />
      <div className="min-w-0">
        <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-indigo-600">{school}</p>
        <p className="mt-0.5 text-sm font-bold leading-tight text-slate-900">{name}</p>
        <p className="mt-1 text-xs text-slate-600">NIS {nis}</p>
        <p className="text-xs text-slate-600">{className}</p>
      </div>
    </div>
  );
}

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={btnPrimary}>
      <Printer size={16} /> Cetak
    </button>
  );
}
