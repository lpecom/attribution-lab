/** Traffic-source breakdown. Click a source to see its campaigns. */

import { useMemo } from "react";
import { DataTable } from "../components/DataTable";
import { metricColumns } from "../components/metricColumns";
import { Card } from "../components/ui";
import { dataset, type DateRange } from "../lib/data";
import { grandTotals, sourceRows } from "../lib/metrics";

export function Sources({
  range,
  onOpenSource,
}: {
  range: DateRange;
  onOpenSource: (sourceId: string) => void;
}) {
  const rows = useMemo(() => sourceRows(dataset, range.from, range.to), [range]);
  const totals = useMemo(() => grandTotals(dataset, range.from, range.to), [range]);

  return (
    <Card
      title="Traffic sources"
      subtitle="Aggregated across campaigns. Click a source to see its campaigns."
    >
      <DataTable
        columns={metricColumns({
          nameLabel: "Source",
          nameCell: (r) => <span className="font-medium text-ink">{r.name}</span>,
          totals,
        })}
        rows={rows}
        rowKey={(r) => r.id}
        initialSort={{ key: "cost", dir: "desc" }}
        onRowClick={(r) => onOpenSource(r.id)}
      />
    </Card>
  );
}
