/**
 * Seeded synthetic dataset generator for Attribution Lab.
 *
 * Deterministic: every random draw comes from a mulberry32 PRNG with a fixed
 * seed, so `npm run generate` reproduces byte-identical output every time.
 *
 * Shape of the story (deliberate, so attribution models disagree instructively):
 *  - Native and Social open a large share of converting journeys (prospecting)
 *    but rarely take the last click, so last-click starves them.
 *  - Search and Email close journeys that other channels opened, so last-click
 *    over-credits them.
 *  - Linear and time-decay redistribute credit toward the openers; time-decay
 *    sits between linear and last-click because it still favors recency.
 *
 * The conversion log is generated first and campaign daily stats aggregate it,
 * so the campaign table (last-click view) and the journey log always agree.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type {
  Campaign,
  Channel,
  Conversion,
  Dataset,
  DailyStat,
  Offer,
  Touchpoint,
  TrafficSource,
} from "../src/lib/types.ts";

// ---------------------------------------------------------------------------
// Seeded PRNG (mulberry32)
// ---------------------------------------------------------------------------

const SEED = 20260619;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(SEED);

/** Uniform float in [min, max). */
const uniform = (min: number, max: number) => min + rand() * (max - min);

/** Integer in [min, max] inclusive. */
const randInt = (min: number, max: number) => Math.floor(uniform(min, max + 1));

/** Pick an index according to a weight array. */
function weightedIndex(weights: number[]): number {
  const total = weights.reduce((s, w) => s + w, 0);
  let r = rand() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return weights.length - 1;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

// ---------------------------------------------------------------------------
// Static catalog: sources, offers, campaigns
// ---------------------------------------------------------------------------

const DAYS = 30;
/** Global traffic scale; keeps the committed JSON comfortably small. */
const VOLUME = 0.55;
const START = Date.UTC(2026, 5, 19); // 2026-06-19T00:00:00Z
const DAY_MS = 24 * 60 * 60 * 1000;
const END = START + DAYS * DAY_MS; // exclusive

const isoDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);

const sources: TrafficSource[] = [
  { id: "src_google", name: "Google Ads", channel: "Search" },
  { id: "src_bing", name: "Microsoft Ads", channel: "Search" },
  { id: "src_meta", name: "Meta Ads", channel: "Social" },
  { id: "src_tiktok", name: "TikTok Ads", channel: "Social" },
  { id: "src_taboola", name: "Taboola", channel: "Native" },
  { id: "src_outbrain", name: "Outbrain", channel: "Native" },
  { id: "src_dv360", name: "YouTube via DV360", channel: "Video" },
  { id: "src_newsletter", name: "Lifecycle Newsletter", channel: "Email" },
];

const offers: Offer[] = [
  { id: "of_saas", name: "TaskPilot SaaS Trial", vertical: "B2B SaaS", payout: 45 },
  { id: "of_insurance", name: "Home Insurance Lead", vertical: "Insurance", payout: 38 },
  { id: "of_fitness", name: "FitStack Subscription", vertical: "Health & Fitness", payout: 60 },
  { id: "of_finapp", name: "Coinlet App Install", vertical: "Finance", payout: 8 },
  { id: "of_ecom", name: "Lumen Desk Lamp (e-com)", vertical: "E-commerce", payout: 68 },
  { id: "of_webinar", name: "Growth Webinar Registration", vertical: "Education", payout: 15 },
];

interface CampaignSpec {
  id: string;
  name: string;
  channel: Channel;
  sourceId: string;
  offerId: string;
  /** Average ad impressions per day. */
  dailyImpressions: number;
  /** Ad CTR (visits / impressions). */
  ctr: number;
  /** Cost per ad click (visit). */
  cpc: number;
  /** Landing-page click-through rate (offer clicks / visits). */
  lpCtr: number;
  /** Conversion rate on visits, counted last-click. */
  cvr: number;
}

