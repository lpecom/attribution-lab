/**
 * Capture README screenshots against a running dev server.
 * Usage: npm run dev (in one terminal), then: npx tsx scripts/screenshot.ts
 */

import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:5199";

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });

  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(String(err)));

  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.screenshot({ path: "docs/dashboard.png" });

  await page.getByRole("button", { name: "Attribution" }).click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: "docs/attribution.png", fullPage: true });

  await page.getByRole("button", { name: "Campaigns" }).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: "docs/campaigns.png" });

  await page.getByRole("button", { name: "Conversions", exact: true }).click();
  await page.waitForTimeout(400);
  // Expand the first multi-touch journey in the log.
  const rows = page.locator("tbody tr");
  const count = await rows.count();
  for (let i = 0; i < count; i++) {
    const touches = await rows.nth(i).locator("td").nth(6).innerText();
    if (parseInt(touches, 10) > 2) {
      await rows.nth(i).click();
      break;
    }
  }
  await page.waitForTimeout(400);
  await page.screenshot({ path: "docs/conversions.png" });

  await browser.close();

  if (errors.length > 0) {
    console.error("Console errors captured:\n" + errors.join("\n"));
    process.exit(1);
  }
  console.log("Screenshots written to docs/ with no console errors.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
