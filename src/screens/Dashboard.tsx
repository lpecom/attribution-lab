/** Overview: KPI tiles, revenue vs cost trend, channel spend, top campaigns. */

import { useMemo } from "react";
import { CHANNEL_COLORS } from "../lib/colors";
import { dataset, previousRange, type DateRange } from "../lib/data";
import { fmtCompact, fmtMoney, fmtMoneyCompact, fmtPct } from "../lib/format";
import {
  campaignRows,
  channelRows,
  deriveRates,
  grandTotals,
} from "../lib/metrics";
import { TrendChart, type TrendPoint } from "../components/charts/TrendChart";
import { Card, ChannelChip, StatTile } from "../components/ui";
import { RoiValue } from "../components/metricColumns";

function trendPoints(range: DateRange): TrendPoint[] {
  const byDate = new Map<string, TrendPoint>();
  for (const c of dataset.campaigns) {
    for (const d of c.daily) {
      if (d.date < range.from || d.date > range.to) continue;
      const p = byDate.get(d.date) ?? { date: d.date, revenue: 0, cost: 0 };
      p.revenue += d.revenue;
      p.cost += d.cost;
      byDate.set(d.date, p);
    }
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

const ratio = (now: number, prev: number): number | null =>
  prev > 0 ? now / prev - 1 : null;

export function Dashboard({
  range,
  onOpenCampaign,
}: {
  range: DateRange;
  onOpenCampaign: (id: string) => void;
}) {
  const totals = useMemo(() => deriveRates(grandTotals(dataset, range.from, range.to)), [range]);
  const prev = useMemo(() => {
    const pr = previousRange(range);
    return pr ? grandTotals(dataset, pr.from, pr.to) : null;
  }, [range]);
  const points = useMemo(() => trendPoints(range), [range]);
  const channels = useMemo(
    () =>
      channelRows(dataset, range.from, range.to).sort((a, b) => b.cost - a.cost),
    [range],
  );
  const topCampaigns = useMemo(
    () =>
      campaignRows(dataset, range.from, range.to)
        .sort((a, b) => b.profit - a.profit)
        .slice(0, 5),
    [range],
  );

  const maxSpend = Math.max(...channels.map((c) => c.cost), 1);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatTile
          label="Visits"
          value={fmtCompact(totals.visits)}
          delta={prev ? ratio(totals.visits, prev.visits) : null}
        />
        <StatTile
          label="Conversions"
          value={fmtCompact(totals.conversions)}
          delta={prev ? ratio(totals.conversions, prev.conversions) : null}
        />
        <StatTile
          label="Revenue"
          value={fmtMoneyCompact(totals.revenue)}
          delta={prev ? ratio(totals.revenue, prev.revenue) : null}
        />
        <StatTile
          label="Cost"
          value={fmtMoneyCompact(totals.cost)}
          delta={prev ? ratio(totals.cost, prev.cost) : null}
          deltaGoodWhenUp={false}
        />
        <StatTile
          label="Profit"
          value={fmtMoneyCompact(totals.profit)}
          delta={prev ? ratio(totals.profit, prev.revenue - prev.cost) : null}
        />
        <StatTile label="ROI" value={fmtPct(totals.roi, 1)} />
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <Card
          title="Revenue vs cost"
          subtitle="Daily totals across all campaigns"
          className="xl:col-span-3"
        >
          <TrendChart points={points} />
        </Card>

        <Card
          title="Spend by channel"
          subtitle="Share of cost in the selected range"
          className="xl:col-span-2"
        >
          <div className="space-y-3 px-4 py-4">
            {channels.map((ch) => (
              <div key={ch.id}>
                <div className="flex items-baseline justify-between text-xs">
                  <ChannelChip channel={ch.channel} />
                  <span className="tnum font-semibold text-ink">{fmtMoney(ch.cost)}</span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-raised">
                  <div
                    className="h-2 rounded-full"
                    style={{
                      width: `${Math.max((ch.cost / maxSpend) * 100, 2)}%`,
                      background: CHANNEL_COLORS[ch.channel],
                    }}
                  />
                </div>
                <div className="mt-1 flex justify-between text-[11px] text-ink-3">
                  <span className="tnum">
                    {fmtCompact(ch.conversions)} conv. last-click
                  </span>
                  <span className="tnum">ROI {fmtPct(ch.roi, 1)}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Top campaigns by profit" subtitle="Click a campaign to drill down">
        <div className="divide-y divide-[color:var(--border)]/60">
          {topCampaigns.map((c) => (
            <button
              key={c.id}
              onClick={() => onOpenCampaign(c.id)}
              className="flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2.5 text-left hover:bg-[var(--hover-wash)]"
            >
              <span className="flex min-w-52 items-center gap-3">
                <ChannelChip channel={c.channel} muted />
                <span className="text-[13px] text-ink">{c.name}</span>
              </span>
              <span className="tnum flex items-center gap-6 text-[13px]">
                <span className="text-ink-3">
                  {fmtCompact(c.conversions)} conv.
                </span>
                <span className="text-ink-2">{fmtMoney(c.revenue)} rev.</span>
                <span className="min-w-24 text-right font-semibold text-ink">
                  {fmtMoney(c.profit)}
                </span>
                <RoiValue roi={c.roi} />
              </span>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