// CTRs 0.5 to 5%, CVRs 1 to 8%, CPCs shaped per channel: media-buying realism.
const campaignSpecs: CampaignSpec[] = [
  { id: "cmp_search_brand", name: "Brand Protect - Exact", channel: "Search", sourceId: "src_google", offerId: "of_saas", dailyImpressions: 5200, ctr: 0.048, cpc: 1.35, lpCtr: 0.52, cvr: 0.072 },
  { id: "cmp_search_generic", name: "High-Intent Generic - Phrase", channel: "Search", sourceId: "src_google", offerId: "of_insurance", dailyImpressions: 14500, ctr: 0.031, cpc: 2.4, lpCtr: 0.44, cvr: 0.052 },
  { id: "cmp_search_comp", name: "Competitor Conquest", channel: "Search", sourceId: "src_bing", offerId: "of_saas", dailyImpressions: 6800, ctr: 0.022, cpc: 1.85, lpCtr: 0.38, cvr: 0.034 },
  { id: "cmp_social_prosp", name: "Prospecting Broad - Advantage+", channel: "Social", sourceId: "src_meta", offerId: "of_fitness", dailyImpressions: 92000, ctr: 0.014, cpc: 0.62, lpCtr: 0.31, cvr: 0.019 },
  { id: "cmp_social_rtg", name: "Retargeting 30d Engagers", channel: "Social", sourceId: "src_meta", offerId: "of_ecom", dailyImpressions: 21000, ctr: 0.026, cpc: 0.48, lpCtr: 0.41, cvr: 0.043 },
  { id: "cmp_social_ugc", name: "UGC Hooks - Spark Ads", channel: "Social", sourceId: "src_tiktok", offerId: "of_finapp", dailyImpressions: 118000, ctr: 0.011, cpc: 0.24, lpCtr: 0.27, cvr: 0.028 },
  { id: "cmp_native_advA", name: "Advertorial A - Broad RON", channel: "Native", sourceId: "src_taboola", offerId: "of_insurance", dailyImpressions: 240000, ctr: 0.007, cpc: 0.38, lpCtr: 0.24, cvr: 0.012 },
  { id: "cmp_native_advB", name: "Advertorial B - Whitelist", channel: "Native", sourceId: "src_outbrain", offerId: "of_fitness", dailyImpressions: 96000, ctr: 0.009, cpc: 0.45, lpCtr: 0.28, cvr: 0.015 },
  { id: "cmp_native_list", name: "Listicle - Top 7 Desk Setups", channel: "Native", sourceId: "src_taboola", offerId: "of_ecom", dailyImpressions: 150000, ctr: 0.0058, cpc: 0.31, lpCtr: 0.33, cvr: 0.011 },
  { id: "cmp_video_awareness", name: "In-Stream Awareness 30s", channel: "Video", sourceId: "src_dv360", offerId: "of_saas", dailyImpressions: 185000, ctr: 0.0052, cpc: 0.41, lpCtr: 0.22, cvr: 0.01 },
  { id: "cmp_video_rmk", name: "Skippable Remarketing", channel: "Video", sourceId: "src_dv360", offerId: "of_webinar", dailyImpressions: 46000, ctr: 0.0095, cpc: 0.36, lpCtr: 0.29, cvr: 0.024 },
  // Email cost is the fully loaded ESP + creative cost allocated per click.
  { id: "cmp_email_lifecycle", name: "Lifecycle Newsletter - Weekly", channel: "Email", sourceId: "src_newsletter", offerId: "of_ecom", dailyImpressions: 12000, ctr: 0.041, cpc: 0.55, lpCtr: 0.47, cvr: 0.055 },
];

// ---------------------------------------------------------------------------
// Journey construction
// ---------------------------------------------------------------------------

// How often a conversion closed by this channel has earlier assists.
const assistProbability: Record<Channel, number> = {
  Search: 0.78, // search harvests demand other channels created
  Email: 0.86, // lifecycle email almost never starts a relationship
  Social: 0.55,
  Video: 0.5,
  Native: 0.32, // native mostly closes only what it opened itself
};

// Channel mix for the FIRST touch of an assisted journey (prospecting-heavy).
const openerWeights: Record<Channel, number> = {
  Native: 0.37,
  Social: 0.28,
  Video: 0.19,
  Search: 0.12,
  Email: 0.04,
};

