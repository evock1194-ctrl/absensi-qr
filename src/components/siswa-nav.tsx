"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { FileText, Home, Loader2, UserCircle } from "lucide-react";

const ITEMS = [
  { href: "/kartu-saya", label: "Beranda", Icon: Home },
  { href: "/izin-saya", label: "Izin", Icon: FileText },
  { href: "/profil-saya", label: "Profil", Icon: UserCircle },
];

function Spinner() {
  const { pending } = useLinkStatus();
  return pending ? <Loader2 size={14} className="absolute right-4 top-2 animate-spin opacity-70" aria-hidden /> : null;
}

export function SiswaNav() {
  const pathname = usePathname();
  const [clicked, setClicked] = useState<{ href: string; from: string } | null>(null);
  const current = clicked && clicked.from === pathname ? clicked.href : pathname;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
      {ITEMS.map(({ href, label, Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={() => setClicked({ href, from: pathname })}
          className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${current.startsWith(href) ? "text-indigo-600" : "text-slate-500"}`}
        >
          <Icon size={22} />
          {label}
          <Spinner />
        </Link>
      ))}
    </nav>
  );
}
