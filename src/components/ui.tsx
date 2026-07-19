/** Small shared UI primitives: cards, chips, segmented controls, stat tiles. */

import type { ReactNode } from "react";
import { CHANNEL_COLORS } from "../lib/colors";
import { fmtSignedPct } from "../lib/format";
import type { Channel } from "../lib/types";

export function Card({
  title,
  subtitle,
  actions,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-lg border border-[var(--border)] bg-surface ${className}`}
    >
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
          <div>
            {title && (
              <h2 className="text-[13px] font-semibold tracking-wide text-ink">{title}</h2>
            )}
            {subtitle && <p className="mt-0.5 text-xs text-ink-3">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

export function ChannelChip({ channel, muted = false }: { channel: Channel; muted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span
        aria-hidden
        className="inline-block h-2.5 w-2.5 rounded-[3px]"
        style={{ background: CHANNEL_COLORS[channel] }}
      />
      <span className={muted ? "text-ink-3" : "text-ink-2"}>{channel}</span>
    </span>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex rounded-md border border-[var(--border)] bg-raised p-0.5"
    >
      {options.map((opt) => (
        <button
          key={opt.value}
          role="tab"
          aria-selected={opt.value === value}
          onClick={() => onChange(opt.value)}
          className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
            opt.value === value
              ? "bg-[var(--baseline)] text-ink"
              : "text-ink-3 hover:text-ink-2"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function StatTile({
  label,
  value,
  delta,
  deltaGoodWhenUp = true,
}: {
  label: string;
  value: string;
  /** Ratio change vs the previous period, e.g. 0.12 = +12%. */
  delta?: number | null;
  deltaGoodWhenUp?: boolean;
}) {
  const showDelta = delta !== undefined && delta !== null && Number.isFinite(delta);
  const up = showDelta && (delta as number) >= 0;
  const good = showDelta && (up ? deltaGoodWhenUp : !deltaGoodWhenUp);
  return (
    <div className="rounded-lg border border-[var(--border)] bg-surface px-4 py-3">
      <div className="text-xs text-ink-3">{label}</div>
      <div className="mt-1 text-[22px] font-semibold leading-tight text-ink">{value}</div>
      {showDelta && (
        <div
          className={`mt-1 text-xs font-medium ${good ? "text-good" : "text-bad"}`}
          title="vs previous period of equal length"
        >
          {up ? "↑" : "↓"} {fmtSignedPct(delta as number)}
          <span className="ml-1 font-normal text-ink-3">vs prev.</span>
        </div>
      )}
    </div>
  );
}

export function SyntheticBadge() {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md border border-[color:var(--warn)]/50 bg-[color:var(--warn)]/10 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-warn"
      title="Every number in this app comes from a seeded generator. No real campaigns, spend, or users."
    >
      <svg aria-hidden width="12" height="12" viewBox="0 0 16 16" fill="none">
        <path
          d="M8 1.5 15 14H1L8 1.5Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M8 6v3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="8" cy="11.75" r="0.9" fill="currentColor" />
      </svg>
      SYNTHETIC DATA
    </span>
  );
}
