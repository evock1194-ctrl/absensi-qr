import { QrCode } from "lucide-react";
import { GoogleButton } from "./google-button";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-indigo-50 to-white p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white">
          <QrCode size={30} />
        </span>
        <h1 className="text-2xl font-bold text-slate-900">QR-Hadir</h1>
        <p className="mb-6 mt-1 text-sm text-slate-500">Absensi kelas berbasis QR Code</p>
        {error && (
          <p className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-left text-sm text-rose-700">
            {error === "profile"
              ? "Login Google berhasil, tetapi data profil tidak ditemukan di database. Pastikan migrasi SQL (supabase/migrations/0001_init.sql) sudah dijalankan, lalu coba lagi."
              : "Login gagal. Silakan coba lagi."}
          </p>
        )}
        <GoogleButton />
      </div>
    </main>
  );
}
