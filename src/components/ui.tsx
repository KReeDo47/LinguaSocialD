import { useEffect, useRef, useState } from "react";
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import type { User } from "../lib/types";
import { initials } from "../lib/logic";

/* ============================ ICONS ============================ */
const PATHS: Record<string, string> = {
  book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5z",
  users: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  chat: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
  trophy: "M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2z",
  pen: "M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  star: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z",
  check: "M20 6L9 17l-5-5",
  lock: "M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1zM7 11V7a5 5 0 0 1 10 0v4",
  x: "M18 6L6 18M6 6l12 12",
  plus: "M12 5v14M5 12h14",
  arrowRight: "M5 12h14M12 5l7 7-7 7",
  arrowLeft: "M19 12H5M12 19l-7-7 7-7",
  clock: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 6v6l4 2",
  alert: "M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  refresh: "M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15",
  history: "M3 3v5h5M3.05 13A9 9 0 1 0 6 5.3L3 8M12 7v5l4 2",
  send: "M22 2L11 13M22 2l-7 20-4-9-9-4z",
  crown: "M2 8l4.5 3.5L12 4l5.5 7.5L22 8l-2 12H4z",
  chart: "M3 3v18h18M7 16v4M12 11v9M17 7v13",
  target: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4",
  flag: "M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7",
  sparkle: "M12 3l1.9 5.7 5.7 1.9-5.7 1.9L12 18.2l-1.9-5.7L4.4 10.6l5.7-1.9zM19 15l.9 2.6L22.5 18.5l-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9z",
  globe: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10",
  doc: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8",
  eye: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  trash: "M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",
  sliders: "M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6",
  medal: "M12 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM8.21 13.89L7 23l5-3 5 3-1.21-9.12",
  home: "M3 9.5L12 3l9 6.5V21a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1z",
};

export function Icon({ name, size = 18, className = "", strokeWidth = 1.8 }: { name: keyof typeof PATHS | string; size?: number; className?: string; strokeWidth?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={PATHS[name] ?? PATHS.sparkle} />
    </svg>
  );
}

/* ============================ PRIMITIVES ============================ */

const BTN_VARIANTS: Record<string, string> = {
  primary: "bg-pine text-white hover:bg-pine-deep shadow-[0_6px_16px_-8px_rgba(8,81,63,0.7)]",
  amber: "bg-amber text-night hover:brightness-95 shadow-[0_6px_16px_-8px_rgba(237,161,47,0.8)]",
  soft: "bg-pine-soft text-pine-deep hover:bg-[#cde6da]",
  ghost: "bg-transparent text-ink-2 hover:bg-paper-2 border border-line",
  danger: "bg-coral text-white hover:brightness-95",
  night: "bg-night-3 text-paper hover:bg-[#264653]",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...rest
}: {
  variant?: keyof typeof BTN_VARIANTS;
  size?: "sm" | "md" | "lg";
  className?: string;
  children: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  const sizes = { sm: "px-3 py-1.5 text-[13px] gap-1.5", md: "px-4 py-2 text-sm gap-2", lg: "px-5 py-2.5 text-[15px] gap-2" };
  return (
    <button
      className={`inline-flex items-center justify-center rounded-lg font-semibold transition-all duration-200 active:scale-[0.97] disabled:opacity-45 disabled:pointer-events-none cursor-pointer ${BTN_VARIANTS[variant]} ${sizes[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

const CHIP_TONES: Record<string, string> = {
  green: "bg-pine-soft text-pine-deep",
  amber: "bg-amber-soft text-[#8a5a10]",
  coral: "bg-coral-soft text-[#9c3a1e]",
  sky: "bg-sky-soft text-[#275d7e]",
  ink: "bg-paper-2 text-ink-2",
  night: "bg-night-3 text-paper",
  berry: "bg-[#f3dfe9] text-[#7d3257]",
};

export function Chip({ tone = "ink", className = "", children }: { tone?: keyof typeof CHIP_TONES; className?: string; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${CHIP_TONES[tone]} ${className}`}>{children}</span>;
}

export const INPUT_CLS =
  "w-full rounded-lg border border-line bg-card px-3.5 py-2.5 text-[14px] text-ink placeholder:text-ink-3 outline-none transition-shadow focus:border-pine focus:shadow-[0_0_0_3px_rgba(12,122,95,0.14)]";

export function Avatar({ user, size = 40, className = "", mentor = false }: { user: Pick<User, "displayName" | "hue">; size?: number; className?: string; mentor?: boolean }) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full font-bold select-none ${mentor ? "ring-2 ring-amber ring-offset-2 ring-offset-paper" : ""} ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: `linear-gradient(135deg, hsl(${user.hue} 55% 86%), hsl(${user.hue} 48% 76%))`,
        color: `hsl(${user.hue} 45% 26%)`,
      }}
      title={user.displayName}
    >
      {initials(user.displayName)}
      {mentor && (
        <span className="absolute -right-1 -top-1 grid place-items-center rounded-full bg-amber text-night" style={{ width: size * 0.42, height: size * 0.42 }}>
          <Icon name="crown" size={size * 0.26} strokeWidth={2.4} />
        </span>
      )}
    </span>
  );
}

