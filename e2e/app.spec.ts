import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { openSection, prepare, settle } from "./helpers";

const PAGES = ["/", "/syllabus", "/practice", "/mock", "/affairs", "/saved", "/about", "/login", "/privacy", "/notes", "/notes/gs", "/notes/gs/polity", "/notes/gs/geography", "/notes/epw", "/notes/science", "/daily", "/revise", "/analysis", "/search", "/search?q=rights", "/progress"];

test.describe("every page", () => {
  for (const path of PAGES) {
    test(`${path} renders, has no a11y violations and no sideways scroll`, async ({ page }) => {
      await prepare(page);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(path);
      await expect(page.locator("main h1").first()).toBeVisible();
      await settle(page);
      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).exclude("#orb").analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
      /* Compare with the device width: a phone browser widens its layout viewport to fit content that overflows */
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width).toBeLessThanOrEqual(page.viewportSize()!.width);
      expect(errors).toEqual([]);
    });
  }
});

test("first visit shows the splash and tour, then never again", async ({ page }) => {
  await prepare(page, { onboarded: false });
  await page.goto("/");
  await expect(page.getByRole("dialog", { name: "Know exactly what to study" })).toBeVisible({ timeout: 5000 });
  const axe = await new AxeBuilder({ page }).include(".onboard").analyze();
  expect(axe.violations).toEqual([]);
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Start studying" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await page.waitForTimeout(800);
  await expect(page.locator(".splash, .onboard")).toHaveCount(0);
});

test("practice: answer, see the solution, save for revision", async ({ page }) => {
  await prepare(page);
  await page.goto("/practice?topic=Percentage");
  await expect(page.getByText("A shirt's price is raised by 20%")).toBeVisible();
  await page.getByRole("button", { name: /Option C: 4% decrease/ }).click();
  await expect(page.locator(".exp")).toContainText("Correct.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("button", { name: "Saved", exact: true })).toHaveAttribute("aria-pressed", "true");
  await openSection(page, "Saved");
  await expect(page.getByRole("heading", { name: "Saved for revision" })).toBeVisible();
  await expect(page.getByText("Answer: 4% decrease")).toBeVisible();
});

test("syllabus: ticking a topic updates coverage on Today", async ({ page }) => {
  await prepare(page);
  await page.goto("/syllabus");
  await page.getByRole("checkbox", { name: "Number and letter series" }).check();
  await page.getByRole("link", { name: "Today" }).click();
  await expect(page.getByText("Syllabus covered (1/")).toBeVisible();
});

test("mock: take a test, submit, review solutions, then drill mistakes", async ({ page }) => {
  await prepare(page);
  await page.goto("/mock");
  await page.getByRole("link", { name: "Start SSC CGL Sectional: Quant" }).click();
  await page.getByRole("button", { name: "Start test" }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await page.getByRole("button", { name: /Option A/ }).click(); // Q1: wrong (answer is C)
  await page.getByRole("button", { name: "Save & next" }).click();
  await page.getByRole("button", { name: /Option C/ }).click();
  await page.getByRole("button", { name: "Submit test" }).click();
  await page.getByRole("button", { name: "Yes, submit" }).click();
  await expect(page.getByRole("heading", { name: "SSC CGL Sectional: Quant" })).toBeVisible();
  await expect(page.getByText(/[1-2] wrong/)).toBeVisible();
  await expect(page.locator(".exp")).toContainText("Answer: C");
  await page.getByRole("button", { name: "Back to mock tests" }).click();
  await expect(page.getByText("Past attempts")).toBeVisible();
  await page.goto("/saved");
  await page.getByRole("link", { name: /Drill \d+ question/ }).click();
  await expect(page.getByRole("heading", { name: "Revision drill" })).toBeVisible();
});

test("exam switch changes content and remembers the choice", async ({ page }) => {
  await prepare(page);
  await page.goto("/");
  await page.getByRole("button", { name: "UPSC Prelims" }).click();
  await expect(page.getByRole("heading", { name: /Today's plan for UPSC Prelims/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "UPSC Prelims" })).toHaveAttribute("aria-pressed", "true");
});

test("SEO basics", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /admin");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/syllabus");
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === "maskable")).toBe(true);
});

test("daily quiz: ten questions, then the streak and missed questions go to revision", async ({ page }) => {
  await prepare(page);
  await page.goto("/daily");
  await page.getByRole("button", { name: "Start today's quiz" }).click();
  for (let i = 0; i < 10; i++) {
    await expect(page.getByRole("heading", { name: `Question ${i + 1} of 10` })).toBeVisible();
    // Always pick option A: some will be wrong, which is what revision needs.
    await page.getByRole("button", { name: /^Option A:/ }).first().click();
    await page.getByRole("button", { name: i < 9 ? "Next question" : "See result" }).click();
  }
  await expect(page.getByText("Done for today")).toBeVisible();
  const missed = await page.locator(".st-results .no").count();
  await page.getByRole("link", { name: "Back to today" }).click();
  await expect(page.getByText(/Done today: \d+\/10/)).toBeVisible();
  await expect(page.getByText("1-day streak")).toBeVisible();
  // Missed questions are due tomorrow, not today.
  await page.goto("/revise");
  await expect(page.getByText("Nothing due today")).toBeVisible();
  if (missed) await expect(page.locator(".stat b").nth(1)).toHaveText(String(missed));
});

test("mock: result shows the analysis, tags a mistake and retries wrong answers only", async ({ page }) => {
  await prepare(page);
  await page.goto("/mock/ssc-m2");
  await page.getByRole("button", { name: "Start test" }).click();
  for (let i = 0; i < 8; i++) {
    await page.locator("#hall-q + .opts .opt").first().click();
    if (i < 7) await page.getByRole("button", { name: "Save & next" }).click();
  }
  await page.getByRole("button", { name: "Submit test" }).click();
  await page.getByRole("button", { name: "Yes, submit" }).click();
  await expect(page.getByRole("heading", { name: "Analysis" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Seconds spent on each question" })).toBeVisible();
  const retry = page.getByRole("button", { name: /Retry wrong only/ });
  if (await retry.count()) {
    await page.getByRole("button", { name: "Silly mistake" }).first().click();
    await expect(page.getByText(/1 silly/)).toBeVisible();
    await retry.click();
    await expect(page.getByRole("heading", { name: /wrong only/ })).toBeVisible();
  }
  await page.goto("/analysis");
  await expect(page.getByRole("combobox", { name: "Attempt" })).toBeVisible();
});

test("search finds notes and questions", async ({ page }) => {
  await prepare(page);
  await page.goto("/search");
  await page.getByRole("searchbox", { name: "Search" }).fill("fundamental rights");
  await expect(page.locator(".st-hits li").first()).toBeVisible();
  await page.getByRole("button", { name: /^Notes \(\d+\)/ }).click();
  await expect(page.locator(".st-hits .pill").first()).toHaveText("Notes");
});
