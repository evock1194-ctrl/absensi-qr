"use server";

import { revalidatePath } from "next/cache";
import { requireStudent } from "@/lib/auth";
import { isDate, str } from "@/lib/utils";

const ERRORS: Record<string, string> = {
  invalid_name: "Nama wajib diisi (maks. 150 karakter).",
  invalid_phone: "Nomor HP tidak valid (6-20 digit, boleh + - spasi).",
  invalid_address: "Alamat maksimal 300 karakter.",
  invalid_birth: "Tanggal lahir tidak valid.",
  invalid_photo: "Foto tidak valid. Coba unggah ulang.",
  not_found: "Data siswa tidak ditemukan.",
};

export async function saveProfile(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const { supabase } = await requireStudent();

  const name = str(formData, "full_name");
  const phone = str(formData, "phone");
  const address = str(formData, "address");
  const birth = str(formData, "birth_date");
  const photo = str(formData, "photo");
  const clearPhoto = str(formData, "clear_photo") === "1";

  if (!name || name.length > 150) return { ok: false, error: ERRORS.invalid_name };
  if (birth && !isDate(birth)) return { ok: false, error: ERRORS.invalid_birth };

  const { error } = await supabase.rpc("update_my_profile", {
    p_name: name,
    p_phone: phone || null,
    p_address: address || null,
    p_birth: birth || null,
    p_photo: photo || null,
    p_clear_photo: clearPhoto,
  });
  if (error) {
    const key = Object.keys(ERRORS).find((k) => error.message.includes(k));
    return { ok: false, error: key ? ERRORS[key] : "Gagal menyimpan data." };
  }

  revalidatePath("/kartu-saya");
  revalidatePath("/profil-saya");
  return { ok: true };
}
