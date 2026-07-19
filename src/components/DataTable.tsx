/**
 * Generic dense sortable metric table — the core surface of a tracker.
 * Numeric cells use tabular figures; the header toggles sort direction.
 */

import { useMemo, useState, type ReactNode } from "react";

export interface Column<Row> {
  key: string;
  label: string;
  align?: "left" | "right";
  /** Value used for sorting. Omit to make the column unsortable. */
  sortValue?: (row: Row) => number | string;
  render: (row: Row) => ReactNode;
  /** Render for the totals footer, if the table has one. */
  footer?: ReactNode;
}

export function DataTable<Row>({
  columns,
  rows,
  rowKey,
  initialSort,
  onRowClick,
  expandedKey,
  renderExpanded,
  emptyMessage = "No rows in the selected range.",
}: {
  columns: Column<Row>[];
  rows: Row[];
  rowKey: (row: Row) => string;
  initialSort?: { key: string; dir: "asc" | "desc" };
  onRowClick?: (row: Row) => void;
  expandedKey?: string | null;
  renderExpanded?: (row: Row) => ReactNode;
  emptyMessage?: string;
}) {
  const [sort, setSort] = useState(initialSort ?? null);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sortValue) return rows;
    const sv = col.sortValue;
    return [...rows].sort((a, b) => {
      const va = sv(a);
      const vb = sv(b);
      const cmp =
        typeof va === "number" && typeof vb === "number"
          ? va - vb
          : String(va).localeCompare(String(vb));
      return sort.dir === "asc" ? cmp : -cmp;
    });
  }, [rows, sort, columns]);

  const toggleSort = (key: string) => {
    setSort((prev) =>
      prev?.key === key
        ? { key, dir: prev.dir === "desc" ? "asc" : "desc" }
        : { key, dir: "desc" },
    );
  };

  const hasFooter = columns.some((c) => c.footer !== undefined);

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr className="border-b border-[var(--border)]">
            {columns.map((col) => {
              const active = sort?.key === col.key;
              const sortable = Boolean(col.sortValue);
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={
                    active ? (sort!.dir === "asc" ? "ascending" : "descending") : undefined
                  }
                  className={`whitespace-nowrap px-3 py-2 text-[11px] font-semibold uppercase tracking-wider ${
                    col.align === "right" ? "text-right" : "text-left"
                  } ${active ? "text-ink" : "text-ink-3"}`}
                >
                  {sortable ? (
                    <button
                      onClick={() => toggleSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      {col.label}
                      <span aria-hidden className="text-[9px]">
                        {active ? (sort!.dir === "desc" ? "▼" : "▲") : "▽"}
                      </span>
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-3 py-6 text-center text-ink-3">
                {emptyMessage}
              </td>
            </tr>
          )}
          {sorted.map((row) => {
            const key = rowKey(row);
            const expanded = expandedKey === key;
            return (
              <FragmentRow
                key={key}
                row={row}
                columns={columns}
                onRowClick={onRowClick}
                expanded={expanded}
                renderExpanded={renderExpanded}
              />
            );
          })}
        </tbody>
        {hasFooter && (
          <tfoot>
            <tr className="border-t border-[var(--border)] bg-raised/60">
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`tnum whitespace-nowrap px-3 py-2 text-xs font-semibold text-ink ${
                    col.align === "right" ? "text-right" : "text-left"
                  }`}
                >
                  {col.footer}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

function FragmentRow<Row>({
  row,
  columns,
  onRowClick,
  expanded,
  renderExpanded,
}: {
  row: Row;
  columns: Column<Row>[];
  onRowClick?: (row: Row) => void;
  expanded: boolean;
  renderExpanded?: (row: Row) => ReactNode;
}) {
  return (
    <>
      <tr
        onClick={onRowClick ? () => onRowClick(row) : undefined}
        className={`border-b border-[var(--border)]/60 ${
          onRowClick ? "cursor-pointer hover:bg-[var(--hover-wash)]" : ""
        } ${expanded ? "bg-[var(--hover-wash)]" : ""}`}
      >
        {columns.map((col) => (
          <td
            key={col.key}
            className={`tnum whitespace-nowrap px-3 py-2 ${
              col.align === "right" ? "text-right" : "text-left"
            }`}
          >
            {col.render(row)}
          </td>
        ))}
      </tr>
      {expanded && renderExpanded && (
        <tr className="border-b border-[var(--border)]/60">
          <td colSpan={columns.length} className="bg-page/40 px-3 py-3">
            {renderExpanded(row)}
          </td>
        </tr>
      )}
    </>
  );
}
