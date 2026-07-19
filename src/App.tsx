/**
 * App shell: sidebar navigation, topbar with the global date range and the
 * SYNTHETIC DATA badge, and screen routing (plain state, no router).
 */

import { useState } from "react";
import { Attribution } from "./screens/Attribution";
import { CampaignDetail } from "./screens/CampaignDetail";
import { Campaigns } from "./screens/Campaigns";
import { Conversions } from "./screens/Conversions";
import { Dashboard } from "./screens/Dashboard";
import { Offers } from "./screens/Offers";
import { Sources } from "./screens/Sources";
import { SegmentedControl, SyntheticBadge } from "./components/ui";
import { dataset, DEFAULT_RANGE, RANGE_PRESETS, type DateRange } from "./lib/data";
import { fmtDate } from "./lib/format";

type ScreenId =
  | "dashboard"
  | "campaigns"
  | "sources"
  | "offers"
  | "conversions"
  | "attribution";

const NAV: { id: ScreenId; label: string; icon: string }[] = [
  { id: "dashboard", label: "Dashboard", icon: "M3 13h4v8H3zM10 7h4v14h-4zM17 3h4v18h-4z" },
  { id: "campaigns", label: "Campaigns", icon: "M4 5h16M4 12h16M4 19h10" },
  { id: "sources", label: "Traffic sources", icon: "M12 3v6m0 0-4 4m4-4 4 4M5 21h14" },
  { id: "offers", label: "Offers", icon: "M20 12l-8 8-8-8 8-8 8 8z" },
  { id: "conversions", label: "Conversions", icon: "M4 12l5 5L20 6" },
  { id: "attribution", label: "Attribution", icon: "M4 19V5m0 14h16M8 15l4-6 4 3 4-7" },
];

export default function App() {
  const [screen, setScreen] = useState<ScreenId>("dashboard");
  const [range, setRange] = useState<DateRange>(DEFAULT_RANGE);
  const [campaignId, setCampaignId] = useState<string | null>(null);
  const [sourceFilter, setSourceFilter] = useState<string | null>(null);

  const openCampaign = (id: string) => {
    setCampaignId(id);
    setScreen("campaigns");
  };

  const openSource = (id: string) => {
    setSourceFilter(id);
    setCampaignId(null);
    setScreen("campaigns");
  };

  const navigate = (id: ScreenId) => {
    setScreen(id);
    setCampaignId(null);
    if (id !== "campaigns") setSourceFilter(null);
  };

  return (
    <div className="flex min-h-full">
      <aside className="hidden w-52 shrink-0 flex-col border-r border-[var(--border)] bg-surface md:flex">
        <div className="flex items-center gap-2 px-4 py-4">
          <span
            aria-hidden
            className="flex h-7 w-7 items-center justify-center rounded-md bg-[color:var(--ch-search)]/15"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 19V5m0 14h16M8 15l4-6 4 3 4-7"
                stroke="var(--ch-search)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <div>
            <div className="text-sm font-semibold leading-tight text-ink">Attribution Lab</div>
            <div className="text-[11px] text-ink-3">campaign tracker</div>
          </div>
        </div>
        <nav className="mt-2 flex-1 space-y-0.5 px-2">
          {NAV.map((item) => {
            const active =
              screen === item.id || (item.id === "campaigns" && campaignId !== null);
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                aria-current={active ? "page" : undefined}
                className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] ${
                  active
                    ? "bg-raised font-medium text-ink"
                    : "text-ink-2 hover:bg-[var(--hover-wash)] hover:text-ink"
                }`}
              >
                <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none">
                  <path
                    d={item.icon}
                    stroke={active ? "var(--text-primary)" : "var(--text-muted)"}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="border-t border-[var(--border)] px-4 py-3 text-[11px] leading-relaxed text-ink-3">
          Front-end lab project.
          <br />
          Seeded dataset, no backend.
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 border-b border-[var(--border)] bg-page/90 backdrop-blur">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3">
            <h1 className="mr-auto text-sm font-semibold capitalize text-ink">
              {campaignId ? "Campaign drill-down" : NAV.find((n) => n.id === screen)?.label}
            </h1>
            <span className="tnum hidden text-xs text-ink-3 sm:inline">
              {fmtDate(range.from)} to {fmtDate(range.to)}, {dataset.meta.end.slice(0, 4)}
            </span>
            <SegmentedControl
              ariaLabel="Date range"
              options={RANGE_PRESETS.map((p) => ({ value: p.label, label: p.label }))}
              value={range.label}
              onChange={(label) =>
                setRange(RANGE_PRESETS.find((p) => p.label === label) ?? DEFAULT_RANGE)
              }
            />
            <SyntheticBadge />
          </div>
        </header>

        <main className="px-4 py-4">
          {screen === "dashboard" && (
            <Dashboard range={range} onOpenCampaign={openCampaign} />
          )}
          {screen === "campaigns" &&
            (campaignId ? (
              <CampaignDetail
                campaignId={campaignId}
                range={range}
                onBack={() => setCampaignId(null)}
              />
            ) : (
              <Campaigns
                range={range}
                sourceFilter={sourceFilter}
                onClearSourceFilter={() => setSourceFilter(null)}
                onOpenCampaign={openCampaign}
              />
            ))}
          {screen === "sources" && <Sources range={range} onOpenSource={openSource} />}
          {screen === "offers" && <Offers range={range} />}
          {screen === "conversions" && <Conversions range={range} />}
          {screen === "attribution" && <Attribution range={range} />}
        </main>
      </div>
    </div>
  );
}
