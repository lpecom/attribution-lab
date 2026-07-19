/**
 * Delta view: per-channel credit shift of a model relative to last click.
 * Polarity encoding — a diverging blue/red pair around a neutral zero line.
 * Channel identity is carried by the category tick text, and every bar has a
 * direct value label at its end (labels wear text tokens, not data colors).
 */

import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BASELINE, DELTA_NEGATIVE, DELTA_POSITIVE } from "../../lib/colors";
import { fmtInt, fmtMoneyCompact } from "../../lib/format";
import { ChartFrame, LegendRow, TooltipCard } from "./ChartKit";
import type { Measure } from "./AttributionBars";

export interface DeltaPoint {
  channel: string;
  delta: number;
}

export function DeltaBars({
  points,
  measure,
  comparedModelLabel,
}: {
  points: DeltaPoint[];
  measure: Measure;
  comparedModelLabel: string;
}) {
  const fmtValue = (v: number) =>
    measure === "revenue"
      ? `${v >= 0 ? "+" : "-"}${fmtMoneyCompact(Math.abs(v))}`
      : `${v >= 0 ? "+" : "-"}${fmtInt(Math.abs(v))}`;

  return (
    <div>
      <LegendRow
        items={[
          { color: DELTA_POSITIVE, label: `Gains credit under ${comparedModelLabel}` },
          { color: DELTA_NEGATIVE, label: "Loses credit" },
        ]}
      />
      <ChartFrame>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart
            data={points}
            layout="vertical"
            margin={{ top: 4, right: 56, bottom: 0, left: 8 }}
          >
            {/* Headroom on both ends so direct end-labels never clip. */}
            <XAxis
              type="number"
              hide
              domain={[
                (dataMin: number) => Math.min(dataMin, 0) * 1.35,
                (dataMax: number) => Math.max(dataMax, 0) * 1.15,
              ]}
            />
            <YAxis
              type="category"
              dataKey="channel"
              tick={{ fill: "#c3c2b7", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={64}
            />
            <ReferenceLine x={0} stroke={BASELINE} />
            <Tooltip
              cursor={{ fill: "rgba(255,255,255,0.05)" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0].payload as DeltaPoint;
                return (
                  <TooltipCard
                    title={`${p.channel} vs last click`}
                    rows={[
                      {
                        color: p.delta >= 0 ? DELTA_POSITIVE : DELTA_NEGATIVE,
                        label:
                          measure === "revenue" ? "revenue shift" : "conversions shift",
                        value: fmtValue(p.delta),
                      },
                    ]}
                  />
                );
              }}
            />
            <Bar dataKey="delta" barSize={14} isAnimationActive={false}>
              {points.map((p) => (
                <Cell
                  key={p.channel}
                  fill={p.delta >= 0 ? DELTA_POSITIVE : DELTA_NEGATIVE}
                  radius={
                    (p.delta >= 0
                      ? [0, 4, 4, 0]
                      : [4, 0, 0, 4]) as unknown as number
                  }
                />
              ))}
              <LabelList
                dataKey="delta"
                content={(props) => {
                  const { x, y, width, height, value } = props as {
                    x: number;
                    y: number;
                    width: number;
                    height: number;
                    value: number;
                  };
                  const positive = value >= 0;
                  // Robust to either rect convention for negative widths:
                  // the label always sits just past the bar's far end.
                  const leftEdge = Math.min(x, x + width);
                  const rightEdge = Math.max(x, x + width);
                  const tx = positive ? rightEdge + 6 : leftEdge - 6;
                  return (
                    <text
                      x={tx}
                      y={y + height / 2}
                      dy={4}
                      fontSize={11}
                      fill="#c3c2b7"
                      textAnchor={positive ? "start" : "end"}
                      className="tnum"
                    >
                      {fmtValue(value)}
                    </text>
                  );
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>
    </div>
  );
}
