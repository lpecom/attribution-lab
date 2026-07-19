/** Campaign list with the full sortable metric column set. */

import { useMemo } from "react";
import { DataTable } from "../components/DataTable";
import { metricColumns } from "../components/metricColumns";
import { Card } from "../components/ui";
import { dataset, sourceById, type DateRange } from "../lib/data";
import { campaignRows, grandTotals } from "../lib/metrics";

export function Campaigns({
  range,
  sourceFilter,
  onClearSourceFilter,
  onOpenCampaign,
}: {
  range: DateRange;
  sourceFilter: string | null;
  onClearSourceFilter: () => void;
  onOpenCampaign: (id: string) => void;
}) {
  const rows = useMemo(() => {
    const all = campaignRows(dataset, range.from, range.to);
    if (!sourceFilter) return all;
    const ids = new Set(
      dataset.campaigns.filter((c) => c.sourceId === sourceFilter).map((c) => c.id),
    );
    return all.filter((r) => ids.has(r.id));
  }, [range, sourceFilter]);

  const totals = useMemo(() => {
    if (!sourceFilter) return grandTotals(dataset, range.from, range.to);
    return rows.reduce(
      (acc, r) => ({
        impressions: acc.impressions + r.impressions,
        visits: acc.visits + r.visits,
        clicks: acc.clicks + r.clicks,
        conversions: acc.conversions + r.conversions,
        revenue: acc.revenue + r.revenue,
        cost: acc.cost + r.cost,
      }),
      { impressions: 0, visits: 0, clicks: 0, conversions: 0, revenue: 0, cost: 0 },
    );
  }, [rows, range, sourceFilter]);

  const filterName = sourceFilter ? sourceById.get(sourceFilter)?.name : null;

  return (
    <Card
      title="Campaigns"
      subtitle={
        filterName
          ? `Filtered to traffic source: ${filterName}`
          : "Conversions and revenue are counted last-click (tracker default). Click a row to drill down."
      }
      actions={
        filterName ? (
          <button
            onClick={onClearSourceFilter}
            className="rounded-md border border-[var(--border)] px-2.5 py-1 text-xs text-ink-2 hover:bg-[var(--hover-wash)]"
          >
            Clear filter
          </button>
        ) : undefined
      }
    >
      <DataTable
        columns={metricColumns({
          nameLabel: "Campaign",
          nameCell: (r) => <span className="font-medium text-ink">{r.name}</span>,
          totals,
        })}
        rows={rows}
        rowKey={(r) => r.id}
        initialSort={{ key: "cost", dir: "desc" }}
        onRowClick={(r) => onOpenCampaign(r.id)}
      />
    </Card>
  );
}
