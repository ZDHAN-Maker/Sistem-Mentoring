import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

/**
 * Wrapper transisi antar-halaman yang halus (780ms).
 * Kelas animasi dilepas setelah selesai agar tidak mengunci elemen position:fixed.
 */
export default function PageTransition({ children, scrollTop = true }) {
  const location = useLocation();
  const [animating, setAnimating] = useState(true);

  useEffect(() => {
    setAnimating(true);
    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [location.pathname, scrollTop]);

  return (
    <div
      key={location.pathname}
      onAnimationEnd={() => setAnimating(false)}
      className={`w-full ${animating ? "animate-maccalos-route-enter" : ""}`}
    >
      {children}
    </div>
  );
}