// Channel mix for middle touches.
const middleWeights: Record<Channel, number> = {
  Native: 0.24,
  Social: 0.3,
  Video: 0.16,
  Search: 0.2,
  Email: 0.1,
};

const channelsOf = (weights: Record<Channel, number>): [Channel[], number[]] => {
  const entries = Object.entries(weights) as [Channel, number][];
  return [entries.map((e) => e[0]), entries.map((e) => e[1])];
};

/** Campaign volume weights per channel, so assists map to plausible campaigns. */
const campaignsByChannel = new Map<Channel, CampaignSpec[]>();
for (const spec of campaignSpecs) {
  const list = campaignsByChannel.get(spec.channel) ?? [];
  list.push(spec);
  campaignsByChannel.set(spec.channel, list);
}

function pickCampaignFor(channel: Channel): CampaignSpec {
  const list = campaignsByChannel.get(channel)!;
  const weights = list.map((c) => c.dailyImpressions * c.ctr); // visit volume
  return list[weightedIndex(weights)];
}

function buildJourney(closing: CampaignSpec, conversionTs: number): Touchpoint[] {
  const touches: Touchpoint[] = [];
  const lastTouchTs = conversionTs - Math.round(uniform(2, 45) * 60 * 1000);
  touches.push({
    ts: lastTouchTs,
    channel: closing.channel,
    campaignId: closing.id,
    sourceId: closing.sourceId,
    type: "click",
  });

  if (rand() < assistProbability[closing.channel]) {
    // 1 to 5 assists, geometric-ish: short journeys common, long ones rare.
    let assistCount = 1;
    while (assistCount < 5 && rand() < 0.45) assistCount++;

    const [openerChannels, openerW] = channelsOf(openerWeights);
    const [middleChannels, middleW] = channelsOf(middleWeights);

    for (let i = 0; i < assistCount; i++) {
      const isFirst = i === assistCount - 1; // earliest touch, generated last
      const channel = isFirst
        ? openerChannels[weightedIndex(openerW)]
        : middleChannels[weightedIndex(middleW)];
      const campaign = pickCampaignFor(channel);
      // Assists spread across a 14-day lookback; earlier index → further back.
      const hoursBack = uniform(1, 24 * 14) * ((i + 1) / (assistCount + 0.5));
      const ts = lastTouchTs - Math.round(hoursBack * 60 * 60 * 1000);
      touches.push({
        ts,
        channel,
        campaignId: campaign.id,
        sourceId: campaign.sourceId,
        // Video and Native assists are often view-through impressions.
        type:
          (channel === "Video" || channel === "Native") && rand() < 0.55
            ? "impression"
            : "click",
      });
    }
  }

  touches.sort((a, b) => a.ts - b.ts);
  return touches;
}

// ---------------------------------------------------------------------------
// Generate conversions (last-click assigned to the closing campaign)
// ---------------------------------------------------------------------------

function offerRevenue(offer: Offer): number {
  if (offer.id === "of_ecom") {
    // E-commerce order values vary; leads/installs pay a fixed payout.
    return round2(offer.payout * uniform(0.55, 1.9));
  }
  return offer.payout;
}

/** Hour-of-day weights: conversions cluster in waking/evening hours (UTC-ish). */
const hourWeights = [
  1, 1, 1, 1, 1, 2, 3, 5, 7, 8, 9, 9, 8, 8, 8, 8, 9, 10, 11, 12, 10, 7, 4, 2,
];

const conversions: Conversion[] = [];
let conversionSeq = 0;

interface DayVolume {
  impressions: number;
  visits: number;
  clicks: number;
  cost: number;
}

// Pre-generate per-campaign per-day traffic volumes (weekday seasonality + noise).
const volumes = new Map<string, DayVolume[]>();
for (const spec of campaignSpecs) {
  const days: DayVolume[] = [];
  for (let d = 0; d < DAYS; d++) {
    const date = new Date(START + d * DAY_MS);
    const dow = date.getUTCDay();
    const weekend = dow === 0 || dow === 6;
    // Search dips at weekends, Social/Native rise slightly.
    const seasonal =
      spec.channel === "Search" ? (weekend ? 0.72 : 1.06) : weekend ? 1.12 : 0.96;
    const noise = uniform(0.82, 1.18);
    const impressions = Math.round(spec.dailyImpressions * VOLUME * seasonal * noise);
    const visits = Math.round(impressions * spec.ctr * uniform(0.9, 1.1));
    const clicks = Math.round(visits * spec.lpCtr * uniform(0.88, 1.12));
    const cost = round2(visits * spec.cpc * uniform(0.92, 1.08));
    days.push({ impressions, visits, clicks, cost });
  }
  volumes.set(spec.id, days);
}

