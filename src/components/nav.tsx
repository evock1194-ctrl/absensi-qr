"use client";

import Link, { useLinkStatus } from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Loader2, LayoutDashboard, ScanLine, Users, School, FileBarChart, Settings, UserCircle } from "lucide-react";

const ICONS = { dashboard: LayoutDashboard, scan: ScanLine, siswa: Users, kelas: School, laporan: FileBarChart, pengaturan: Settings, akun: UserCircle };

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

export function BottomNav({ items }: { items: NavItem[] }) {
  const { isActive, onClick } = useActive();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden print:hidden">
      {items.map(({ href, label, icon }) => {
        const Icon = ICONS[icon];
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => onClick(href)}
            className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${active ? "text-indigo-600" : "text-slate-500"}`}
          >
            <Icon size={22} />
            {label}
            <PendingSpinner />
          </Link>
        );
      })}
    </nav>
  );
}
