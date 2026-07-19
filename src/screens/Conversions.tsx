/** Full conversion log with journey inspection and a channel filter. */

import { useMemo, useState } from "react";
import { DataTable, type Column } from "../components/DataTable";
import { JourneyTimeline } from "../components/JourneyTimeline";
import { Card, ChannelChip } from "../components/ui";
import {
  campaignById,
  conversionsInRange,
  offerById,
  sourceById,
  type DateRange,
} from "../lib/data";
import { fmtDateTime, fmtInt, fmtMoney } from "../lib/format";
import { CHANNELS, type Channel, type Conversion } from "../lib/types";

const PAGE = 50;

export function Conversions({ range }: { range: DateRange }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [channel, setChannel] = useState<Channel | "all">("all");
  const [limit, setLimit] = useState(PAGE);

  const rows = useMemo(() => {
    const all = conversionsInRange(range).sort((a, b) => b.ts - a.ts);
    if (channel === "all") return all;
    return all.filter((c) => campaignById.get(c.campaignId)?.channel === channel);
  }, [range, channel]);

  const columns: Column<Conversion>[] = [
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
      key: "campaign",
      label: "Campaign (last click)",
      sortValue: (c) => campaignById.get(c.campaignId)?.name ?? "",
      render: (c) => campaignById.get(c.campaignId)?.name ?? c.campaignId,
    },
    {
      key: "channel",
      label: "Channel",
      sortValue: (c) => campaignById.get(c.campaignId)?.channel ?? "",
      render: (c) => {
        const ch = campaignById.get(c.campaignId)?.channel;
        return ch ? <ChannelChip channel={ch} /> : null;
      },
    },
    {
      key: "source",
      label: "Source",
      render: (c) => sourceById.get(c.sourceId)?.name ?? c.sourceId,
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
      render: (c) => (
        <span className={c.journey.length > 1 ? "font-semibold text-ink" : "text-ink-3"}>
          {fmtInt(c.journey.length)}
        </span>
      ),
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
    <Card
      title={`Conversion log (${fmtInt(rows.length)})`}
      subtitle="Click a row to inspect the multi-touch journey behind the conversion."
      actions={
        <label className="flex items-center gap-2 text-xs text-ink-3">
          Channel
          <select
            value={channel}
            onChange={(e) => {
              setChannel(e.target.value as Channel | "all");
              setLimit(PAGE);
            }}
            className="rounded-md border border-[var(--border)] bg-raised px-2 py-1 text-xs text-ink"
          >
            <option value="all">All channels</option>
            {CHANNELS.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>
        </label>
      }
    >
      <DataTable
        columns={columns}
        rows={rows.slice(0, limit)}
        rowKey={(c) => c.id}
        onRowClick={(c) => setExpanded((prev) => (prev === c.id ? null : c.id))}
        expandedKey={expanded}
        renderExpanded={(c) => <JourneyTimeline conversion={c} />}
      />
      {rows.length > limit && (
        <div className="border-t border-[var(--border)] px-4 py-2.5">
          <button
            onClick={() => setLimit((l) => l + PAGE)}
            className="rounded-md border border-[var(--border)] px-3 py-1.5 text-xs text-ink-2 hover:bg-[var(--hover-wash)]"
          >
            Show {Math.min(PAGE, rows.length - limit)} more ({fmtInt(rows.length - limit)}{" "}
            remaining)
          </button>
        </div>
      )}
    </Card>
  );
}
