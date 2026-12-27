"use client";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { FileText, Home, Loader2, UserCircle } from "lucide-react";

const ITEMS = [
  { href: "/kartu-saya", label: "Beranda", Icon: Home },
  { href: "/izin-saya", label: "Izin", Icon: FileText },
  { href: "/profil-saya", label: "Profil", Icon: UserCircle },
];

function Spinner() {
  const { pending } = useLinkStatus();
  return pending ? <Loader2 size={12} className="absolute right-2 top-1.5 animate-spin opacity-70" aria-hidden /> : null;
}

export function SiswaNav() {
  const pathname = usePathname();
  const [clicked, setClicked] = useState<{ href: string; from: string } | null>(null);
  const current = clicked && clicked.from === pathname ? clicked.href : pathname;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <div className="mx-auto grid max-w-sm grid-cols-3 gap-1 rounded-2xl border border-white/70 bg-white/80 p-1.5 shadow-xl shadow-indigo-900/10 backdrop-blur-md">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = current.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setClicked({ href, from: pathname })}
              className={`relative flex flex-col items-center gap-0.5 rounded-xl py-2 text-[11px] font-semibold transition-colors ${
                active ? "text-white" : "text-slate-500 hover:text-indigo-600"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="siswa-nav-pill"
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 shadow-md shadow-indigo-500/30"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <span className="relative flex flex-col items-center gap-0.5">
                <Icon size={21} />
                {label}
              </span>
              <Spinner />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
