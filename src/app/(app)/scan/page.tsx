import { requireContext } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import type { ClassRow } from "@/lib/types";
import { ScanClient } from "./scan-client";

export default async function ScanPage() {
  const { supabase } = await requireContext();
  const { data: classes } = await supabase.from("classes").select("id,name,academic_year").order("name");

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Scan QR" subtitle="Arahkan kamera ke kartu QR siswa" />
      <ScanClient classes={(classes ?? []) as ClassRow[]} />
    </div>
  );
}
