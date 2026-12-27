"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText, Loader2, Paperclip, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { resizeMaxJpeg } from "@/lib/image";
import { LEAVE_BUCKET, LEAVE_OPTIONS, MAX_DOC_BYTES, type LeaveCategory } from "@/lib/leave";
import { btnPrimary, cardGlass, input, label, Notice } from "@/components/ui";
import { submitLeave } from "./actions";

interface Props {
  tenantId: string;
  studentId: string;
  today: string; // YYYY-MM-DD (zona waktu sekolah)
  minDate: string;
  maxDate: string;
}

export function LeaveForm({ tenantId, studentId, today, minDate, maxDate }: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<LeaveCategory>("sakit");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [doc, setDoc] = useState<{ blob: Blob; name: string; ext: string; type: string } | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const option = LEAVE_OPTIONS.find((o) => o.value === category)!;

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMsg(null);
    try {
      if (file.type === "application/pdf") {
        if (file.size > MAX_DOC_BYTES) throw new Error("PDF maksimal 3 MB.");
        setDoc({ blob: file, name: file.name, ext: "pdf", type: "application/pdf" });
      } else if (file.type.startsWith("image/")) {
        const blob = await resizeMaxJpeg(file);
        if (blob.size > MAX_DOC_BYTES) throw new Error("Gambar terlalu besar.");
        setDoc({ blob, name: file.name, ext: "jpg", type: "image/jpeg" });
      } else {
        throw new Error("Format harus foto (JPG/PNG) atau PDF.");
      }
    } catch (err) {
      setDoc(null);
      if (fileRef.current) fileRef.current.value = "";
      setMsg({ kind: "error", text: err instanceof Error && err.message.length < 60 ? err.message : "File tidak bisa dibaca." });
    }
  }

  function clearDoc() {
    setDoc(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("category", category);
    fd.set("start_date", start);
    fd.set("end_date", end);
    setMsg(null);

    startTransition(async () => {
      const supabase = createClient();
      let path: string | null = null;

      if (doc) {
        path = `${tenantId}/${studentId}/${crypto.randomUUID()}.${doc.ext}`;
        const { error } = await supabase.storage.from(LEAVE_BUCKET).upload(path, doc.blob, { contentType: doc.type, upsert: false });
        if (error) {
          setMsg({ kind: "error", text: "Gagal mengunggah dokumen. Coba lagi." });
          return;
        }
        fd.set("doc", path);
      }

      const res = await submitLeave(fd);
      if (!res.ok) {
        if (path) await supabase.storage.from(LEAVE_BUCKET).remove([path]); // bersihkan file yatim
        setMsg({ kind: "error", text: res.error ?? "Gagal mengirim." });
        return;
      }

      setMsg({ kind: "ok", text: "Pengajuan terkirim. Tunggu persetujuan guru/admin." });
      setDoc(null);
      if (fileRef.current) fileRef.current.value = "";
      (e.target as HTMLFormElement).reset?.();
      setStart(today);
      setEnd(today);
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className={`${cardGlass} space-y-4 p-4`}>
      <h2 className="text-sm font-semibold text-slate-800">Ajukan izin / sakit</h2>
      {msg && <Notice kind={msg.kind === "ok" ? "success" : "error"}>{msg.text}</Notice>}

      <fieldset>
        <legend className={label}>Jenis</legend>
        <div className="space-y-2">
          {LEAVE_OPTIONS.map((o) => (
            <label
              key={o.value}
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm ${
                category === o.value ? "border-indigo-500 bg-indigo-50" : "border-slate-200"
              }`}
            >
              <input
                type="radio"
                name="category_ui"
                value={o.value}
                checked={category === o.value}
                onChange={() => setCategory(o.value)}
                className="mt-1"
              />
              <span>
                <span className="block font-semibold text-slate-800">{o.label}</span>
                <span className="block text-xs text-slate-500">{o.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="start_date" className={label}>
            Mulai
          </label>
          <input
            id="start_date"
            type="date"
            required
            min={minDate}
            max={maxDate}
            value={start}
            onChange={(e) => {
              setStart(e.target.value);
              if (end < e.target.value) setEnd(e.target.value);
            }}
            className={input}
          />
        </div>
        <div>
          <label htmlFor="end_date" className={label}>
            Sampai
          </label>
          <input id="end_date" type="date" required min={start} max={maxDate} value={end} onChange={(e) => setEnd(e.target.value)} className={input} />
        </div>
      </div>

      <div>
        <label htmlFor="reason" className={label}>
          Alasan {category === "izin_lainnya" ? "(wajib)" : "(opsional)"}
        </label>
        <textarea
          id="reason"
          name="reason"
          rows={3}
          maxLength={300}
          required={category === "izin_lainnya"}
          placeholder={category === "sakit" ? "Contoh: demam, istirahat sesuai anjuran dokter" : "Jelaskan singkat"}
          className={input}
        />
      </div>

      <div>
        <p className={label}>Lampiran {option.result === "sakit" ? "(surat dokter, disarankan)" : "(surat izin, opsional)"}</p>
        {doc ? (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <FileText size={16} className="shrink-0 text-indigo-600" />
              <span className="truncate">{doc.name}</span>
              <span className="shrink-0 text-xs text-slate-400">{Math.round(doc.blob.size / 1024)} KB</span>
            </span>
            <button type="button" onClick={clearDoc} aria-label="Hapus lampiran" className="shrink-0 text-slate-400 hover:text-rose-600">
              <X size={16} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            <Paperclip size={16} /> Pilih foto atau PDF (maks. 3 MB)
          </button>
        )}
        <input ref={fileRef} type="file" accept="image/*,application/pdf" onChange={onPick} className="hidden" />
      </div>

      <button type="submit" disabled={pending} className={`${btnPrimary} w-full`}>
        {pending && <Loader2 size={16} className="animate-spin" />}
        {pending ? "Mengirim..." : "Kirim pengajuan"}
      </button>
    </form>
  );
}
