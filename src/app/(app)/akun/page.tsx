import Link from "next/link";
import { LogOut } from "lucide-react";
import { isAdmin, requireContext } from "@/lib/auth";
import { btnSecondary, card, PageHeader } from "@/components/ui";

export default async function AkunPage() {
  const { profile, tenant } = await requireContext();
  const admin = isAdmin(profile.role);
  const links = [
    { href: "/laporan", label: "Laporan" },
    ...(admin
      ? [
          { href: "/kelas", label: "Data Kelas" },
          { href: "/pengaturan", label: "Pengaturan" },
        ]
      : []),
  ];

  return (
    <div className="mx-auto max-w-md">
      <PageHeader title="Akun" />
      <div className={`${card} mb-4 p-4`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {profile.avatar_url && <img src={profile.avatar_url} alt="" referrerPolicy="no-referrer" className="mb-3 h-14 w-14 rounded-full" />}
        <p className="font-semibold text-slate-900">{profile.full_name ?? profile.email}</p>
        <p className="text-sm text-slate-500">{profile.email}</p>
        <p className="mt-2 text-xs text-slate-500">
          {tenant.name} · {profile.role === "admin" ? "Admin" : "Operator"}
        </p>
      </div>

      <ul className={`${card} mb-4 divide-y divide-slate-100 md:hidden`}>
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="block px-4 py-3 text-sm font-medium text-slate-700">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>

      <form action="/auth/signout" method="post">
        <button type="submit" className={`${btnSecondary} w-full`}>
          <LogOut size={16} /> Keluar
        </button>
      </form>
    </div>
  );
}
