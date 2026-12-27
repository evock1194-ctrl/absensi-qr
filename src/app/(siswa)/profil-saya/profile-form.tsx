"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { resizeToSquareJpeg } from "@/lib/image";
import { btnPrimary, btnSecondary, cardGlass, input, label, Notice } from "@/components/ui";
import { saveProfile } from "./actions";

const BUCKET = "student-photos";

interface Props {
  tenantId: string;
  studentId: string;
  nis: string;
  className: string;
  initial: { full_name: string; phone: string; address: string; birth_date: string; photo_path: string | null };
  photoUrl: string | null;
}

export function ProfileForm({ tenantId, studentId, nis, className, initial, photoUrl }: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(photoUrl);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setMsg({ kind: "error", text: "File harus berupa gambar." });
      return;
    }
    try {
      const resized = await resizeToSquareJpeg(file);
      setBlob(resized);
      setRemovePhoto(false);
      setPreview(URL.createObjectURL(resized));
      setMsg(null);
    } catch {
      setMsg({ kind: "error", text: "Gambar tidak bisa dibaca. Coba foto lain (JPG/PNG)." });
    }
  }

  function onRemove() {
    setBlob(null);
    setPreview(null);
    setRemovePhoto(true);
    if (fileRef.current) fileRef.current.value = "";
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setMsg(null);

    startTransition(async () => {
      const supabase = createClient();
      const path = `${tenantId}/${studentId}/avatar.jpg`;

      if (blob) {
        const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
          upsert: true,
          contentType: "image/jpeg",
          cacheControl: "3600",
        });
        if (error) {
          setMsg({ kind: "error", text: "Gagal mengunggah foto. Pastikan ukuran kecil dan coba lagi." });
          return;
        }
        fd.set("photo", path);
      }
      if (removePhoto) fd.set("clear_photo", "1");

      const res = await saveProfile(fd);
      if (!res.ok) {
        setMsg({ kind: "error", text: res.error ?? "Gagal menyimpan." });
        return;
      }
      if (removePhoto && initial.photo_path) await supabase.storage.from(BUCKET).remove([initial.photo_path]);
      setBlob(null);
      setRemovePhoto(false);
      setMsg({ kind: "ok", text: "Data tersimpan." });
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {msg && <Notice kind={msg.kind === "ok" ? "success" : "error"}>{msg.text}</Notice>}

      <div className={`${cardGlass} flex flex-col items-center gap-3 p-5`}>
        <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-slate-100 ring-4 ring-indigo-100">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Foto profil" width={112} height={112} className="h-full w-full object-cover" />
          ) : (
            <Camera size={34} className="text-slate-400" />
          )}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => fileRef.current?.click()} className={btnSecondary}>
            <Camera size={16} /> {preview ? "Ganti foto" : "Unggah foto"}
          </button>
          {preview && (
            <button type="button" onClick={onRemove} className={`${btnSecondary} text-rose-600`} aria-label="Hapus foto">
              <Trash2 size={16} />
            </button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/*" onChange={onPick} className="hidden" />
        <p className="text-center text-xs text-slate-500">Foto wajah yang jelas membantu petugas mencocokkan saat absen. Otomatis dipotong persegi dan dikecilkan.</p>
      </div>

      <div className={`${cardGlass} space-y-4 p-5`}>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className={label}>NIS / NISN</p>
            <p className="font-semibold text-slate-800">{nis}</p>
          </div>
          <div>
            <p className={label}>Kelas</p>
            <p className="font-semibold text-slate-800">{className}</p>
          </div>
        </div>
        <p className="text-xs text-slate-500">NIS, nama, dan kelas hanya bisa diubah oleh Admin sekolah.</p>

        <div>
          <p className={label}>Nama lengkap</p>
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800">{initial.full_name}</p>
          <p className="mt-1 text-xs text-slate-500">Nama dikunci. Jika ada kesalahan penulisan, minta Admin sekolah memperbaikinya.</p>
        </div>
        <div>
          <label htmlFor="phone" className={label}>
            Nomor HP / WhatsApp
          </label>
          <input id="phone" name="phone" type="tel" inputMode="tel" maxLength={20} defaultValue={initial.phone} placeholder="08xxxxxxxxxx" className={input} />
        </div>
        <div>
          <label htmlFor="birth_date" className={label}>
            Tanggal lahir
          </label>
          <input id="birth_date" name="birth_date" type="date" defaultValue={initial.birth_date} className={input} />
        </div>
        <div>
          <label htmlFor="address" className={label}>
            Alamat
          </label>
          <textarea id="address" name="address" rows={3} maxLength={300} defaultValue={initial.address} className={input} />
        </div>
      </div>

      <button type="submit" disabled={pending} className={`${btnPrimary} w-full`}>
        {pending && <Loader2 size={16} className="animate-spin" />}
        {pending ? "Menyimpan..." : "Simpan perubahan"}
      </button>
    </form>
  );
}
