import { Landing } from "@/components/landing";

export default function Home() {
  // Pengguna yang sudah login dialihkan ke /dashboard oleh proxy.ts.
  return <Landing />;
}
