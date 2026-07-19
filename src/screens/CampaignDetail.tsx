/**
 * Drill-down for one campaign: KPI tiles, daily breakdown, and the campaign's
 * own conversion log with journey inspection.
 */

import { useMemo, useState } from "react";
import { DataTable, type Column } from "../components/DataTable";
import { JourneyTimeline } from "../components/JourneyTimeline";
import { RoiValue } from "../components/metricColumns";
import { Card, ChannelChip, StatTile } from "../components/ui";
import {
  campaignById,
  conversionsInRange,
  offerById,
  sourceById,
  type DateRange,
} from "../lib/data";
import {
  fmtCompact,
  fmtDate,
  fmtDateTime,
  fmtInt,
  fmtMoney,
  fmtMoneyCompact,
  fmtPct,
} from "../lib/format";
import { campaignTotals, deriveRates } from "../lib/metrics";
import type { Conversion, DailyStat } from "../lib/types";

export function CampaignDetail({
  campaignId,
  range,
  onBack,
}: {
  campaignId: string;
  range: DateRange;
  onBack: () => void;
}) {
  const campaign = campaignById.get(campaignId);
  const [expanded, setExpanded] = useState<string | null>(null);

  const totals = useMemo(
    () => (campaign ? deriveRates(campaignTotals(campaign, range.from, range.to)) : null),
    [campaign, range],
  );
  const daily = useMemo(
    () =>
      campaign
        ? campaign.daily.filter((d) => d.date >= range.from && d.date <= range.to)
        : [],
    [campaign, range],
  );
  const conversions = useMemo(
    () => conversionsInRange(range).filter((c) => c.campaignId === campaignId),
    [range, campaignId],
  );

  if (!campaign || !totals) return null;

  const source = sourceById.get(campaign.sourceId);
  const offer = offerById.get(campaign.offerId);

  const dailyColumns: Column<DailyStat>[] = [
    { key: "date", label: "Date", sortValue: (d) => d.date, render: (d) => fmtDate(d.date) },
    {
      key: "impressions",
      label: "Impr.",
      align: "right",
      sortValue: (d) => d.impressions,
      render: (d) => fmtInt(d.impressions),
    },
    {
      key: "visits",
      label: "Visits",
      align: "right",
      sortValue: (d) => d.visits,
      render: (d) => fmtInt(d.visits),
    },
    {
      key: "clicks",
      label: "Clicks",
      align: "right",
      sortValue: (d) => d.clicks,
      render: (d) => fmtInt(d.clicks),
    },
    {
      key: "conversions",
      label: "Conv.",
      align: "right",
      sortValue: (d) => d.conversions,
      render: (d) => fmtInt(d.conversions),
    },
    {
      key: "revenue",
      label: "Revenue",
      align: "right",
      sortValue: (d) => d.revenue,
      render: (d) => fmtMoney(d.revenue),
    },
    {
      key: "cost",
      label: "Cost",
      align: "right",
      sortValue: (d) => d.cost,
      render: (d) => fmtMoney(d.cost),
    },
    {
      key: "roi",
      label: "ROI",
      align: "right",
      sortValue: (d) => (d.cost > 0 ? (d.revenue - d.cost) / d.cost : 0),
      render: (d) => <RoiValue roi={d.cost > 0 ? (d.revenue - d.cost) / d.cost : 0} />,
    },
  ];

  const conversionColumns: Column<Conversion>[] = [
    {
      key: "id",
      label: "Conversion",
      sortValue: (c) => c.id,
      render: (c) => <span className="font-medium text-ink">{c.id}</span>,
    },
    {
      key: "ts",
      label: "Time (UTC)",
      sortValue: (c) => c.ts,
      render: (c) => fmtDateTime(c.ts),
    },
    {
      key: "offer",
      label: "Offer",
      render: (c) => offerById.get(c.offerId)?.name ?? c.offerId,
    },
    {
      key: "touches",
      label: "Touches",
      align: "right",
      sortValue: (c) => c.journey.length,
      render: (c) => fmtInt(c.journey.length),
    },
    {
      key: "revenue",
      label: "Revenue",
      align: "right",
      sortValue: (c) => c.revenue,
      render: (c) => fmtMoney(c.revenue),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={onBack}
          className="rounded-md border border-[var(--border)] px-2.5 py-1.5 text-xs text-ink-2 hover:bg-[var(--hover-wash)]"
        >
          ← All campaigns
        </button>
        <h1 className="text-lg font-semibold text-ink">{campaign.name}</h1>
        <span className="flex items-center gap-3 text-xs text-ink-3">
          <ChannelChip channel={campaign.channel} />
          <span>{source?.name}</span>
          <span aria-hidden>·</span>
          <span>{offer?.name}</span>
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatTile label="Visits" value={fmtCompact(totals.visits)} />
        <StatTile label="Conversions" value={fmtCompact(totals.conversions)} />
        <StatTile label="Revenue" value={fmtMoneyCompact(totals.revenue)} />
        <StatTile label="Cost" value={fmtMoneyCompact(totals.cost)} />
        <StatTile label="CVR" value={fmtPct(totals.cvr)} />
        <StatTile label="ROI" value={fmtPct(totals.roi, 1)} />
      </div>

      <Card title="Daily breakdown">
        <DataTable
          columns={dailyColumns}
          rows={daily}
          rowKey={(d) => d.date}
          initialSort={{ key: "date", dir: "asc" }}
        />
      </Card>

      <Card
        title={`Conversions (${fmtInt(conversions.length)})`}
        subtitle="Attributed last-click to this campaign. Click a row to inspect the journey."
      >
        <DataTable
          columns={conversionColumns}
          rows={conversions.slice(0, 100)}
          rowKey={(c) => c.id}
          initialSort={{ key: "ts", dir: "desc" }}
          onRowClick={(c) => setExpanded((prev) => (prev === c.id ? null : c.id))}
          expandedKey={expanded}
          renderExpanded={(c) => <JourneyTimeline conversion={c} />}
        />
        {conversions.length > 100 && (
          <p className="border-t border-[var(--border)] px-4 py-2 text-xs text-ink-3">
            Showing the 100 most recent of {fmtInt(conversions.length)} conversions. The
            full log is on the Conversions screen.
          </p>
        )}
      </Card>
    </div>
  );
}
