/** Pesan untuk hasil RPC siswa (klaim / daftar). */
export function gabungMessage(result: string | undefined): string {
  switch (result) {
    case "not_found":
      return "Data tidak cocok. Periksa kembali kode dan NIS.";
    case "locked":
      return "Terlalu banyak percobaan gagal. Coba lagi 15 menit lagi.";
    case "already_claimed":
      return "Data siswa ini sudah terhubung ke akun lain. Hubungi Admin sekolah.";
    case "inactive":
      return "Data siswa ini nonaktif. Hubungi Admin sekolah.";
    case "nis_taken":
      return "NIS ini sudah terhubung ke akun lain. Hubungi Admin sekolah.";
    case "already_pending":
      return "Anda sudah punya pendaftaran yang menunggu persetujuan.";
    case "invalid":
      return "Data tidak valid. Periksa NIS, nama, dan kelas.";
    default:
      return "Terjadi kesalahan. Coba lagi.";
  }
}
