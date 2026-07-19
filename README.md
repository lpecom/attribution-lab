# Attribution Lab

A Voluum-style campaign tracker and multi-touch attribution dashboard, built front-end only on a seeded synthetic dataset.

![Attribution comparison screen](docs/attribution.png)

![Dashboard](docs/dashboard.png)

## Why this exists

I run paid media (Google Ads Search and Display & Video 360 certified) and I write production code. This lab is the intersection: a tracker UI that a media buyer would recognize, wired to an attribution engine whose behavior is unit-tested rather than asserted.

The dataset is deliberately crafted so the four attribution models disagree in an instructive way — the same disagreement you see in real accounts when a prospecting channel opens journeys that a search or email touch later closes.

Everything is synthetic and labeled as such in the UI. No real campaigns, advertisers, spend, or users.

## Run it (under 60 seconds)

```bash
npm install
npm run dev
```

Open the printed URL (default `http://localhost:5173`). No backend, no API keys, no network calls at runtime.

Other commands:

```bash
npm test           # attribution engine unit tests (vitest)
npm run generate   # regenerate the dataset — byte-identical, seeded PRNG
npm run build      # static production build into dist/
```

## What is inside

- **Campaign tracker screens**: campaign list with sortable metric columns (visits, clicks, conversions, revenue, cost, CTR, CVR, EPC, CPC, CPA, ROI), traffic-source and offer breakdowns, a conversion log with journey inspection, and campaign drill-down. A global date-range control scopes every screen.
- **Attribution comparison (the centerpiece)**: the same conversion set scored under last-click, first-click, linear, and time-decay (7-day half-life), side by side — grouped bars per channel, a delta view against last click, and an exact-numbers table whose totals are identical in every column, because all models conserve the total.
- **Seeded dataset generator** (`scripts/generate-data.ts`): a mulberry32 PRNG with a fixed seed produces 12 campaigns across Search, Social, Native, Video, and Email, 30 days of daily stats, and ~3.6k conversions each carrying an ordered multi-touch journey. Campaign daily stats are aggregated from the conversion log (last-click), so the campaign table and the journey log always agree — a unit test enforces it.
- **Attribution engine** (`src/lib/attribution.ts`) with tests (`src/lib/attribution.test.ts`): per-touch weight vectors that sum to 1, conservation of conversions and revenue across models, correct first/last-touch selection, time-decay half-life behavior, and the instructive channel spread verified against the committed dataset.

## Why attribution models disagree (plain language)

A conversion rarely comes from a single ad. A typical journey in this dataset looks like:

> Native ad (day 1) → Social retargeting (day 4) → Search brand click (day 8) → conversion

Every attribution model answers the same question — *who gets credit?* — with a different rule:

- **Last click** gives all credit to the touch that closed (Search above). This is what most trackers and ad platforms default to, because it needs no journey data. It systematically rewards channels that harvest existing demand.
- **First click** gives all credit to the touch that opened the journey (Native above). It rewards channels that create demand and ignores everything that happened after.
- **Linear** splits credit equally across all touches. Simple, and a reasonable default when you do not know better.
- **Time decay** splits credit with more weight on recent touches (here, credit halves every 7 days of distance from the conversion). It sits between linear and last click.

In this dataset, Native and Social open most journeys but rarely close them, while Search and Email close journeys other channels started. So under last click, Native looks weak; under first click it roughly doubles its credited conversions. A media buyer who only looks at last click would cut the channel that fills the top of their funnel — and see their "efficient" closer channels quietly starve a few weeks later. That is the story the comparison screen makes visible.

No model is "correct" — each is a lens with a bias. The point of the lab is making the bias visible and measurable.

## Metric definitions

| Metric | Definition |
|---|---|
| Visits | Ad clicks that landed (tracker visits) |
| Clicks | Click-throughs from landing page to offer |
| CTR | Visits / impressions (ad click-through rate) |
| CVR | Conversions / visits |
| EPC | Revenue / clicks |
| CPC | Cost / visits |
| CPA | Cost / conversions |
| ROI | (Revenue − cost) / cost |

Conversions in tracker tables are counted last-click (the tracker default); the Attribution screen is where the other models come in.

## Design notes

Charts follow a fixed method: categorical channel colors are assigned in a fixed order and validated for color-vision-deficiency separation and contrast against the dark surface (worst adjacent-pair CVD ΔE 8.4, all slots ≥ 3:1); one axis per chart; solid hairline grids; a legend for every multi-series chart plus direct labels where they earn their place; tooltips enhance but never gate (every charted value is also in a table). The delta view uses a diverging blue/red pair around a neutral zero, reserved for polarity.

## Limitations (honest)

- **All data is synthetic.** Generated by a seeded script with hand-tuned channel economics. Realistic in shape (CTRs 0.5–5%, CVRs 1–8%, plausible CPCs), but it proves UI and engine correctness, not media-buying results.
- **No real ingestion.** There are no postbacks, pixels, click IDs, or API integrations. A real tracker's hard parts — redirect latency, bot filtering, dedup, timezone alignment — are out of scope.
- **Four rule-based models only.** No position-based (U-shaped) model and no data-driven attribution; DDA needs volumes and counterfactuals a synthetic lab cannot honestly provide.
- **The dataset ships in the bundle** (~1.4 MB JSON), so the initial JS chunk is large. Fine for a lab, not how you would ship production.
- **Dark theme only**, and primarily tested in Chromium at desktop widths. Tables scroll horizontally on narrow screens rather than reflowing.
- Journey timestamps and stats are UTC.

## License

MIT — see [LICENSE](LICENSE).
