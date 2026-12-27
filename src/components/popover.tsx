"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Menu kecil yang isinya (form, tombol aksi) baru dirender saat dibuka.
 * Daftar ratusan baris jadi jauh lebih ringan karena tidak membawa form per baris.
 */
export function Popover({
  label,
  children,
  width = "w-72",
  triggerClassName = "inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50",
}: {
  label: React.ReactNode;
  children: React.ReactNode;
  width?: string;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className={triggerClassName}>
        {label}
      </button>
      {open && (
        <div className={`animate-rise absolute right-0 z-30 mt-1 ${width} space-y-2 rounded-2xl border border-white/70 bg-white p-3 text-left shadow-2xl shadow-indigo-900/15`}>
          {children}
        </div>
      )}
    </div>
  );
}
