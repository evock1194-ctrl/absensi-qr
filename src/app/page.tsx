import { Landing, type LandingUser } from "@/components/landing";
import { getContext } from "@/lib/auth";
import { homeTarget } from "@/lib/home-target";

export default async function Home() {
  // Landing page terbuka untuk semua. Pengguna yang sudah login melihat tombol sesuai perannya.
  const ctx = await getContext();
  const user: LandingUser | null = ctx
    ? {
        name: ctx.profile.full_name ?? ctx.profile.email,
        email: ctx.profile.email,
        avatar: ctx.profile.avatar_url,
        ...homeTarget(ctx.profile.role, !!ctx.tenant),
      }
    : null;
  return <Landing user={user} />;
}
