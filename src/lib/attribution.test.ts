import { describe, expect, it } from "vitest";
import {
  DEFAULT_HALF_LIFE_DAYS,
  MODELS,
  attribute,
  attributeAll,
  touchWeights,
} from "./attribution";
import type { Conversion, Touchpoint } from "./types";
import dataset from "../data/dataset.json";
import type { Dataset } from "./types";

const data = dataset as unknown as Dataset;
const DAY_MS = 24 * 60 * 60 * 1000;

const touch = (ts: number, channel: Touchpoint["channel"], id = "cmp"): Touchpoint => ({
  ts,
  channel,
  campaignId: id,
  sourceId: "src",
  type: "click",
});

/** Journey: Native opens (day 0), Social assists (day 7), Search closes (day 14). */
const conversionTs = 14 * DAY_MS;
const journey: Touchpoint[] = [
  touch(0, "Native", "cmp_native"),
  touch(7 * DAY_MS, "Social", "cmp_social"),
  touch(14 * DAY_MS, "Search", "cmp_search"),
];

describe("touchWeights", () => {
  it("sums to 1 for every model on a multi-touch journey", () => {
    for (const model of MODELS) {
      const w = touchWeights(journey, conversionTs, model);
      expect(w).toHaveLength(3);
      expect(w.reduce((s, x) => s + x, 0)).toBeCloseTo(1, 10);
    }
  });

  it("gives a single-touch journey full credit under every model", () => {
    for (const model of MODELS) {
      expect(touchWeights([touch(0, "Search")], DAY_MS, model)).toEqual([1]);
    }
  });

  it("last click puts all credit on the final touch", () => {
    expect(touchWeights(journey, conversionTs, "last_click")).toEqual([0, 0, 1]);
  });

  it("first click puts all credit on the opening touch", () => {
    expect(touchWeights(journey, conversionTs, "first_click")).toEqual([1, 0, 0]);
  });

  it("linear splits credit equally", () => {
    const w = touchWeights(journey, conversionTs, "linear");
    expect(w).toEqual([1 / 3, 1 / 3, 1 / 3]);
  });

  it("time decay halves credit per half-life of distance from the conversion", () => {
    // Touch A exactly one half-life before touch B => raw weights 0.5 and 1.
    const j = [touch(0, "Native"), touch(DEFAULT_HALF_LIFE_DAYS * DAY_MS, "Search")];
    const w = touchWeights(j, DEFAULT_HALF_LIFE_DAYS * DAY_MS, "time_decay");
    expect(w[1] / w[0]).toBeCloseTo(2, 10);
    expect(w[0] + w[1]).toBeCloseTo(1, 10);
  });

  it("time decay weights are non-decreasing toward the conversion", () => {
    const w = touchWeights(journey, conversionTs, "time_decay");
    expect(w[0]).toBeLessThan(w[1]);
    expect(w[1]).toBeLessThan(w[2]);
  });
});

describe("attribute", () => {
  const conversions: Conversion[] = [
    {
      id: "c1",
      ts: conversionTs,
      campaignId: "cmp_search",
      sourceId: "src",
      offerId: "of",
      revenue: 100,
      journey,
    },
    {
      id: "c2",
      ts: DAY_MS,
      campaignId: "cmp_email",
      sourceId: "src",
      offerId: "of",
      revenue: 50,
      journey: [touch(DAY_MS, "Email", "cmp_email")],
    },
  ];

  it("conserves total conversions and revenue under every model", () => {
    for (const model of MODELS) {
      const r = attribute(conversions, model);
      const creditedConv = Object.values(r.byChannel).reduce((s, c) => s + c.conversions, 0);
      const creditedRev = Object.values(r.byChannel).reduce((s, c) => s + c.revenue, 0);
      expect(creditedConv).toBeCloseTo(2, 8);
      expect(creditedRev).toBeCloseTo(150, 8);
      expect(r.total.conversions).toBe(2);
      expect(r.total.revenue).toBeCloseTo(150, 8);
    }
  });

  it("models genuinely disagree about channel credit", () => {
    const last = attribute(conversions, "last_click");
    const first = attribute(conversions, "first_click");
    const linear = attribute(conversions, "linear");
    // The opener (Native) has zero credit under last click, full credit for
    // journey 1 under first click, and a partial share under linear.
    expect(last.byChannel.Native ?? { conversions: 0 }).toMatchObject({ conversions: 0 });
    expect(first.byChannel.Native.conversions).toBeCloseTo(1, 8);
    expect(linear.byChannel.Native.conversions).toBeCloseTo(1 / 3, 8);
    // The closer (Search) sees the mirror image.
    expect(last.byChannel.Search.conversions).toBeCloseTo(1, 8);
    expect(first.byChannel.Search?.conversions ?? 0).toBeCloseTo(0, 8);
  });

  it("last-click credit matches the tracker's native campaign assignment", () => {
    const r = attribute(conversions, "last_click");
    expect(r.byCampaign.cmp_search.conversions).toBeCloseTo(1, 8);
    expect(r.byCampaign.cmp_email.conversions).toBeCloseTo(1, 8);
  });
});

