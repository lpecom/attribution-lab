/**
 * Daily revenue vs cost lines. 2px strokes, no dots except the active point
 * (8px with a 2px surface ring), hairline solid grid, crosshair tooltip that
 * reads out both series at the hovered day.
 */

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BASELINE,
  COST_COLOR,
  GRID,
  REVENUE_COLOR,
  SURFACE,
  TEXT_MUTED,
} from "../../lib/colors";
import { fmtDate, fmtMoney, fmtMoneyCompact } from "../../lib/format";
import { ChartFrame, LegendRow, TooltipCard } from "./ChartKit";

export interface TrendPoint {
  date: string;
  revenue: number;
  cost: number;
}

const AXIS_TICK = { fill: TEXT_MUTED, fontSize: 11 };

export function TrendChart({ points }: { points: TrendPoint[] }) {
  return (
    <div>
      <LegendRow
        shape="line"
        items={[
          { color: REVENUE_COLOR, label: "Revenue" },
          { color: COST_COLOR, label: "Cost" },
        ]}
      />
      <ChartFrame>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis
              dataKey="date"
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={{ stroke: BASELINE }}
              tickFormatter={fmtDate}
              minTickGap={24}
            />
            <YAxis
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => fmtMoneyCompact(v)}
              width={56}
            />
            <Tooltip
              cursor={{ stroke: BASELINE, strokeWidth: 1 }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0].payload as TrendPoint;
                return (
                  <TooltipCard
                    title={fmtDate(String(label))}
                    rows={[
                      { color: REVENUE_COLOR, label: "Revenue", value: fmtMoney(p.revenue) },
                      { color: COST_COLOR, label: "Cost", value: fmtMoney(p.cost) },
                    ]}
                  />
                );
              }}
            />
            <Line
              type="monotone"
              dataKey="revenue"
              stroke={REVENUE_COLOR}
              strokeWidth={2}
              strokeLinecap="round"
              dot={false}
              activeDot={{ r: 4, stroke: SURFACE, strokeWidth: 2, fill: REVENUE_COLOR }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="cost"
              stroke={COST_COLOR}
              strokeWidth={2}
              strokeLinecap="round"
              dot={false}
              activeDot={{ r: 4, stroke: SURFACE, strokeWidth: 2, fill: COST_COLOR }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartFrame>
    </div>
  );
}
