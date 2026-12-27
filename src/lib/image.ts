/**
 * Potong tengah gambar menjadi persegi lalu perkecil ke `size` px dan ubah ke JPEG.
 * Dijalankan di browser agar upload kecil (sekitar 30-80 KB) dan cepat, bahkan dari foto kamera HP.
 */
export async function resizeToSquareJpeg(file: File, size = 512, quality = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const side = Math.min(bitmap.width, bitmap.height);
    const sx = (bitmap.width - side) / 2;
    const sy = (bitmap.height - side) / 2;
    const out = Math.min(size, side);

    const canvas = document.createElement("canvas");
    canvas.width = out;
    canvas.height = out;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas");
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, out, out);

    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob"))), "image/jpeg", quality),
    );
  } finally {
    bitmap.close();
  }
}
