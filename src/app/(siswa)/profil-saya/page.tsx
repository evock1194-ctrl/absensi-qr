import { requireStudent } from "@/lib/auth";
import { signPhotoUrls } from "@/lib/photos";
import { ProfileForm } from "./profile-form";

interface Me {
  id: string;
  nis: string;
  full_name: string;
  phone: string | null;
  address: string | null;
  birth_date: string | null;
  photo_path: string | null;
  classes: { name: string } | null;
}

export default async function ProfilSayaPage() {
  const { supabase, userId, tenant } = await requireStudent();

  const { data } = await supabase
    .from("students")
    .select("id,nis,full_name,phone,address,birth_date,photo_path,classes(name)")
    .eq("user_id", userId)
    .maybeSingle();
  const me = data as unknown as Me | null;
  if (!me) return <p className="text-center text-sm text-slate-600">Data siswa tidak ditemukan. Hubungi Admin sekolah.</p>;

  const urls = await signPhotoUrls(supabase, [me.photo_path]);

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold text-slate-900">Profil Saya</h1>
      <ProfileForm
        tenantId={tenant.id}
        studentId={me.id}
        nis={me.nis}
        className={me.classes?.name ?? "-"}
        photoUrl={me.photo_path ? (urls.get(me.photo_path) ?? null) : null}
        initial={{
          full_name: me.full_name,
          phone: me.phone ?? "",
          address: me.address ?? "",
          birth_date: me.birth_date ?? "",
          photo_path: me.photo_path,
        }}
      />
    </div>
  );
}
