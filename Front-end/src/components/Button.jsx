import React from "react";

export default function Button({
  children,
  onClick,
  type = "button",
  loading = false,
  disabled = false,
  className = "",
  full = false,
}) {
  const base =
    "px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] flex items-center justify-center gap-2 cursor-pointer";

  const style = "bg-[#14171F] text-[#F4B840] hover:bg-black shadow-xs";

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={loading || disabled}
      className={`${base} ${style} ${
        full ? "w-full" : ""
      } ${loading ? "opacity-70 cursor-not-allowed" : ""} ${className}`}
    >
      {loading && (
        <span className="animate-spin border-2 border-black border-t-transparent rounded-full w-4 h-4"></span>
      )}
      {children}
    </button>
  );
}
