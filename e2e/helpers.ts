import type { Page } from "@playwright/test";

/** Skip the first-visit splash and tour, and block web fonts so tests do not depend on the network. */
export async function prepare(page: Page, { onboarded = true } = {}) {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  if (onboarded) await page.addInitScript(() => localStorage.setItem("gyaan-onboarded", "1"));
}

/** Wait until entrance animations (Motion uses the Web Animations API) have finished.
    Notes pages start theirs after hydration, so first wait for their script to mark the page ready. */
export async function settle(page: Page) {
  await page.waitForFunction(() => !document.querySelector('[id^="nb-"]:not([data-enhanced])'), null, { timeout: 10000 });
  await page.waitForFunction(() => document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getTiming().iterations !== Infinity).length === 0, null, { timeout: 5000 });
}

/** Go to a section the way a user would: phones reach some sections through the dock's "More" sheet. */
export async function openSection(page: Page, name: string) {
  const direct = page.getByRole("link", { name, exact: true });
  if (await direct.isVisible()) return direct.click();
  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("dialog", { name: "More" }).getByRole("link", { name, exact: true }).click();
}
