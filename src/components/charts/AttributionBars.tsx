/**
 * The centerpiece grouped-bar view: per-channel credited conversions (or
 * revenue) under each attribution model, side by side. Channel identity keeps
 * its fixed validated hue; the tooltip reads out every channel at the hovered
 * model; the legend is always present (5 series).
 */

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BASELINE, CHANNEL_COLORS, GRID, TEXT_MUTED } from "../../lib/colors";
import { fmtCompact, fmtInt, fmtMoneyCompact } from "../../lib/format";
import type { AttributionResult, Model } from "../../lib/attribution";
import { MODEL_LABELS, MODELS } from "../../lib/attribution";
import { CHANNELS, type Channel } from "../../lib/types";
import { ChartFrame, LegendRow, TooltipCard } from "./ChartKit";

export type Measure = "conversions" | "revenue";

const AXIS_TICK = { fill: TEXT_MUTED, fontSize: 11 };

/** Round a tick step up to a clean 1 / 1.5 / 2 / 2.5 / 3 / 4 / 5 / 7.5 / 10 value. */
function niceStep(rough: number): number {
  const pow = Math.pow(10, Math.floor(Math.log10(Math.max(rough, 1))));
  for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10]) {
    if (m * pow >= rough) return m * pow;
  }
  return 10 * pow;
}

export function AttributionBars({
  results,
  measure,
}: {
  results: Record<Model, AttributionResult>;
  measure: Measure;
}) {
  const data = MODELS.map((model) => {
    const row: Record<string, number | string> = { model: MODEL_LABELS[model] };
    for (const ch of CHANNELS) {
      row[ch] = results[model].byChannel[ch]?.[measure] ?? 0;
    }
    return row;
  });

  const fmtAxis = measure === "revenue" ? fmtMoneyCompact : fmtCompact;
  const fmtValue = measure === "revenue" ? fmtMoneyCompact : (v: number) => fmtInt(v);

  // Clean, even axis ticks (0 → top in four steps).
  const maxVal = Math.max(
    1,
    ...data.map((row) => Math.max(...CHANNELS.map((ch) => Number(row[ch])))),
  );
  const step = niceStep(maxVal / 4);
  const ticks = [0, step, step * 2, step * 3, step * 4];

  return (
    <div>
      <LegendRow items={CHANNELS.map((ch) => ({ color: CHANNEL_COLORS[ch], label: ch }))} />
      <ChartFrame>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data} barGap={2} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis
              dataKey="model"
              tick={{ fill: "#c3c2b7", fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: BASELINE }}
            />
            <YAxis
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => fmtAxis(v)}
              width={56}
              domain={[0, step * 4]}
              ticks={ticks}
            />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.05)" }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <TooltipCard
                    title={String(label)}
                    rows={CHANNELS.map((ch) => ({
                      color: CHANNEL_COLORS[ch],
                      label: ch,
                      value: fmtValue(
                        Number(payload.find((p) => p.dataKey === ch)?.value ?? 0),
                      ),
                    }))}
                  />
                );
              }}
            />
            {CHANNELS.map((ch: Channel) => (
              <Bar
                key={ch}
                dataKey={ch}
                fill={CHANNEL_COLORS[ch]}
                barSize={16}
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>
    </div>
  );
}
