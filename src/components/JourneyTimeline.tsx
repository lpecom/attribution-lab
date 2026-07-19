/**
 * Inline journey inspection: the ordered touchpoints behind one conversion.
 * Channel identity = colored dot + channel name; the converting touch is
 * highlighted; each step shows its source, touch type, and time offset.
 */

import { CHANNEL_COLORS } from "../lib/colors";
import { campaignById, sourceById } from "../lib/data";
import { fmtMoney, fmtOffset } from "../lib/format";
import type { Conversion } from "../lib/types";

export function JourneyTimeline({ conversion }: { conversion: Conversion }) {
  const touches = conversion.journey;
  return (
    <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
      {touches.map((t, i) => {
        const isLast = i === touches.length - 1;
        const campaign = campaignById.get(t.campaignId);
        const source = sourceById.get(t.sourceId);
        return (
          <div key={`${t.ts}-${i}`} className="flex items-center gap-2">
            <div
              className={`min-w-36 rounded-md border px-2.5 py-2 ${
                isLast
                  ? "border-[var(--border)] bg-raised"
                  : "border-[var(--border)]/60 bg-surface"
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <span
                  aria-hidden
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ background: CHANNEL_COLORS[t.channel] }}
                />
                {t.channel}
                <span className="ml-auto font-normal text-ink-3">
                  {isLast ? "converting touch" : t.type}
                </span>
              </div>
              <div className="mt-1 truncate text-xs text-ink-2" title={campaign?.name}>
                {campaign?.name ?? t.campaignId}
              </div>
              <div className="mt-0.5 flex items-center justify-between gap-3 text-[11px] text-ink-3">
                <span>{source?.name ?? t.sourceId}</span>
                <span className="tnum">{fmtOffset(t.ts, conversion.ts)}</span>
              </div>
            </div>
            <span aria-hidden className="text-ink-3">
              →
            </span>
          </div>
        );
      })}
      <div className="flex min-w-28 flex-col justify-center rounded-md border border-[color:var(--good)]/40 bg-[color:var(--good)]/10 px-2.5 py-2">
        <div className="text-xs font-semibold text-good">Conversion</div>
        <div className="tnum mt-0.5 text-xs text-ink">{fmtMoney(conversion.revenue)}</div>
      </div>
    </div>
  );
}
