/**
 * Shared chart chrome: the dark tooltip card and the legend row.
 * Tooltip rows key series with a short line of the series color; values lead.
 * Names are rendered as text content only (never injected as HTML).
 */

import type { ReactNode } from "react";

export interface TooltipRow {
  color: string;
  label: string;
  value: string;
}

export function TooltipCard({ title, rows }: { title: string; rows: TooltipRow[] }) {
  return (
    <div className="rounded-md border border-[var(--border)] bg-raised px-3 py-2 shadow-lg shadow-black/40">
      <div className="mb-1 text-[11px] font-medium text-ink-3">{title}</div>
      <div className="space-y-1">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center gap-2 text-xs">
            <span
              aria-hidden
              className="inline-block h-[3px] w-3 rounded-full"
              style={{ background: r.color }}
            />
            <span className="tnum min-w-14 font-semibold text-ink">{r.value}</span>
            <span className="text-ink-2">{r.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LegendRow({
  items,
  shape = "rect",
}: {
  items: { color: string; label: string }[];
  shape?: "rect" | "line";
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 pt-3 text-xs text-ink-2">
      {items.map((it) => (
        <span key={it.label} className="inline-flex items-center gap-1.5">
          {shape === "rect" ? (
            <span
              aria-hidden
              className="inline-block h-2.5 w-2.5 rounded-[3px]"
              style={{ background: it.color }}
            />
          ) : (
            <span
              aria-hidden
              className="inline-block h-[3px] w-4 rounded-full"
              style={{ background: it.color }}
            />
          )}
          {it.label}
        </span>
      ))}
    </div>
  );
}

export function ChartFrame({ children }: { children: ReactNode }) {
  return <div className="px-2 pb-3 pt-2">{children}</div>;
}
