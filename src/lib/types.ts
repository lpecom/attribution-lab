/** Shared domain types for the tracker and the attribution engine. */

export type Channel = "Search" | "Social" | "Native" | "Video" | "Email";

export const CHANNELS: Channel[] = ["Search", "Social", "Native", "Video", "Email"];

export interface TrafficSource {
  id: string;
  name: string;
  channel: Channel;
}

export interface Offer {
  id: string;
  name: string;
  vertical: string;
  /** Nominal payout per conversion in USD (e-commerce offers vary around it). */
  payout: number;
}

export interface DailyStat {
  /** ISO date, e.g. "2026-06-19" */
  date: string;
  impressions: number;
  /** Ad clicks that landed on the page (tracker visits). */
  visits: number;
  /** Click-throughs from the landing page to the offer. */
  clicks: number;
  cost: number;
  /** Conversions counted last-click against this campaign (tracker default). */
  conversions: number;
  revenue: number;
}

export interface Campaign {
  id: string;
  name: string;
  channel: Channel;
  sourceId: string;
  offerId: string;
  daily: DailyStat[];
}

export type TouchType = "impression" | "click";

export interface Touchpoint {
  /** Unix epoch milliseconds. */
  ts: number;
  channel: Channel;
  campaignId: string;
  sourceId: string;
  type: TouchType;
}

export interface Conversion {
  id: string;
  /** Unix epoch milliseconds of the conversion event. */
  ts: number;
  /** Campaign of the last touch (how a last-click tracker logs it). */
  campaignId: string;
  sourceId: string;
  offerId: string;
  revenue: number;
  /** Ordered multi-touch journey; the last touchpoint is the converting one. */
  journey: Touchpoint[];
}

export interface Dataset {
  meta: {
    seed: number;
    start: string;
    end: string;
    days: number;
    note: string;
  };
  sources: TrafficSource[];
  offers: Offer[];
  campaigns: Campaign[];
  conversions: Conversion[];
}
