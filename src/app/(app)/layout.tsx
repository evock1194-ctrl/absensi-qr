import Link from "next/link";
import { QrCode } from "lucide-react";
import { requireContext, isAdmin } from "@/lib/auth";
import { MotionRoot } from "@/components/motion-root";
import { PresenceBeacon } from "@/components/presence";
import { BottomNav, SidebarNav, type NavItem } from "@/components/nav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile, tenant } = await requireContext();
  const admin = isAdmin(profile.role);

  const sidebar: NavItem[] = [
    { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
    { href: "/scan", label: "Scan QR", icon: "scan" },
    { href: "/siswa", label: "Data Siswa", icon: "siswa" },
    ...(admin ? ([{ href: "/kelas", label: "Data Kelas", icon: "kelas" }] as NavItem[]) : []),
    ...(admin ? ([{ href: "/pendaftaran", label: "Pendaftaran", icon: "pendaftaran" }] as NavItem[]) : []),
    { href: "/pengajuan-izin", label: "Pengajuan Izin", icon: "izin" },
    { href: "/laporan", label: "Laporan", icon: "laporan" },
    ...(admin ? ([{ href: "/pengaturan", label: "Pengaturan", icon: "pengaturan" }] as NavItem[]) : []),
    { href: "/akun", label: "Akun", icon: "akun" },
  ];
  const bottom: NavItem[] = [
    { href: "/dashboard", label: "Home", icon: "dashboard" },
    { href: "/scan", label: "Scan", icon: "scan" },
    { href: "/siswa", label: "Siswa", icon: "siswa" },
  ];
  // Muncul di lembar "Menu" (titik tiga) pada mobile.
  const more: NavItem[] = [
    ...(admin ? ([{ href: "/kelas", label: "Data Kelas", icon: "kelas" }] as NavItem[]) : []),
    ...(admin ? ([{ href: "/pendaftaran", label: "Pendaftaran Siswa", icon: "pendaftaran" }] as NavItem[]) : []),
    { href: "/pengajuan-izin", label: "Pengajuan Izin", icon: "izin" },
    { href: "/laporan", label: "Laporan", icon: "laporan" },
    ...(admin ? ([{ href: "/pengaturan", label: "Pengaturan", icon: "pengaturan" }] as NavItem[]) : []),
    { href: "/akun", label: "Akun", icon: "akun" },
  ];

  return (
    <MotionRoot>
      <div className="relative min-h-dvh overflow-x-hidden bg-gradient-to-b from-white via-indigo-50/50 to-violet-100/60">
        <PresenceBeacon />
        <div className="bg-grid-fade pointer-events-none absolute inset-x-0 top-0 h-96 print:hidden" />
        <div className="pointer-events-none absolute -left-24 top-32 h-72 w-72 rounded-full bg-violet-400/20 blur-3xl print:hidden" />
        <div className="pointer-events-none absolute -right-20 top-[28rem] h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl print:hidden" />
        <aside className="fixed inset-y-0 left-0 z-20 hidden w-20 flex-col border-r border-white/70 bg-white/75 p-3 backdrop-blur-md md:flex lg:w-[260px] lg:p-4 print:hidden">
          <Link href="/" title="Ke beranda" className="mb-6 flex items-center gap-3 rounded-xl px-1 transition hover:opacity-80">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30">
              <QrCode size={22} />
            </span>
            <div className="hidden min-w-0 lg:block">
              <p className="text-sm font-extrabold text-slate-900">QR-Hadir</p>
              <p className="truncate text-xs text-slate-500">{tenant.name}</p>
            </div>
          </Link>
          <SidebarNav items={sidebar} />
        </aside>
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-white/60 bg-white/75 px-4 py-3 backdrop-blur-md md:hidden print:hidden">
          <Link href="/" title="Ke beranda" className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30">
              <QrCode size={18} />
            </span>
            <p className="truncate text-sm font-bold text-slate-900">{tenant.name}</p>
          </Link>
        </header>
        <main className="relative px-4 pb-28 pt-5 md:ml-20 md:px-6 md:pb-8 lg:ml-[260px] lg:px-8 print:m-0 print:p-0">{children}</main>
        <BottomNav items={bottom} more={more} />
      </div>
    </MotionRoot>
  );
}
