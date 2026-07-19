/**
 * Multi-touch attribution engine.
 *
 * Every model answers the same question — "which touchpoints get credit for
 * this conversion?" — with a different weighting rule. All models conserve
 * value: for each conversion the weights sum to exactly 1, so total credited
 * conversions and revenue are identical across models; only the distribution
 * across channels/campaigns changes.
 */

import type { Channel, Conversion, Touchpoint } from "./types";

export const MODELS = ["last_click", "first_click", "linear", "time_decay"] as const;
export type Model = (typeof MODELS)[number];

export const MODEL_LABELS: Record<Model, string> = {
  last_click: "Last click",
  first_click: "First click",
  linear: "Linear",
  time_decay: "Time decay",
};

export const DEFAULT_HALF_LIFE_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Per-touchpoint credit weights for one conversion under a model.
 * Always sums to 1 (each conversion is worth exactly one conversion).
 */
export function touchWeights(
  journey: Touchpoint[],
  conversionTs: number,
  model: Model,
  halfLifeDays: number = DEFAULT_HALF_LIFE_DAYS,
): number[] {
  const n = journey.length;
  if (n === 0) return [];
  if (n === 1) return [1];

  switch (model) {
    case "last_click": {
      const w = new Array<number>(n).fill(0);
      w[n - 1] = 1;
      return w;
    }
    case "first_click": {
      const w = new Array<number>(n).fill(0);
      w[0] = 1;
      return w;
    }
    case "linear":
      return new Array<number>(n).fill(1 / n);
    case "time_decay": {
      // Credit halves every `halfLifeDays` of distance from the conversion.
      const raw = journey.map((t) => {
        const ageDays = Math.max(0, conversionTs - t.ts) / DAY_MS;
        return Math.pow(0.5, ageDays / halfLifeDays);
      });
      const total = raw.reduce((s, x) => s + x, 0);
      return raw.map((x) => x / total);
    }
  }
}

export interface Credit {
  conversions: number;
  revenue: number;
}

export interface AttributionResult {
  model: Model;
  byChannel: Record<Channel, Credit>;
  byCampaign: Record<string, Credit>;
  total: Credit;
}

const emptyCredit = (): Credit => ({ conversions: 0, revenue: 0 });

/** Score a conversion set under one model. */
export function attribute(
  conversions: Conversion[],
  model: Model,
  halfLifeDays: number = DEFAULT_HALF_LIFE_DAYS,
): AttributionResult {
  const byChannel = {} as Record<Channel, Credit>;
  const byCampaign: Record<string, Credit> = {};
  const total = emptyCredit();

  for (const cv of conversions) {
    const weights = touchWeights(cv.journey, cv.ts, model, halfLifeDays);
    total.conversions += 1;
    total.revenue += cv.revenue;
    for (let i = 0; i < cv.journey.length; i++) {
      const touch = cv.journey[i];
      const w = weights[i];
      if (w === 0) continue;
      const ch = (byChannel[touch.channel] ??= emptyCredit());
      ch.conversions += w;
      ch.revenue += w * cv.revenue;
      const cp = (byCampaign[touch.campaignId] ??= emptyCredit());
      cp.conversions += w;
      cp.revenue += w * cv.revenue;
    }
  }

  return { model, byChannel, byCampaign, total };
}

/** Score a conversion set under every model at once. */
export function attributeAll(
  conversions: Conversion[],
  halfLifeDays: number = DEFAULT_HALF_LIFE_DAYS,
): Record<Model, AttributionResult> {
  return Object.fromEntries(
    MODELS.map((m) => [m, attribute(conversions, m, halfLifeDays)]),
  ) as Record<Model, AttributionResult>;
}
