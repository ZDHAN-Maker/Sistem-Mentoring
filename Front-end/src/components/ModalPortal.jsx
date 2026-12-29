import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

let activeModalCount = 0;
let previousHtmlOverflow = "";
let previousBodyOverflow = "";

/**
 * Portal modal full-viewport agar backdrop blur menutupi seluruh halaman
 * (termasuk Sidebar & Navbar) sekaligus mengunci scroll halaman di belakangnya.
 *
 * `feedback` ({ type, message }) milik halaman tertutup latar blur, jadi pesan gagal yang muncul
 * selama modal terbuka ditampilkan juga di sini.
 */
export default function ModalPortal({
  children,
  onClose,
  closeOnBackdrop = true,
  className = "",
  feedback = null,
}) {
  const [feedbackAtOpen] = useState(feedback);
  const errorMessage = feedback?.type === "error" && feedback !== feedbackAtOpen ? feedback.message : "";

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;

    if (activeModalCount === 0) {
      previousHtmlOverflow = html.style.overflow;
      previousBodyOverflow = body.style.overflow;
      html.style.overflow = "hidden";
      body.style.overflow = "hidden";
    }
    activeModalCount += 1;

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && typeof onClose === "function") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      activeModalCount = Math.max(0, activeModalCount - 1);
      if (activeModalCount === 0) {
        html.style.overflow = previousHtmlOverflow;
        body.style.overflow = previousBodyOverflow;
      }
    };
  }, [onClose]);

  const handleBackdropMouseDown = (e) => {
    if (closeOnBackdrop && e.target === e.currentTarget && typeof onClose === "function") {
      onClose();
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      onMouseDown={handleBackdropMouseDown}
      className={`maccalos-modal-backdrop animate-maccalos-backdrop-in fixed inset-0 z-[120] flex items-center justify-center bg-[#0B0D12]/60 backdrop-blur-md p-4 overflow-hidden overscroll-none ${className}`}
    >
      {errorMessage && (
        <div
          role="alert"
          className="animate-maccalos-modal-enter absolute top-4 inset-x-4 z-10 mx-auto max-w-lg rounded-xl bg-red-600 px-4 py-3 text-center text-sm font-semibold text-white shadow-xl"
        >
          {errorMessage}
        </div>
      )}
      {children}
    </div>,
    document.body
  );
}