describe("attribution over the committed synthetic dataset", () => {
  const totalRevenue = data.conversions.reduce((s, c) => s + c.revenue, 0);

  it("conserves totals across all four models", () => {
    const all = attributeAll(data.conversions);
    for (const model of MODELS) {
      const r = all[model];
      const conv = Object.values(r.byChannel).reduce((s, c) => s + c.conversions, 0);
      const rev = Object.values(r.byChannel).reduce((s, c) => s + c.revenue, 0);
      expect(conv).toBeCloseTo(data.conversions.length, 4);
      expect(rev).toBeCloseTo(totalRevenue, 2);
    }
  });

  it("shows the instructive spread: Native gains off last click, Search loses", () => {
    const all = attributeAll(data.conversions);
    const native = (m: (typeof MODELS)[number]) => all[m].byChannel.Native.conversions;
    const search = (m: (typeof MODELS)[number]) => all[m].byChannel.Search.conversions;
    // Prospecting channel recovers credit as the model looks earlier in the journey.
    expect(native("first_click")).toBeGreaterThan(native("linear"));
    expect(native("linear")).toBeGreaterThan(native("time_decay"));
    expect(native("time_decay")).toBeGreaterThan(native("last_click"));
    // Closing channel is the mirror image.
    expect(search("last_click")).toBeGreaterThan(search("time_decay"));
    expect(search("time_decay")).toBeGreaterThan(search("linear"));
    expect(search("linear")).toBeGreaterThan(search("first_click"));
  });

  it("every journey is chronologically ordered and ends at or before the conversion", () => {
    for (const cv of data.conversions) {
      expect(cv.journey.length).toBeGreaterThan(0);
      for (let i = 1; i < cv.journey.length; i++) {
        expect(cv.journey[i].ts).toBeGreaterThanOrEqual(cv.journey[i - 1].ts);
      }
      expect(cv.journey[cv.journey.length - 1].ts).toBeLessThanOrEqual(cv.ts);
      expect(cv.journey[cv.journey.length - 1].campaignId).toBe(cv.campaignId);
    }
  });

  it("campaign daily stats agree with the conversion log (last-click)", () => {
    const byCampaign = new Map<string, { conversions: number; revenue: number }>();
    for (const cv of data.conversions) {
      const acc = byCampaign.get(cv.campaignId) ?? { conversions: 0, revenue: 0 };
      acc.conversions += 1;
      acc.revenue += cv.revenue;
      byCampaign.set(cv.campaignId, acc);
    }
    for (const campaign of data.campaigns) {
      const fromDaily = campaign.daily.reduce(
        (acc, d) => ({
          conversions: acc.conversions + d.conversions,
          revenue: acc.revenue + d.revenue,
        }),
        { conversions: 0, revenue: 0 },
      );
      const fromLog = byCampaign.get(campaign.id) ?? { conversions: 0, revenue: 0 };
      expect(fromDaily.conversions).toBe(fromLog.conversions);
      expect(fromDaily.revenue).toBeCloseTo(fromLog.revenue, 1);
    }
  });
});
