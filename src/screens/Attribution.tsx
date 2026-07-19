/**
 * Centerpiece: the same conversion set scored under four attribution models,
 * side by side. Conservation is visible (every model column sums to the same
 * total); the delta view makes the credit shift vs last click obvious.
 */

import { useMemo, useState } from "react";
import { AttributionBars, type Measure } from "../components/charts/AttributionBars";
import { DeltaBars } from "../components/charts/DeltaBars";
import { Card, ChannelChip, SegmentedControl, StatTile } from "../components/ui";
import { attributeAll, MODEL_LABELS, MODELS, type Model } from "../lib/attribution";
import { conversionsInRange, type DateRange } from "../lib/data";
import { fmtCompact, fmtInt, fmtMoneyCompact, fmtPct, fmtSignedPct } from "../lib/format";
import { CHANNELS } from "../lib/types";

const DAY_MS = 24 * 60 * 60 * 1000;

export function Attribution({ range }: { range: DateRange }) {
  const [measure, setMeasure] = useState<Measure>("conversions");
  const [deltaModel, setDeltaModel] = useState<Model>("linear");

  const conversions = useMemo(() => conversionsInRange(range), [range]);
  const results = useMemo(() => attributeAll(conversions), [conversions]);

  const journeyStats = useMemo(() => {
    const total = conversions.length;
    const multi = conversions.filter((c) => c.journey.length > 1);
    const touches = conversions.reduce((s, c) => s + c.journey.length, 0);
    const avgDays =
      multi.length > 0
        ? multi.reduce((s, c) => s + (c.ts - c.journey[0].ts) / DAY_MS, 0) / multi.length
        : 0;
    return {
      total,
      multiShare: total > 0 ? multi.length / total : 0,
      avgTouches: total > 0 ? touches / total : 0,
      avgDays,
    };
  }, [conversions]);

  /** The headline the chart should make obvious, computed from the data. */
  const story = useMemo(() => {
    const last = results.last_click.byChannel;
    const first = results.first_click.byChannel;
    let best: { channel: string; last: number; first: number; lift: number } | null = null;
    for (const ch of CHANNELS) {
      const l = last[ch]?.conversions ?? 0;
      const f = first[ch]?.conversions ?? 0;
      if (l > 0 && f / l > (best?.lift ?? 1.05)) {
        best = { channel: ch, last: l, first: f, lift: f / l };
      }
    }
    return best;
  }, [results]);

  const deltas = useMemo(
    () =>
      CHANNELS.map((ch) => ({
        channel: ch,
        delta:
          (results[deltaModel].byChannel[ch]?.[measure] ?? 0) -
          (results.last_click.byChannel[ch]?.[measure] ?? 0),
      })),
    [results, deltaModel, measure],
  );

  return (
    <div className="space-y-4">
      <Card title="Why the models disagree">
        <div className="space-y-2 px-4 py-3 text-[13px] leading-relaxed text-ink-2">
          <p>
            Every conversion below carries its full multi-touch journey, so the same
            conversion set can be scored under four rules. <strong className="text-ink">Last
            click</strong> gives all credit to the touch that closed.{" "}
            <strong className="text-ink">First click</strong> gives it all to the touch that
            opened. <strong className="text-ink">Linear</strong> splits credit equally across
            every touch, and <strong className="text-ink">time decay</strong> splits it with a
            7-day half-life, so recent touches earn more. All four conserve the total;
            only the split changes.
          </p>
          {story && (
            <p className="rounded-md border border-[var(--border)] bg-raised px-3 py-2 text-ink-2">
              In this range, <strong className="text-ink">{story.channel}</strong> closes only{" "}
              <span className="tnum">{fmtInt(story.last)}</span> conversions (last click) but
              opened journeys worth <span className="tnum">{fmtInt(story.first)}</span> under
              first click, a swing of{" "}
              <strong className="text-ink">{fmtSignedPct(story.lift - 1)}</strong>. A media
              buyer looking only at last click would cut the channel that fills the top of
              the funnel.
            </p>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Conversions in range" value={fmtCompact(journeyStats.total)} />
        <StatTile label="Multi-touch journeys" value={fmtPct(journeyStats.multiShare, 1)} />
        <StatTile label="Avg. touches per conversion" value={journeyStats.avgTouches.toFixed(2)} />
        <StatTile
          label="Avg. journey length (multi-touch)"
          value={`${journeyStats.avgDays.toFixed(1)} days`}
        />
      </div>

      <Card
        title="Credited by channel, model by model"
        subtitle="Same conversions, four scoring rules: the split changes, the total does not"
        actions={
          <SegmentedControl
            ariaLabel="Measure"
            options={[
              { value: "conversions", label: "Conversions" },
              { value: "revenue", label: "Revenue" },
            ]}
            value={measure}
            onChange={setMeasure}
          />
        }
      >
        <AttributionBars results={results} measure={measure} />
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card
          title="Credit shift vs last click"
          subtitle="What each channel gains or loses when the model changes"
          actions={
            <SegmentedControl
              ariaLabel="Comparison model"
              options={MODELS.filter((m) => m !== "last_click").map((m) => ({
                value: m,
                label: MODEL_LABELS[m],
              }))}
              value={deltaModel}
              onChange={setDeltaModel}
            />
          }
        >
          <DeltaBars
            points={deltas}
            measure={measure}
            comparedModelLabel={MODEL_LABELS[deltaModel].toLowerCase()}
          />
        </Card>

        <Card
          title="Attribution table"
          subtitle={`Credited ${measure} per channel under each model`}
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border)]">
                  <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-3">
                    Channel
                  </th>
                  {MODELS.map((m) => (
                    <th
                      key={m}
                      className="px-3 py-2 text-right text-[11px] font-semibold uppercase tracking-wider text-ink-3"
                    >
                      {MODEL_LABELS[m]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CHANNELS.map((ch) => (
                  <tr key={ch} className="border-b border-[var(--border)]/60">
                    <td className="px-3 py-2">
                      <ChannelChip channel={ch} />
                    </td>
                    {MODELS.map((m) => {
                      const credit = results[m].byChannel[ch]?.[measure] ?? 0;
                      const total = results[m].total[measure] || 1;
                      return (
                        <td key={m} className="tnum px-3 py-2 text-right">
                          <span className="text-ink">
                            {measure === "revenue"
                              ? fmtMoneyCompact(credit)
                              : fmtInt(credit)}
                          </span>
                          <span className="ml-1.5 text-xs text-ink-3">
                            {fmtPct(credit / total, 1)}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-[var(--border)] bg-raised/60">
                  <td className="px-3 py-2 text-xs font-semibold text-ink">
                    Total (conserved)
                  </td>
                  {MODELS.map((m) => (
                    <td key={m} className="tnum px-3 py-2 text-right text-xs font-semibold text-ink">
                      {measure === "revenue"
                        ? fmtMoneyCompact(results[m].total.revenue)
                        : fmtInt(results[m].total.conversions)}
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
