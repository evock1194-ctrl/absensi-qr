import "server-only";
import writeExcelFile, { type Row, type Sheet } from "write-excel-file/node";
import { readSheet } from "read-excel-file/node";
import { parseCsv } from "@/lib/utils";

export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Sel header tabel (teks putih di latar indigo). */
export const head = (value: string) => ({
  value,
  type: String,
  fontWeight: "bold" as const,
  textColor: "#FFFFFF",
  backgroundColor: "#4F46E5",
});

/** Sel teks. Format "@" mencegah Excel mengubah NIS "00123" menjadi angka 123. */
export const textCell = (value: string) => ({ value, type: String, format: "@" });

export const plain = (value: string, bold = false) => ({ value, type: String, ...(bold ? { fontWeight: "bold" as const } : {}) });

export async function buildWorkbook(sheets: Sheet<Buffer>[]): Promise<Buffer> {
  return writeExcelFile(sheets).toBuffer();
}

export function xlsxResponse(buffer: Buffer, filename: string) {
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": XLSX_MIME,
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

export type { Row };

export class UploadError extends Error {}

/**
 * Membaca file upload (.xlsx atau .csv) menjadi baris-baris teks.
 * Sheet pertama yang dibaca. Baris yang seluruhnya kosong dibuang.
 */
export async function readRows(file: File, maxBytes: number): Promise<string[][]> {
  if (file.size === 0) throw new UploadError("File kosong.");
  if (file.size > maxBytes) throw new UploadError(`File terlalu besar (maks. ${Math.round(maxBytes / 1_000_000)} MB).`);
  const buf = Buffer.from(await file.arrayBuffer());
  const isZip = buf[0] === 0x50 && buf[1] === 0x4b; // "PK" = .xlsx
  const isOldXls = buf[0] === 0xd0 && buf[1] === 0xcf; // OLE2 = .xls lama
  if (isOldXls) throw new UploadError("Format .xls lama tidak didukung. Simpan ulang sebagai .xlsx.");
  if (!isZip) return parseCsv(buf.toString("utf8"));
  let data: unknown[][];
  try {
    data = (await readSheet(buf)) as unknown[][];
  } catch {
    throw new UploadError("File Excel tidak bisa dibaca. Pastikan formatnya .xlsx.");
  }
  return data
    .map((row) => row.map((v) => (v === null || v === undefined ? "" : v instanceof Date ? v.toISOString().slice(0, 10) : String(v).trim())))
    .filter((row) => row.some((c) => c !== ""));
}
