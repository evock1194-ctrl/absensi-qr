"use client";

import Link, { useLinkStatus } from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ClipboardList, Loader2, MoreHorizontal, UserCheck, LayoutDashboard, ScanLine, Users, School, FileBarChart, Settings, UserCircle } from "lucide-react";

const ICONS = { dashboard: LayoutDashboard, scan: ScanLine, siswa: Users, kelas: School, laporan: FileBarChart, pengaturan: Settings, akun: UserCircle, pendaftaran: UserCheck, izin: ClipboardList };

export interface NavItem {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
}

/**
 * Menu aktif dihitung secara optimistis: begitu diklik langsung ditandai aktif,
 * tanpa menunggu halaman tujuan selesai dimuat dari server.
 */
function useActive() {
  const pathname = usePathname();
  const [clicked, setClicked] = useState<{ href: string; from: string } | null>(null);
  const current = clicked && clicked.from === pathname ? clicked.href : pathname;
  return {
    isActive: (href: string) => current === href || current.startsWith(href + "/"),
    onClick: (href: string) => setClicked({ href, from: pathname }),
  };
}

function PendingSpinner() {
  const { pending } = useLinkStatus();
  return pending ? <Loader2 size={14} className="absolute right-2 top-2 animate-spin opacity-70" aria-hidden /> : null;
}

export function SidebarNav({ items }: { items: NavItem[] }) {
  const { isActive, onClick } = useActive();
  return (
    <nav className="flex flex-col gap-1">
      {items.map(({ href, label, icon }) => {
        const Icon = ICONS[icon];
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            title={label}
            onClick={() => onClick(href)}
            className={`relative flex items-center justify-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium lg:justify-start ${
              active ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Icon size={20} />
            <span className="hidden lg:inline">{label}</span>
            <PendingSpinner />
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Navigasi bawah (mobile): 3 menu utama + tombol titik tiga yang membuka
 * lembar menu berisi sisa menu (Kelas, Laporan, Pengaturan, Akun).
 */
export function BottomNav({ items, more }: { items: NavItem[]; more: NavItem[] }) {
  const { isActive, onClick } = useActive();
  const [open, setOpen] = useState(false);
  const moreActive = more.some((m) => isActive(m.href));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 md:hidden print:hidden" role="dialog" aria-modal="true" aria-label="Menu lainnya">
          <button type="button" aria-label="Tutup menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-slate-900/40" />
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-xl">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300" />
            <ul className="space-y-1">
              {more.map(({ href, label, icon }) => {
                const Icon = ICONS[icon];
                const active = isActive(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={() => {
                        onClick(href);
                        setOpen(false);
                      }}
                      className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                        active ? "bg-indigo-50 text-indigo-700" : "text-slate-700 active:bg-slate-100"
                      }`}
                    >
                      <Icon size={20} />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-4 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden print:hidden">
        {items.map(({ href, label, icon }) => {
          const Icon = ICONS[icon];
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => {
                onClick(href);
                setOpen(false);
              }}
              className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${active ? "text-indigo-600" : "text-slate-500"}`}
            >
              <Icon size={22} />
              {label}
              <PendingSpinner />
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${open || moreActive ? "text-indigo-600" : "text-slate-500"}`}
        >
          <MoreHorizontal size={22} />
          Menu
        </button>
      </nav>
    </>
  );
}
