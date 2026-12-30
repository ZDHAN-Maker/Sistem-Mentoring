import api from "../axiosInstance";

/**
 * Memuat semua halaman dari daftar berhalaman. Server membatasi 200 baris per permintaan,
 * jadi rekap dan ekspor harus mengambil halaman berikutnya agar tidak ada baris yang hilang.
 */
export async function fetchAllPages(url) {
  // Baris baru yang masuk di tengah pemuatan bisa menggeser baris lama ke halaman berikutnya
  const rows = new Map();
  let lastPage = 1;
  for (let page = 1; page <= lastPage; page += 1) {
    const res = await api.get(url, { params: { per_page: 200, page } });
    (res.data?.data || []).forEach((row) => rows.set(row.id, row));
    lastPage = res.data?.meta?.last_page || 1;
  }
  return [...rows.values()];
}
