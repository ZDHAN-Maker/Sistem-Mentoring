import React, { useEffect, useRef, useState } from "react";

export default function Reveal({
  children,
  className = "",
  delay = 0,
  duration = 400,
  variant = "up", // "up" | "scale"
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.05, rootMargin: "0px 0px -20px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const cappedDelay = Math.min(140, Math.round(delay * 0.4));
  const cappedDuration = Math.min(460, duration);

  const hiddenClass =
    variant === "scale"
      ? "opacity-0 translate-y-3 scale-[0.985]"
      : "opacity-0 translate-y-4";

  const shownClass =
    variant === "scale"
      ? "opacity-100 translate-y-0 scale-100"
      : "opacity-100 translate-y-0";

  return (
    <div
      ref={ref}
      style={{
        transitionDuration: `${cappedDuration}ms`,
        transitionDelay: `${cappedDelay}ms`,
        transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className={`transition-[opacity,transform] ${
        visible ? shownClass : hiddenClass
      } ${className}`}
    >
      {children}
    </div>
  );
}
