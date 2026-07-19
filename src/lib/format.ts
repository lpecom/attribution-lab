/** Number and date formatting shared across tables, tiles, and tooltips. */

const int = new Intl.NumberFormat("en-US");
const money2 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const fmtInt = (n: number): string => int.format(Math.round(n));

export const fmtMoney = (n: number): string => money2.format(n);

export const fmtMoneyCompact = (n: number): string => {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 10_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(2)}K`;
  return `${sign}$${abs.toFixed(0)}`;
};

export const fmtCompact = (n: number): string => {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 10_000) return `${sign}${(abs / 1_000).toFixed(1)}K`;
  if (abs >= 1_000) return `${sign}${(abs / 1_000).toFixed(2)}K`;
  return `${sign}${int.format(Math.round(abs))}`;
};

export const fmtPct = (ratio: number, digits = 2): string =>
  `${(ratio * 100).toFixed(digits)}%`;

export const fmtSignedPct = (ratio: number, digits = 1): string =>
  `${ratio >= 0 ? "+" : ""}${(ratio * 100).toFixed(digits)}%`;

export const fmtDate = (iso: string): string => {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
};

export const fmtDateTime = (ms: number): string =>
  new Date(ms).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  });

/** Relative offset like "-6d 4h" between a touch and its conversion. */
export const fmtOffset = (touchTs: number, conversionTs: number): string => {
  const diffMin = Math.round((conversionTs - touchTs) / 60000);
  if (diffMin < 1) return "at conversion";
  const days = Math.floor(diffMin / 1440);
  const hours = Math.floor((diffMin % 1440) / 60);
  const mins = diffMin % 60;
  if (days > 0) return `-${days}d ${hours}h`;
  if (hours > 0) return `-${hours}h ${mins}m`;
  return `-${mins}m`;
};
