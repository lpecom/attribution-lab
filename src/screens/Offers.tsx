/** Offer performance across all campaigns. */

import { useMemo } from "react";
import { DataTable } from "../components/DataTable";
import { metricColumns } from "../components/metricColumns";
import { Card } from "../components/ui";
import { dataset, offerById, type DateRange } from "../lib/data";
import { grandTotals, offerRows } from "../lib/metrics";

export function Offers({ range }: { range: DateRange }) {
  const rows = useMemo(() => offerRows(dataset, range.from, range.to), [range]);
  const totals = useMemo(() => grandTotals(dataset, range.from, range.to), [range]);

  return (
    <Card title="Offers" subtitle="Payout-side performance, aggregated across campaigns.">
      <DataTable
        columns={metricColumns({
          nameLabel: "Offer",
          nameCell: (r) => {
            const offer = offerById.get(r.id);
            return (
              <span>
                <span className="font-medium text-ink">{r.name}</span>
                {offer && <span className="ml-2 text-xs text-ink-3">{offer.vertical}</span>}
              </span>
            );
          },
          totals,
        })}
        rows={rows}
        rowKey={(r) => r.id}
        initialSort={{ key: "revenue", dir: "desc" }}
      />
    </Card>
  );
}
