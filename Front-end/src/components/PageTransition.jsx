import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Wrapper transisi antar-halaman yang halus dan sedikit diperlambat (780ms).
 * Setiap perpindahan route memicu animasi masuk + smooth scroll ke atas.
 */
export default function PageTransition({ children, scrollTop = true }) {
  const location = useLocation();

  useEffect(() => {
    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [location.pathname, scrollTop]);

  return (
    <div key={location.pathname} className="animate-maccalos-route-enter w-full">
      {children}
    </div>
  );
}
