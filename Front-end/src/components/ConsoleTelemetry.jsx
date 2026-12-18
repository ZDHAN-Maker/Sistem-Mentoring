import React from "react";

/**
 * Full-width bordered horizontal KPI telemetry strip (Agenvolt Command style).
 */
export function CommandKpiStrip({ items = [] }) {
  if (!items.length) return null;
  return (
    <div className="rounded-2xl bg-white border border-stone-200 overflow-hidden shadow-2xs">
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-stone-200">
        {items.map((item, idx) => (
          <div key={idx} className="px-5 py-4 flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-400">
                {item.label}
              </span>
              {item.badge && (
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-stone-100 text-stone-600">
                  {item.badge}
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2">
              <span
                className="font-mono text-2xl sm:text-[26px] font-extrabold tracking-tight tabular-nums leading-none"
                style={item.highlight ? { color: "var(--maccalos-accent)" } : undefined}
              >
                {item.value}
              </span>
              {item.suffix && (
                <span className="font-mono text-xs font-semibold text-stone-400">
                  {item.suffix}
                </span>
              )}
            </div>
            {item.sub && (
              <p className="text-[11px] text-stone-500 font-medium truncate">{item.sub}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Circular Arc Hardware Gauge (inspired by Agenvolt CHARGE gauge).
 */
export function CircularArcGauge({
  overline = "KAPASITAS",
  title = "UTILISASI AKTIF",
  percentage = 0,
  centerSub = "",
  footerLeft = "",
  footerRight = "",
}) {
  const clamped = Math.max(0, Math.min(100, Number(percentage) || 0));
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const arcSpan = circumference * 0.75; // 270 deg sweep
  const filled = (clamped / 100) * arcSpan;

  return (
    <div className="rounded-2xl bg-white border border-stone-200 p-5 flex flex-col justify-between gap-4 shadow-2xs">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400 block">
            {overline}
          </span>
          <h3 className="font-display font-extrabold text-sm text-stone-900 uppercase tracking-tight mt-0.5">
            {title}
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 font-mono text-[10px] font-bold text-emerald-500">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          NOMINAL
        </span>
      </div>

      <div className="relative w-44 h-36 mx-auto flex items-center justify-center">
        <svg viewBox="0 0 150 135" className="w-full h-full overflow-visible">
          {/* Background track */}
          <circle
            cx="75"
            cy="78"
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-stone-200 dark:text-[#1F2228]"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${arcSpan} ${circumference}`}
            transform="rotate(135 75 78)"
          />
          {/* Threshold dashed inner ticks */}
          <circle
            cx="75"
            cy="78"
            r={radius - 13}
            fill="none"
            stroke="currentColor"
            className="text-stone-300 dark:text-[#2A2D36]"
            strokeWidth="1.5"
            strokeDasharray="2 7"
            transform="rotate(135 75 78)"
          />
          {/* Soft ambient underlay arc (lightweight, no SVG filter pass) */}
          <circle
            cx="75"
            cy="78"
            r={radius}
            fill="none"
            stroke="var(--maccalos-accent)"
            strokeOpacity="0.22"
            strokeWidth="17"
            strokeLinecap="round"
            strokeDasharray={`${filled} ${circumference}`}
            transform="rotate(135 75 78)"
          />
          {/* Active crisp arc */}
          <circle
            cx="75"
            cy="78"
            r={radius}
            fill="none"
            stroke="var(--maccalos-accent)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${filled} ${circumference}`}
            transform="rotate(135 75 78)"
            className="transition-[stroke-dasharray] duration-500 ease-out"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center pt-4">
          <span
            className="font-mono text-3xl font-black tracking-tight tabular-nums leading-none"
            style={{ color: "var(--maccalos-accent)" }}
          >
            {clamped}%
          </span>
          {centerSub && (
            <span className="font-mono text-[10px] text-stone-400 uppercase tracking-wider mt-1">
              {centerSub}
            </span>
          )}
        </div>
      </div>

      {(footerLeft || footerRight) && (
        <div className="pt-3 border-t border-stone-200 flex items-center justify-between font-mono text-[11px] text-stone-500">
          <span>{footerLeft}</span>
          <span className="font-bold text-stone-800">{footerRight}</span>
        </div>
      )}
    </div>
  );
}

/**
 * Glowing Spline Area Chart (inspired by Agenvolt TOKEN STREAM chart).
 */
export function GlowingSplineChart({
  overline = "TELEMETRY STREAM",
  title = "AKTIVITAS BIMBINGAN",
  metricLabel = "TOTAL",
  metricValue = "0",
  series = [
    { label: "S1", value: 15 },
    { label: "S2", value: 28 },
    { label: "S3", value: 22 },
    { label: "S4", value: 45 },
    { label: "S5", value: 38 },
    { label: "S6", value: 64 },
  ],
}) {
  const safeSeries = series.length >= 2 ? series : [
    { label: "01", value: 10 },
    { label: "02", value: 25 },
  ];
  const maxVal = Math.max(10, ...safeSeries.map((d) => Number(d.value) || 0));
  const width = 420;
  const height = 135;
  const padX = 12;
  const padTop = 16;
  const padBottom = 10;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;

  const points = safeSeries.map((d, i) => {
    const x = padX + (i / (safeSeries.length - 1)) * usableW;
    const ratio = (Number(d.value) || 0) / maxVal;
    const y = padTop + usableH * (1 - ratio);
    return { x, y, ...d };
  });

  // Smooth cubic bezier path
  let linePath = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    linePath += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;

  return (
    <div className="rounded-2xl bg-white border border-stone-200 p-5 flex flex-col justify-between gap-3 shadow-2xs">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400 block">
            {overline}
          </span>
          <h3 className="font-display font-extrabold text-sm text-stone-900 uppercase tracking-tight mt-0.5">
            {title}
          </h3>
        </div>

        <div className="px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-200 text-right">
          <span className="font-mono text-[9px] text-stone-400 uppercase tracking-wider block leading-none">
            {metricLabel}
          </span>
          <span
            className="font-mono text-sm font-black tabular-nums leading-tight"
            style={{ color: "var(--maccalos-accent)" }}
          >
            {metricValue}
          </span>
        </div>
      </div>

      <div className="relative w-full h-36">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible" preserveAspectRatio="none">
          <defs>
            <linearGradient id="maccalos-spline-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--maccalos-accent)" stopOpacity="0.34" />
              <stop offset="100%" stopColor="var(--maccalos-accent)" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal console grid lines */}
          {[0.25, 0.5, 0.75].map((pct) => (
            <line
              key={pct}
              x1={padX}
              x2={width - padX}
              y1={padTop + usableH * pct}
              y2={padTop + usableH * pct}
              stroke="currentColor"
              className="text-stone-200 dark:text-[#1F2228]"
              strokeDasharray="3 4"
              strokeWidth="1"
            />
          ))}

          <path d={areaPath} fill="url(#maccalos-spline-fill)" />
          <path
            d={linePath}
            fill="none"
            stroke="var(--maccalos-accent)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {points.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r="3.2"
              fill="#0B0C0E"
              stroke="var(--maccalos-accent)"
              strokeWidth="2"
            />
          ))}
        </svg>
      </div>

      <div className="flex items-center justify-between px-1 font-mono text-[10px] text-stone-400">
        {safeSeries.map((item, idx) => (
          <span key={idx}>{item.label}</span>
        ))}
      </div>
    </div>
  );
}