export function Ring({ value, size = 92, stroke = 9, color = "var(--color-pine)", track = "#dbe4d8", children }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, Math.max(0, value)))}
          style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.22,0.9,0.3,1)" }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center">{children}</span>
    </span>
  );
}

export function Sparkline({ values, width = 96, height = 30, stroke = "var(--color-pine)" }: { values: number[]; width?: number; height?: number; stroke?: string }) {
  if (values.length < 2) values = [...values, ...values];
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * (width - 4) + 2},${height - 3 - (v / max) * (height - 8)}`).join(" ");
  const last = values[values.length - 1];
  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline points={pts} fill="none" stroke={stroke} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={(values.length - 1) / (values.length - 1) * (width - 4) + 2} cy={height - 3 - (last / max) * (height - 8)} r={2.6} fill={stroke} />
    </svg>
  );
}

export function CountUp({ value, duration = 1000, className = "" }: { value: number; duration?: number; className?: string }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      setV(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <span className={className}>{v.toLocaleString("ru-RU")}</span>;
}

export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("is-in");
          io.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const style: CSSProperties = delay ? { transitionDelay: `${delay}ms` } : {};
  return (
    <div ref={ref} className={`reveal ${className}`} style={style}>
      {children}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-3 sm:p-6" role="dialog" aria-modal>
      <div className="absolute inset-0 bg-night/60 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`anim-pop relative w-full ${wide ? "max-w-3xl" : "max-w-lg"} max-h-[92vh] overflow-y-auto rounded-xl bg-card shadow-2xl`}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-card/95 px-5 py-3.5 backdrop-blur">
          <h3 className="font-display text-[15px] font-bold text-ink">{title}</h3>
          <button onClick={onClose} className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-ink-2 transition hover:bg-paper-2 hover:text-ink" aria-label="Закрыть">
            <Icon name="x" size={16} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Tabs({ tabs, active, onChange }: { tabs: { id: string; label: string; icon?: string; badge?: number }[]; active: string; onChange: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5 rounded-xl border border-line bg-card p-1.5">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-all ${
            active === t.id ? "bg-night text-paper shadow" : "text-ink-2 hover:bg-paper-2"
          }`}
        >
          {t.icon && <Icon name={t.icon} size={14} />}
          {t.label}
          {t.badge !== undefined && t.badge > 0 && <span className="rounded-full bg-coral px-1.5 text-[11px] font-bold text-white">{t.badge}</span>}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <div className="grid place-items-center rounded-xl border border-dashed border-line bg-paper-2/50 px-6 py-10 text-center">
      <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-card text-ink-3">
        <Icon name={icon} size={22} />
      </span>
      <p className="font-display text-sm font-bold text-ink">{title}</p>
      <p className="mt-1 max-w-sm text-[13px] text-ink-2">{text}</p>
    </div>
  );
}

export function SectionTitle({ kicker, title, right }: { kicker?: string; title: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        {kicker && <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-pine">{kicker}</p>}
        <h2 className="font-display text-xl font-bold text-ink sm:text-[22px]">{title}</h2>
      </div>
      {right}
    </div>
  );
}
