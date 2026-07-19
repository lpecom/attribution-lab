/** Column set shared by the campaign / source / offer metric tables. */

import type { ReactNode } from "react";
import { fmtInt, fmtMoney, fmtPct } from "../lib/format";
import { deriveRates, type MetricRow, type MetricTotals } from "../lib/metrics";
import type { Column } from "./DataTable";
import { ChannelChip } from "./ui";

export function RoiValue({ roi }: { roi: number }) {
  const good = roi >= 0;
  return (
    <span className={`font-semibold ${good ? "text-good" : "text-bad"}`}>
      {good ? "+" : ""}
      {fmtPct(roi, 1)}
    </span>
  );
}

export function metricColumns({
  nameLabel,
  nameCell,
  totals,
}: {
  nameLabel: string;
  nameCell: (row: MetricRow) => ReactNode;
  totals: MetricTotals;
}): Column<MetricRow>[] {
  const t = deriveRates(totals);
  return [
    {
      key: "name",
      label: nameLabel,
      sortValue: (r) => r.name,
      render: nameCell,
      footer: "Total",
    },
    {
      key: "channel",
      label: "Channel",
      sortValue: (r) => r.channel,
      render: (r) => <ChannelChip channel={r.channel} />,
      footer: "",
    },
    {
      key: "visits",
      label: "Visits",
      align: "right",
      sortValue: (r) => r.visits,
      render: (r) => fmtInt(r.visits),
      footer: fmtInt(t.visits),
    },
    {
      key: "clicks",
      label: "Clicks",
      align: "right",
      sortValue: (r) => r.clicks,
      render: (r) => fmtInt(r.clicks),
      footer: fmtInt(t.clicks),
    },
    {
      key: "conversions",
      label: "Conv.",
      align: "right",
      sortValue: (r) => r.conversions,
      render: (r) => fmtInt(r.conversions),
      footer: fmtInt(t.conversions),
    },
    {
      key: "revenue",
      label: "Revenue",
      align: "right",
      sortValue: (r) => r.revenue,
      render: (r) => fmtMoney(r.revenue),
      footer: fmtMoney(t.revenue),
    },
    {
      key: "cost",
      label: "Cost",
      align: "right",
      sortValue: (r) => r.cost,
      render: (r) => fmtMoney(r.cost),
      footer: fmtMoney(t.cost),
    },
    {
      key: "profit",
      label: "Profit",
      align: "right",
      sortValue: (r) => r.profit,
      render: (r) => (
        <span className={r.profit >= 0 ? "text-ink" : "text-bad"}>{fmtMoney(r.profit)}</span>
      ),
      footer: fmtMoney(t.profit),
    },
    {
      key: "ctr",
      label: "CTR",
      align: "right",
      sortValue: (r) => r.ctr,
      render: (r) => fmtPct(r.ctr),
      footer: fmtPct(t.ctr),
    },
    {
      key: "cvr",
      label: "CVR",
      align: "right",
      sortValue: (r) => r.cvr,
      render: (r) => fmtPct(r.cvr),
      footer: fmtPct(t.cvr),
    },
    {
      key: "epc",
      label: "EPC",
      align: "right",
      sortValue: (r) => r.epc,
      render: (r) => fmtMoney(r.epc),
      footer: fmtMoney(t.epc),
    },
    {
      key: "cpc",
      label: "CPC",
      align: "right",
      sortValue: (r) => r.cpc,
      render: (r) => fmtMoney(r.cpc),
      footer: fmtMoney(t.cpc),
    },
    {
      key: "cpa",
      label: "CPA",
      align: "right",
      sortValue: (r) => r.cpa,
      render: (r) => (r.conversions > 0 ? fmtMoney(r.cpa) : "n/a"),
      footer: fmtMoney(t.cpa),
    },
    {
      key: "roi",
      label: "ROI",
      align: "right",
      sortValue: (r) => r.roi,
      render: (r) => <RoiValue roi={r.roi} />,
      footer: <RoiValue roi={t.roi} />,
    },
  ];
}
