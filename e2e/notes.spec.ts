import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { prepare, settle } from "./helpers";

test("syllabus links to the notes, and marking a topic studied there ticks the syllabus", async ({ page }) => {
  await prepare(page);
  await page.goto("/");
  await page.getByRole("button", { name: "UPSC Prelims" }).click();
  await expect(page.getByRole("heading", { name: /Today's plan for UPSC Prelims/ })).toBeVisible();
  await page.goto("/syllabus");
  await page.getByRole("link", { name: "Notes on Fundamental Rights and Duties" }).click();
  await expect(page).toHaveURL(/\/notes\/gs\/polity#/);
  const topic = page.locator("article.n-topic", { has: page.getByRole("heading", { name: /Fundamental Rights/ }) }).first();
  await expect(topic).toBeVisible();
  await topic.getByRole("button", { name: /Mark as studied/ }).click();
  await expect(topic.getByRole("button", { name: /Studied/ })).toHaveAttribute("aria-pressed", "true");
  await page.goto("/syllabus");
  await expect(page.getByRole("checkbox", { name: "Fundamental Rights and Duties" })).toBeChecked();
});

test("notes home opens each set", async ({ page }) => {
  await prepare(page);
  await page.goto("/notes");
  await page.getByRole("link", { name: /EPW current affairs 2026/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("tab", { name: "GS2" })).toBeVisible();
});

test("EPW: tabs switch papers, flip cards and the self-test work", async ({ page }) => {
  await prepare(page);
  await page.goto("/notes/epw");
  await page.getByRole("tab", { name: "GS3" }).click();
  await expect(page.locator("#gs3")).toBeVisible();
  await expect(page.locator("#gs1")).toBeHidden();
  await page.getByRole("tab", { name: /Prelims/ }).click();
  const card = page.locator(".n-flip").first();
  await card.click();
  await expect(card).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("tab", { name: /test/i }).click();
  const q = page.locator(".n-q").first();
  await q.locator(".n-opt").first().click();
  await expect(q.locator(".n-why")).toBeVisible();
  await settle(page);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});

test("science: filter, search and the El Niño diagram", async ({ page }) => {
  await prepare(page);
  await page.goto("/notes/science");
  await page.getByRole("searchbox", { name: "Search the science notes" }).fill("CRISPR");
  await expect(page.locator('article.n-topic[data-id="crispr"]')).toBeVisible();
  await expect(page.locator('article.n-topic[data-id="enso"]')).toBeHidden();
  await page.getByRole("searchbox", { name: "Search the science notes" }).fill("zzzz-no-match");
  await expect(page.locator("#sci-none")).toBeVisible();
  await page.getByRole("searchbox", { name: "Search the science notes" }).fill("");
  const viz = page.locator('.n-viz[data-k="enso"]');
  await viz.getByRole("button", { name: "El Niño" }).click();
  await expect(viz.locator(".n-mon")).toHaveText("India: monsoon usually weaker");
  const fc = page.locator(".n-fc").first();
  await fc.click();
  await expect(fc).toHaveAttribute("aria-pressed", "true");
});

test("GS: recap, topic quiz, Mains frame and quick revision mode", async ({ page }) => {
  await prepare(page);
  await page.goto("/notes/gs/polity");
  const topic = page.locator("article#p4");
  await expect(topic.locator(".n-recap li")).toHaveCount(4);
  await expect(page.locator(".n-pyq li").first()).toBeVisible();
  await topic.locator("details.n-mains summary").click();
  await expect(topic.locator(".n-frame li").first()).toBeVisible();
  const tq = topic.locator(".n-tq .n-qq").first();
  await tq.locator('.n-qo[data-ok="0"]').first().click();
  await expect(tq.locator(".n-qo.n-wrong")).toHaveCount(1);
  await expect(tq.locator(".n-qe")).toBeVisible();
  await expect(topic.locator(".n-tq .n-qscore")).toContainText("0 of 1");

  await page.getByRole("button", { name: "Quick revision" }).click();
  await expect(page.locator("#nb-gs")).toHaveAttribute("data-rev", "1");
  await expect(topic.locator(".n-traps")).toBeVisible();
  await expect(topic.locator("details.n-mains")).toBeHidden();
  await expect(topic.locator(".n-tbody .n-vis").first()).toBeHidden();
  await page.getByRole("button", { name: "Larger text" }).click();
  await expect(page.locator("#nb-gs")).toHaveAttribute("data-size", "l");
  await page.reload();
  await expect(page.locator("#nb-gs")).toHaveAttribute("data-rev", "1");
  await expect(page.getByRole("button", { name: "Quick revision" })).toHaveAttribute("aria-pressed", "true");
  await settle(page);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("button", { name: "Full notes" }).click();
  await expect(topic.locator("details.n-mains")).toBeVisible();
});

test("GS: guided study runs four steps, schedules a review and ticks the topic", async ({ page }) => {
  await prepare(page);
  await page.goto("/notes/gs/gov");
  await expect(page.getByRole("heading", { level: 1, name: /Governance/ })).toBeVisible();
  const topic = page.locator("article#gv5");
  await topic.getByRole("button", { name: /Start guided study/ }).click();
  await expect(topic.getByRole("heading", { name: /Warm up/ })).toBeFocused();
  await topic.locator(".n-gq").first().locator(".n-qo").first().click();
  await expect(topic.locator(".n-gq").first().locator(".n-qe")).toBeVisible();
  await topic.getByRole("button", { name: /Skip to reading|Next: read/ }).click();
  await topic.getByRole("button", { name: "I have read it" }).click();
  await topic.getByRole("button", { name: /Point 1: tap to check/ }).click();
  await expect(topic.locator(".n-grecall li").first()).toContainText("PM-KISAN");
  await topic.getByRole("button", { name: "Next: rate yourself" }).click();
  await settle(page);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  await topic.getByRole("button", { name: /Good/ }).click();
  await expect(topic.getByText(/Next review tomorrow/)).toBeVisible();
  await expect(topic.getByRole("button", { name: /Studied/ })).toHaveAttribute("aria-pressed", "true");
  await page.goto("/notes");
  await expect(page.getByRole("heading", { name: "Due for review" })).toBeVisible();
  await expect(page.getByText("1 coming up", { exact: false })).toBeVisible();
});

test("GS: the infographic opens in a viewer and a subject quiz scores", async ({ page }) => {
  await prepare(page);
  await page.goto("/notes/gs");
  await page.locator("a.n-ig").first().click();
  const dlg = page.getByRole("dialog");
  await expect(dlg).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dlg).toBeHidden();
  await page.goto("/notes/gs/polity");
  const q = page.locator(".n-qq").first();
  await q.locator('.n-qo[data-ok="1"]').click();
  await expect(q.locator(".n-qo.n-right")).toHaveCount(1);
  await expect(page.locator(".n-qscore").first()).toContainText("1");
});

test("GS in-depth notes: opens from the topic card, checks score, cards flip, contents jump, and it passes axe", async ({ page }) => {
  await prepare(page);
  await page.goto("/notes/gs/polity");
  await page.locator("article#p4").getByRole("link", { name: /Read the in-depth notes/ }).click();
  await expect(page).toHaveURL(/\/notes\/gs\/polity\/p4\/?$/);
  await expect(page.getByRole("heading", { level: 1, name: "Fundamental Rights and Duties" })).toBeVisible();
  await expect(page.locator(".n-dsec .n-check")).toHaveCount(7);

  const ck = page.locator(".n-check").first();
  await ck.locator('.n-qo[data-ok="1"]').click();
  await expect(ck.locator(".n-qo.n-right")).toHaveCount(1);
  await expect(ck.locator(".n-qe")).toBeVisible();
  const card = page.locator("#cards .n-flip").first();
  await card.click();
  await expect(card).toHaveAttribute("aria-pressed", "true");

  // contents: a side list on wide screens, a collapsible list on phones
  const narrow = (page.viewportSize()?.width ?? 1280) <= 860;
  const toc = page.locator(narrow ? "details.n-dtocm" : "aside.n-dtoc");
  if (narrow) await toc.locator("summary").click();
  await toc.getByRole("link", { name: /Exam traps/ }).click();
  await expect(page).toHaveURL(/#traps$/);
  await expect(page.getByRole("heading", { name: "Exam traps" })).toBeInViewport();

  await page.getByRole("button", { name: "Quick revision" }).click();
  await expect(page.locator(".n-dbody").first()).toBeHidden();
  await expect(page.locator(".n-check").first()).toBeVisible();
  await settle(page);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("button", { name: "Full notes" }).click();
  await expect(page.locator(".n-dbody").first()).toBeVisible();
  await page.getByRole("link", { name: /Next topic/ }).click();
  await expect(page).toHaveURL(/\/notes\/gs\/polity\/p5\/?$/);
});
