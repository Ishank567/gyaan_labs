import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { prepare, settle } from "./helpers";

const axe = async (page: import("@playwright/test").Page) => {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).exclude("#orb").analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
};

test("today: daily verse switches language and the exam countdown takes a date", async ({ page }) => {
  await prepare(page);
  await page.goto("/");
  const verse = page.locator(".verse");
  await expect(verse.locator("[lang=sa]")).toBeVisible();
  await verse.getByRole("button", { name: "English" }).click();
  await expect(verse.getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true");
  await expect(verse.getByRole("link", { name: /Dharma Granth/ })).toHaveAttribute("href", /dharmagranth\.dev/);
  const d = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  await page.locator(".countdown input[type=date]").fill(d);
  await expect(page.locator(".cd-num")).toHaveText(/^(29|30)$/);
});

test("continue pill: offers the last notes page on Today, and can be dismissed", async ({ page }) => {
  await prepare(page);
  await page.goto("/notes/gs/polity");
  await expect(page.locator("main h1").first()).toBeVisible();
  await page.waitForFunction(() => !!localStorage.getItem("gyaan-continue"), null, { timeout: 5000 });
  await page.goto("/");
  const pill = page.getByRole("complementary", { name: "Pick up where you left off" });
  await expect(pill.getByRole("link", { name: /Continue/ })).toHaveAttribute("href", "/notes/gs/polity");
  await settle(page);
  await axe(page);
  await pill.getByRole("button", { name: "Dismiss continue" }).click();
  await expect(pill).toHaveCount(0);
});

test("revise: due questions are grouped into subject decks with flashcards", async ({ page }) => {
  await prepare(page);
  await page.addInitScript(() => {
    const due = "2020-01-01";
    const review = Object.fromEntries(["s1", "s2", "s9", "s15"].map((id) => [`q|${id}`, { b: 1, due, at: 1 }]));
    localStorage.setItem("gyaan-progress-v1", JSON.stringify({ review }));
  });
  await page.goto("/revise");
  await expect(page.getByRole("heading", { name: "4 cards due" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Quant", level: 3 })).toBeVisible();
  await settle(page);
  await axe(page);
  await page.getByRole("button", { name: "Review Quant, 2 due" }).click();
  await expect(page.getByRole("heading", { name: "Question 1 of 2" })).toBeVisible();
  await expect(page.locator(".flash-card")).toBeVisible();
});

test("more sheet: vibration feedback can be switched off", async ({ page, isMobile }) => {
  test.skip(!isMobile, "The More sheet is the phone layout");
  await prepare(page);
  await page.goto("/");
  await page.getByRole("button", { name: "More" }).click();
  const sw = page.getByRole("dialog", { name: "More" }).getByRole("switch", { name: /Vibration feedback/ });
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "false");
  expect(await page.evaluate(() => localStorage.getItem("gyaan-haptics"))).toBe("0");
});
