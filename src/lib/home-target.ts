import type { UserRole } from "@/lib/types";

/** Tujuan tombol utama di landing page bagi pengguna yang sudah login. */
export function homeTarget(role: UserRole, hasTenant: boolean): { href: string; label: string; short: string } {
  if (role === "super_admin") return { href: "/super", label: "Buka Panel Super Admin", short: "Panel Admin" };
  if (!hasTenant) return { href: "/onboarding", label: "Lanjutkan Pendaftaran", short: "Lanjutkan" };
  if (role === "siswa") return { href: "/kartu-saya", label: "Buka Kartu Saya", short: "Kartu Saya" };
  return { href: "/dashboard", label: "Buka Dashboard", short: "Dashboard" };
}