for (const spec of campaignSpecs) {
  const days = volumes.get(spec.id)!;
  for (let d = 0; d < DAYS; d++) {
    const expected = days[d].visits * spec.cvr * uniform(0.75, 1.25);
    let count = Math.floor(expected);
    if (rand() < expected - count) count++;
    for (let i = 0; i < count; i++) {
      const hour = weightedIndex(hourWeights);
      const ts =
        START +
        d * DAY_MS +
        hour * 60 * 60 * 1000 +
        randInt(0, 59) * 60 * 1000 +
        randInt(0, 59) * 1000;
      const offer = offers.find((o) => o.id === spec.offerId)!;
      conversionSeq++;
      conversions.push({
        id: `cv_${String(conversionSeq).padStart(5, "0")}`,
        ts,
        campaignId: spec.id,
        sourceId: spec.sourceId,
        offerId: spec.offerId,
        revenue: offerRevenue(offer),
        journey: buildJourney(spec, ts),
      });
    }
  }
}

conversions.sort((a, b) => a.ts - b.ts || a.id.localeCompare(b.id));

// ---------------------------------------------------------------------------
// Aggregate daily stats from the conversion log (last-click), keeping the
// campaign table and the journey log perfectly consistent.
// ---------------------------------------------------------------------------

const campaigns: Campaign[] = campaignSpecs.map((spec) => {
  const days = volumes.get(spec.id)!;
  const daily: DailyStat[] = days.map((v, d) => ({
    date: isoDate(START + d * DAY_MS),
    impressions: v.impressions,
    visits: v.visits,
    clicks: v.clicks,
    cost: v.cost,
    conversions: 0,
    revenue: 0,
  }));
  return {
    id: spec.id,
    name: spec.name,
    channel: spec.channel,
    sourceId: spec.sourceId,
    offerId: spec.offerId,
    daily,
  };
});

const campaignIndex = new Map(campaigns.map((c) => [c.id, c]));
for (const cv of conversions) {
  const campaign = campaignIndex.get(cv.campaignId)!;
  const dayIdx = Math.floor((cv.ts - START) / DAY_MS);
  const stat = campaign.daily[dayIdx];
  stat.conversions += 1;
  stat.revenue = round2(stat.revenue + cv.revenue);
}

// ---------------------------------------------------------------------------
// Write dataset
// ---------------------------------------------------------------------------

const dataset: Dataset = {
  meta: {
    seed: SEED,
    start: isoDate(START),
    end: isoDate(END - DAY_MS),
    days: DAYS,
    note: "SYNTHETIC dataset generated by scripts/generate-data.ts. No real campaigns, advertisers, spend, or users.",
  },
  sources,
  offers,
  campaigns,
  conversions,
};

const outPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "src",
  "data",
  "dataset.json",
);
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(dataset) + "\n");

const totalVisits = campaigns.reduce(
  (s, c) => s + c.daily.reduce((x, d) => x + d.visits, 0),
  0,
);
const totalRevenue = conversions.reduce((s, c) => s + c.revenue, 0);
const multi = conversions.filter((c) => c.journey.length > 1).length;
console.log(
  `Wrote ${outPath}\n` +
    `  campaigns: ${campaigns.length}, days: ${DAYS}\n` +
    `  visits: ${totalVisits.toLocaleString("en-US")}, conversions: ${conversions.length.toLocaleString("en-US")} (${((multi / conversions.length) * 100).toFixed(1)}% multi-touch)\n` +
    `  revenue: $${totalRevenue.toLocaleString("en-US", { maximumFractionDigits: 0 })}`,
);
