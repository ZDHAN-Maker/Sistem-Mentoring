import React from "react";

const RELOAD_FLAG = "maccalos_chunk_reload_at";

const isChunkError = (error) =>
  /dynamically imported module|Importing a module script failed|ChunkLoadError|Unable to preload CSS/i.test(
    String(error?.message || error)
  );

/**
 * Mencegah layar putih kosong saat ada komponen yang gagal. Setelah deploy baru, tab lama bisa
 * meminta berkas JS yang sudah diganti; kasus itu dipulihkan dengan satu kali muat ulang.
 */
export default class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("Kesalahan tampilan:", error, info?.componentStack);

    if (isChunkError(error)) {
      const last = Number(sessionStorage.getItem(RELOAD_FLAG) || 0);
      if (Date.now() - last > 30000) {
        sessionStorage.setItem(RELOAD_FLAG, String(Date.now()));
        window.location.reload();
      }
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        role="alert"
        className="min-h-screen flex items-center justify-center p-6 bg-[#F5F4F0] dark:bg-[#0B0C0E]"
      >
        <div className="max-w-sm text-center space-y-4 animate-maccalos-fade-up">
          <h1 className="text-lg font-extrabold text-stone-900 dark:text-white">
            Halaman gagal dimuat
          </h1>
          <p className="text-sm text-stone-600 dark:text-zinc-400 leading-relaxed">
            Muat ulang halaman untuk melanjutkan. Bila masih terjadi, periksa koneksi internet Anda.
          </p>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-full maccalos-accent-pill text-sm font-bold"
            >
              Muat ulang
            </button>
            <button
              type="button"
              onClick={() => window.location.assign("/")}
              className="px-5 py-2.5 rounded-full border border-stone-300 dark:border-[#23262D] text-sm font-bold text-stone-700 dark:text-zinc-200"
            >
              Ke beranda
            </button>
          </div>
        </div>
      </div>
    );
  }
}
