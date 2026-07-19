# Attribution Lab

A Voluum-style campaign tracker and multi-touch attribution dashboard. Front-end only, running on a seeded synthetic dataset.

![Attribution comparison screen](docs/attribution.png)

## Quickstart

```bash
npm install
npm run dev
```

Open the printed URL (default `http://localhost:5173`). No backend, no API keys, no network calls at runtime.

| Command | What it does |
|---|---|
| `npm run dev` | Start the dashboard (Vite) |
| `npm test` | Attribution engine unit tests (Vitest, 14 tests) |
| `npm run generate` | Regenerate the dataset — byte-identical, seeded PRNG |
| `npm run build` | Static production build into `dist/` |
| `BASE_URL=http://localhost:5173 npx tsx scripts/screenshot.ts` | Recapture the `docs/` screenshots against a running dev server (Playwright) |

## Why this exists

I run paid media (Google Ads Search and Display & Video 360 certified) and I write production code. This lab is the intersection: a tracker UI that a media buyer would recognize, wired to an attribution engine whose behavior is unit-tested rather than asserted.

The dataset is deliberately shaped so the four attribution models disagree in an instructive way — the same disagreement you see in real accounts when a prospecting channel opens journeys that a search or email touch later closes.

Everything is synthetic and labeled as such in the UI. No real campaigns, advertisers, spend, or users.

## What is inside

- **Attribution comparison (the centerpiece)**: the same 3,624 conversions scored under last-click, first-click, linear, and time-decay (7-day half-life), side by side — grouped bars per channel, a credit-shift view comparing any model against last click, and an exact-numbers table whose totals are identical in every column, because all models conserve the total.
- **Campaign tracker screens**: campaign list with sortable metric columns (visits, clicks, conversions, revenue, cost, profit, CTR, CVR, EPC, CPC, CPA, ROI), traffic-source and offer breakdowns, and campaign drill-down. A global date-range control scopes every screen.

  ![Campaign list with sortable metric columns](docs/campaigns.png)

  ![Dashboard](docs/dashboard.png)

- **Conversion log with journey inspection**: every conversion carries its ordered multi-touch journey (58.7% are multi-touch); click a row to expand the touch-by-touch timeline.

  ![Conversion log with an expanded journey](docs/conversions.png)

- **Seeded dataset generator** (`scripts/generate-data.ts`): a mulberry32 PRNG with a fixed seed produces 12 campaigns across Search, Social, Native, Video, and Email, 30 days of daily stats, and the 3,624-conversion journey log.
- **Attribution engine** (`src/lib/attribution.ts`) with tests (`src/lib/attribution.test.ts`): per-touch weight vectors that sum to 1, conservation of conversions and revenue across models, correct first/last-touch selection, time-decay half-life behavior, and the instructive channel spread verified against the committed dataset.

## Why attribution models disagree (plain language)

A conversion rarely comes from a single ad. A typical journey in this dataset looks like:

> Native ad (day 1) → Social retargeting (day 4) → Search brand click (day 8) → conversion

Every attribution model answers the same question — *who gets credit?* — with a different rule:

- **Last click** gives all credit to the touch that closed (Search above). This is what most trackers and ad platforms default to, because it needs no journey data. It systematically rewards channels that harvest existing demand.
- **First click** gives all credit to the touch that opened the journey (Native above). It rewards channels that create demand and ignores everything that happened after.
- **Linear** splits credit equally across all touches. Simple, and a reasonable default when you do not know better.
- **Time decay** splits credit with more weight on recent touches (here, credit halves every 7 days of distance from the conversion). It sits between linear and last click.

In this dataset, Native and Social open most journeys but rarely close them, while Search and Email close journeys other channels started. So Native closes only 708 conversions under last click but gets credit for 1,237 under first click — a 75% swing on the same conversion set. A media buyer who only looks at last click would cut the channel that fills the top of their funnel — and see their "efficient" closer channels quietly starve a few weeks later. That is the story the comparison screen makes visible.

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
| Profit | Revenue − cost |
| ROI | (Revenue − cost) / cost |

Conversions in tracker tables are counted last-click (the tracker default); the Attribution screen is where the other models come in.

## Design decisions

- **Models are just weight vectors.** `touchWeights()` returns per-touch weights that sum to exactly 1; the four models differ only in that rule. Conservation is therefore an invariant, not a hope — totals are identical across models by construction, and a test asserts it against the committed dataset.
- **The campaign tables and the journey log cannot disagree.** Campaign daily stats are aggregated from the conversion log (last-click) at generation time, so the tracker's native numbers and the attribution engine's input are the same data. A unit test enforces the agreement.
- **Deterministic dataset.** Every random draw comes from a mulberry32 PRNG with a fixed seed, so `npm run generate` is byte-identical and any change to the generator shows up as a reviewable diff of `dataset.json`.
- **Charts follow a fixed method**: categorical channel colors are assigned in a fixed slot order (never cycled) and validated against the dark surface — every slot ≥ 3.5:1 contrast, and adjacent pairs stay separated under protanopia, deuteranopia, and tritanopia simulation (worst pair ΔE00 ≈ 9). One axis per chart; a legend for every multi-series chart; tooltips enhance but never gate (every charted value is also in a table). The credit-shift view uses a diverging blue/red pair around a neutral zero, reserved for polarity.

## Limitations

- **All data is synthetic.** Generated by a seeded script with hand-tuned channel economics. Realistic in shape (CTRs 0.5–5%, CVRs 1–8%, plausible CPCs), but it proves UI and engine correctness, not media-buying results.
- **No real ingestion.** There are no postbacks, pixels, click IDs, or API integrations. A real tracker's hard parts — redirect latency, bot filtering, dedup, timezone alignment — are out of scope.
- **Four rule-based models only.** No position-based (U-shaped) model and no data-driven attribution; DDA needs volumes and counterfactuals a synthetic lab cannot honestly provide.
- **The dataset ships in the bundle** (1.4 MB JSON), so the production build is one ~2 MB JS chunk (~300 kB gzipped). Fine for a lab, not how you would ship production.
- **Dark theme only**, and primarily tested in Chromium at desktop widths. Tables scroll horizontally on narrow screens rather than reflowing.
- Journey timestamps and stats are UTC.

## License

MIT — see [LICENSE](LICENSE).
