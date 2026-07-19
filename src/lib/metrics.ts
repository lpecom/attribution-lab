/**
 * Aggregation helpers: roll daily campaign stats up into the metric rows the
 * tracker tables display (campaign, traffic-source, offer, and channel views).
 */

import type { Campaign, Channel, Dataset } from "./types";

export interface MetricTotals {
  impressions: number;
  visits: number;
  clicks: number;
  conversions: number;
  revenue: number;
  cost: number;
}

export interface MetricRow extends MetricTotals {
  id: string;
  name: string;
  channel: Channel;
  /** CTR = visits / impressions (ad click-through rate). */
  ctr: number;
  /** CVR = conversions / visits. */
  cvr: number;
  /** EPC = revenue / clicks (earnings per offer click). */
  epc: number;
  /** CPC = cost / visits (cost per ad click). */
  cpc: number;
  /** CPA = cost / conversions. */
  cpa: number;
  profit: number;
  /** ROI = profit / cost. */
  roi: number;
}

export const emptyTotals = (): MetricTotals => ({
  impressions: 0,
  visits: 0,
  clicks: 0,
  conversions: 0,
  revenue: 0,
  cost: 0,
});

export function deriveRates(t: MetricTotals): Omit<MetricRow, "id" | "name" | "channel"> {
  const profit = t.revenue - t.cost;
  return {
    ...t,
    ctr: t.impressions > 0 ? t.visits / t.impressions : 0,
    cvr: t.visits > 0 ? t.conversions / t.visits : 0,
    epc: t.clicks > 0 ? t.revenue / t.clicks : 0,
    cpc: t.visits > 0 ? t.cost / t.visits : 0,
    cpa: t.conversions > 0 ? t.cost / t.conversions : 0,
    profit,
    roi: t.cost > 0 ? profit / t.cost : 0,
  };
}

/** Sum a campaign's daily stats over an inclusive ISO-date range. */
export function campaignTotals(
  campaign: Campaign,
  from: string,
  to: string,
): MetricTotals {
  const t = emptyTotals();
  for (const d of campaign.daily) {
    if (d.date < from || d.date > to) continue;
    t.impressions += d.impressions;
    t.visits += d.visits;
    t.clicks += d.clicks;
    t.conversions += d.conversions;
    t.revenue += d.revenue;
    t.cost += d.cost;
  }
  return t;
}

export function campaignRows(data: Dataset, from: string, to: string): MetricRow[] {
  return data.campaigns.map((c) => ({
    id: c.id,
    name: c.name,
    channel: c.channel,
    ...deriveRates(campaignTotals(c, from, to)),
  }));
}

function groupRows(
  data: Dataset,
  from: string,
  to: string,
  keyOf: (c: Campaign) => string,
  nameOf: (key: string) => string,
  channelOf: (key: string) => Channel,
): MetricRow[] {
  const groups = new Map<string, MetricTotals>();
  for (const c of data.campaigns) {
    const key = keyOf(c);
    const acc = groups.get(key) ?? emptyTotals();
    const t = campaignTotals(c, from, to);
    acc.impressions += t.impressions;
    acc.visits += t.visits;
    acc.clicks += t.clicks;
    acc.conversions += t.conversions;
    acc.revenue += t.revenue;
    acc.cost += t.cost;
    groups.set(key, acc);
  }
  return [...groups.entries()].map(([key, t]) => ({
    id: key,
    name: nameOf(key),
    channel: channelOf(key),
    ...deriveRates(t),
  }));
}

export function sourceRows(data: Dataset, from: string, to: string): MetricRow[] {
  const byId = new Map(data.sources.map((s) => [s.id, s]));
  return groupRows(
    data,
    from,
    to,
    (c) => c.sourceId,
    (id) => byId.get(id)?.name ?? id,
    (id) => byId.get(id)!.channel,
  );
}

export function offerRows(data: Dataset, from: string, to: string): MetricRow[] {
  const byId = new Map(data.offers.map((o) => [o.id, o]));
  const campaignChannel = new Map(data.campaigns.map((c) => [c.offerId, c.channel]));
  return groupRows(
    data,
    from,
    to,
    (c) => c.offerId,
    (id) => byId.get(id)?.name ?? id,
    (id) => campaignChannel.get(id) ?? "Search",
  );
}

export function channelRows(data: Dataset, from: string, to: string): MetricRow[] {
  return groupRows(
    data,
    from,
    to,
    (c) => c.channel,
    (id) => id,
    (id) => id as Channel,
  );
}

/** Grand totals across all campaigns in range. */
export function grandTotals(data: Dataset, from: string, to: string): MetricTotals {
  const t = emptyTotals();
  for (const c of data.campaigns) {
    const ct = campaignTotals(c, from, to);
    t.impressions += ct.impressions;
    t.visits += ct.visits;
    t.clicks += ct.clicks;
    t.conversions += ct.conversions;
    t.revenue += ct.revenue;
    t.cost += ct.cost;
  }
  return t;
}
