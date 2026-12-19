import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

/**
 * Wrapper transisi antar-halaman dan antar-menu berdurasi halus (1300ms)
 * lengkap dengan cascading section reveal otomatis untuk seluruh role
 * (Admin, Mentor, dan Mentee).
 */
export default function PageTransition({ children, scrollTop = true }) {
  const location = useLocation();
  const [animating, setAnimating] = useState(true);

  useEffect(() => {
    setAnimating(true);
    if (scrollTop) {
      const consoleScroller = document.querySelector('[data-maccalos-scroll="true"]');
      if (consoleScroller) {
        consoleScroller.scrollTo({ top: 0, behavior: "smooth" });
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [location.pathname, scrollTop]);

  return (
    <div
      key={location.pathname}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) {
          setAnimating(false);
        }
      }}
      className={`w-full maccalos-route-stage ${animating ? "animate-maccalos-route-enter" : ""}`}
    >
      {children}
    </div>
  );
}
