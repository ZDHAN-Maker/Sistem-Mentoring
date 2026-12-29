// Pustaka PDF/Excel berukuran ~900 KB, jadi baru diunduh saat pengguna menekan tombol ekspor.
const load = () => import("./exportReport");

const run = async (method, options) => {
  try {
    const mod = await load();
    return mod[method](options);
  } catch (err) {
    console.error("Gagal menyiapkan ekspor:", err);
    alert("Gagal menyiapkan berkas ekspor. Periksa koneksi internet lalu coba lagi.");
    return undefined;
  }
};

export const exportToExcel = (options) => run("exportToExcel", options);
export const exportToPDF = (options) => run("exportToPDF", options);
