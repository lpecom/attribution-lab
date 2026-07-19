/** Dataset loading and date-range scoping (all screens share one range). */

import raw from "../data/dataset.json";
import type { Conversion, Dataset } from "./types";

export const dataset = raw as unknown as Dataset;

export interface DateRange {
  /** Inclusive ISO dates. */
  from: string;
  to: string;
  label: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const endMs = Date.parse(`${dataset.meta.end}T00:00:00Z`);
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Presets are anchored to the dataset's last day (the data is static). */
export const RANGE_PRESETS: DateRange[] = [
  { label: "Last 7 days", from: iso(endMs - 6 * DAY_MS), to: dataset.meta.end },
  { label: "Last 14 days", from: iso(endMs - 13 * DAY_MS), to: dataset.meta.end },
  { label: "Last 30 days", from: dataset.meta.start, to: dataset.meta.end },
];

export const DEFAULT_RANGE = RANGE_PRESETS[2];

/** Conversions whose conversion moment falls inside the range (UTC days). */
export function conversionsInRange(range: DateRange): Conversion[] {
  const fromMs = Date.parse(`${range.from}T00:00:00Z`);
  const toMs = Date.parse(`${range.to}T00:00:00Z`) + DAY_MS;
  return dataset.conversions.filter((c) => c.ts >= fromMs && c.ts < toMs);
}

/** The equal-length period immediately before the range, if the data covers it. */
export function previousRange(range: DateRange): DateRange | null {
  const fromMs = Date.parse(`${range.from}T00:00:00Z`);
  const toMs = Date.parse(`${range.to}T00:00:00Z`);
  const len = toMs - fromMs + DAY_MS;
  const prevFrom = fromMs - len;
  if (iso(prevFrom) < dataset.meta.start) return null;
  return { label: "previous period", from: iso(prevFrom), to: iso(fromMs - DAY_MS) };
}

export const sourceById = new Map(dataset.sources.map((s) => [s.id, s]));
export const offerById = new Map(dataset.offers.map((o) => [o.id, o]));
export const campaignById = new Map(dataset.campaigns.map((c) => [c.id, c]));
