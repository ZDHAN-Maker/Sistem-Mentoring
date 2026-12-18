import React, { useEffect, useRef, useState } from "react";

export default function Reveal({
  children,
  className = "",
  delay = 0,
  duration = 420,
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
      { threshold: 0.06, rootMargin: "0px 0px -20px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const effectiveDuration = Math.min(480, duration);
  const effectiveDelay = Math.min(140, delay);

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
        transitionDuration: `${effectiveDuration}ms`,
        transitionDelay: `${effectiveDelay}ms`,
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
