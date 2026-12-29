import { useEffect, useRef } from "react";

/**
 * Jalankan callback berkala hanya saat tab terlihat, dan langsung segarkan ketika
 * pengguna kembali ke tab. Tab yang ditinggalkan tidak lagi membebani server.
 */
export default function usePolling(callback, intervalMs, enabled = true) {
  const saved = useRef(callback);

  useEffect(() => {
    saved.current = callback;
  });

  useEffect(() => {
    if (!enabled) return undefined;

    const tick = () => {
      if (!document.hidden) saved.current();
    };
    const timer = setInterval(tick, intervalMs);
    document.addEventListener("visibilitychange", tick);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [intervalMs, enabled]);
}
