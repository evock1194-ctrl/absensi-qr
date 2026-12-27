import { QrCode } from "lucide-react";
import { requireContext, isAdmin } from "@/lib/auth";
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
    <div className="min-h-dvh bg-slate-50">
      <PresenceBeacon />
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-20 flex-col border-r border-slate-200 bg-white p-3 md:flex lg:w-[260px] lg:p-4 print:hidden">
        <div className="mb-6 flex items-center gap-3 px-1">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <QrCode size={22} />
          </span>
          <div className="hidden min-w-0 lg:block">
            <p className="text-sm font-bold text-slate-900">QR-Hadir</p>
            <p className="truncate text-xs text-slate-500">{tenant.name}</p>
          </div>
        </div>
        <SidebarNav items={sidebar} />
      </aside>

      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-3 md:hidden print:hidden">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
          <QrCode size={18} />
        </span>
        <p className="truncate text-sm font-bold text-slate-900">{tenant.name}</p>
      </header>

      <main className="px-4 pb-24 pt-5 md:ml-20 md:px-6 md:pb-8 lg:ml-[260px] lg:px-8 print:m-0 print:p-0">{children}</main>
      <BottomNav items={bottom} more={more} />
    </div>
  );
}
