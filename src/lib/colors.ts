/**
 * Chart color assignments. Categorical hues are assigned to channels in a
 * fixed slot order (never cycled) and validated for CVD separation and
 * contrast against the dark chart surface — see the README design notes.
 */

import type { Channel } from "./types";

export const CHANNEL_COLORS: Record<Channel, string> = {
  Search: "#3987e5", // slot 1 blue
  Social: "#008300", // slot 2 green
  Native: "#d55181", // slot 3 magenta
  Video: "#c98500", // slot 4 yellow
  Email: "#199e70", // slot 5 aqua
};

/** Measure series, deliberately distinct from the five channel slots. */
export const REVENUE_COLOR = "#9085e9";
export const COST_COLOR = "#d95926";

/** Diverging pair for delta views: gains vs losses around a neutral zero. */
export const DELTA_POSITIVE = "#3987e5";
export const DELTA_NEGATIVE = "#e66767";

export const SURFACE = "#1a1a19";
export const GRID = "#2c2c2a";
export const BASELINE = "#383835";
export const TEXT_MUTED = "#898781";
