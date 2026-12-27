import type { UserRole } from "@/lib/types";

/** Tujuan tombol utama di landing page bagi pengguna yang sudah login. */
export function homeTarget(role: UserRole, hasTenant: boolean): { href: string; label: string } {
  if (role === "super_admin") return { href: "/super", label: "Buka Panel Super Admin" };
  if (!hasTenant) return { href: "/onboarding", label: "Lanjutkan Pendaftaran" };
  if (role === "siswa") return { href: "/kartu-saya", label: "Buka Kartu Saya" };
  return { href: "/dashboard", label: "Buka Dashboard" };
}
