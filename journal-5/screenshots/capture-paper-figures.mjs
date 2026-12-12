#!/usr/bin/env node
/**
 * Captures the interface figures of the paper (journal-5/figures/ui/*.png) with Playwright.
 *
 * Every figure is sized for print: an element is captured at the CSS width that, at the
 * width it is given in the paper, renders the interface's 13-14px text at about 7-8pt
 * (paper text width: 158mm; 0.49\linewidth is about 77mm). Captures use a device scale
 * factor of 3, so text stays sharp at that size. Interface chrome that is not part of
 * the figure (export buttons, navigation hints, close buttons) is hidden; nothing in
 * the results is altered, and each capture checks the values reported in the paper.
 *
 * Usage (repository root):  node journal-5/screenshots/capture-paper-figures.mjs [--only=<name>]
 * Environment: KLIQUEASP_BASE_URL (capture a deployed instance), PLAYWRIGHT_CHROME or
 * CHROME_PATH (browser executable), PAPER_SCREENSHOT_SCALE (default 3).
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "../..");
const outputDir = path.resolve(scriptDir, "../figures/ui");
const baseURL = (process.env.KLIQUEASP_BASE_URL || "http://127.0.0.1:4179").replace(/\/$/, "");
const scale = Number(process.env.PAPER_SCREENSHOT_SCALE || 3);
const executablePath = [
  process.env.PLAYWRIGHT_CHROME,
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
].filter(Boolean).find((candidate) => existsSync(candidate));

/** CSS widths of the captured elements, from their width in the paper. */
const WIDTH = {
  half: 440,  // 0.49\linewidth
  full: 860,  // \linewidth
  diagnosis: 520 // 0.62\linewidth
};

let viteProcess;
let browser;
const failures = [];
const log = (message) => console.log(`[paper-screenshots] ${message}`);

// ---------------------------------------------------------------------------------------
// Page setup
// ---------------------------------------------------------------------------------------

async function ensureLocalServer() {
  if (process.env.KLIQUEASP_BASE_URL) return;
  const viteEntry = path.join(root, "node_modules", "vite", "bin", "vite.js");
  viteProcess = spawn(process.execPath, [viteEntry, "dev", "--host", "127.0.0.1", "--port", "4179", "--strictPort"], {
    cwd: root,
    stdio: "inherit",
    windowsHide: true
  });
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (viteProcess.exitCode !== null) throw new Error(`Vite exited with code ${viteProcess.exitCode}.`);
    try {
      if ((await fetch(`${baseURL}/Sandbox/`)).status < 500) return;
    } catch {
      // The server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`Vite did not become available at ${baseURL}.`);
}

/** CSS applied to every page: no motion, no caret, no workspace notices over the figure. */
const BASE_CSS = `
  *, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; caret-color: transparent !important; }
  .graph-data-diagnostics, .history-panel, .timeline-container, .graph-visualization-note,
  .graph-capabilities, .scene-container .scene-nav-info { display: none !important; }
`;

/** CSS for element crops: drop controls that only act on the screen. */
const CROP_CSS = `
  .result-actions, .csv-button, button[aria-label*="CSV"], .chart-view-toggle,
  .panel-header-actions, button[aria-label^="Close"], button[aria-label*="Collapse"] { display: none !important; }
`;

async function newPage(viewport) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: scale, locale: "en-US", timezoneId: "Europe/Rome" });
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  page.on("pageerror", (error) => failures.push(error.message));
  return { context, page };
}

async function openExample(page, exampleId, title) {
  await page.goto(`${baseURL}/Sandbox/?start=example&example=${encodeURIComponent(exampleId)}`, { waitUntil: "networkidle", timeout: 90_000 });
  await page.locator(".toolbar").waitFor({ state: "visible" });
  await page.waitForFunction((name) => document.body.innerText.includes(name), title, { timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
  // The graph check opens as a modal when an example has data warnings (the running example
  // maps groups only for a and c); the figures show the workspace, so close it first.
  const graphCheck = page.locator(".graph-check-backdrop");
  if (await graphCheck.isVisible()) {
    await graphCheck.locator("button", { hasText: "Dismiss" }).click();
    await graphCheck.waitFor({ state: "hidden" });
  }
  await page.addStyleTag({ content: BASE_CSS });
  await page.waitForTimeout(800);
}

async function openAnalysisMenu(page) {
  await page.locator('summary[aria-labelledby="analysis-menu-label"]').click();
  return page.getByRole("group", { name: "Choose an analysis" });
}

async function openStructural(page) {
  const menu = await openAnalysisMenu(page);
  await menu.getByRole("button", { name: "Structural analysis…", exact: true }).click();
  const panel = page.locator(".structural-panel");
  await panel.waitFor({ state: "visible" });
  return panel;
}

async function viewAction(page, name) {
  await page.locator("summary").filter({ hasText: /^View/ }).first().click();
  await page.getByRole("button", { name, exact: true }).first().click();
  await page.waitForTimeout(400);
}

async function filterToPeople(page, groupName = "", { excludeIsolates = false } = {}) {
  await page.locator(".projection-action").click();
  const person = page.locator(".type-filter-option").filter({ hasText: "person" }).locator('input[type="checkbox"]');
  if (!(await person.isChecked())) await person.check();
  if (groupName) {
    const group = page.locator(".group-filter-list label").filter({ hasText: groupName }).locator('input[type="checkbox"]');
    if (!(await group.isChecked())) await group.check();
  }
  if (excludeIsolates) {
    const exclude = page.locator(".filter-card label").filter({ hasText: "Exclude isolated nodes" }).locator('input[type="checkbox"]');
    if (!(await exclude.isChecked())) await exclude.check();
  }
  await page.locator(".projection-action").click();
  await page.waitForTimeout(400);
}

async function editGraphConfig(page, update) {
  if (!(await page.locator(".json-editor-panel").isVisible().catch(() => false))) {
    await page.getByRole("button", { name: "Data", exact: true }).click();
  }
  const configField = page.getByRole("textbox", { name: "JSON configuration" });
  const config = JSON.parse(await configField.inputValue());
  update(config);
  await configField.fill(JSON.stringify(config, null, 2));
  await page.getByRole("button", { name: "Apply graph", exact: true }).click();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.waitForTimeout(500);
}

/**
 * Takes a floating analysis panel out of its overlay position, gives it the print width
 * and lets it grow to its full height, so the whole result is captured without scrolling.
 */
async function layoutForCrop(page, panelSelector, cssWidth) {
  await page.addStyleTag({ content: `
    ${CROP_CSS}
    .toolbar, .graph-status-bar, .scene-container, .graph { visibility: hidden !important; }
    ${panelSelector} { visibility: visible !important; position: static !important; inset: auto !important;
      width: ${cssWidth}px !important; max-width: none !important; max-height: none !important;
      overflow: visible !important; margin: 0 !important; box-shadow: none !important; transform: none !important; }
    ${panelSelector} * { visibility: visible; }
    body, html { overflow: visible !important; height: auto !important; }
  ` });
  await page.waitForTimeout(300);
}

async function hideElements(locator) {
  const count = await locator.count();
  for (let index = 0; index < count; index += 1) {
    await locator.nth(index).evaluate((element) => { element.style.setProperty("display", "none", "important"); });
  }
}

async function save(locator, filename) {
  const destination = path.join(outputDir, filename);
  await locator.scrollIntoViewIfNeeded();
  await locator.screenshot({ path: destination, animations: "disabled", caret: "hide" });
  log(`saved ${path.relative(root, destination)}`);
}

async function expectText(locator, pattern, what) {
  const text = await locator.innerText();
  if (!pattern.test(text)) throw new Error(`${what}: expected ${pattern}, got: ${text.slice(0, 600).replace(/\s+/g, " ")}`);
}

// ---------------------------------------------------------------------------------------
// Section 3, fig:running-system (a): the workspace after the maximum-clique task
// ---------------------------------------------------------------------------------------

async function captureRunningSystem() {
  log("running example: workspace and maximum cliques");
  // Full text width: a compact viewport keeps the panel text at about 6.5pt in print.
  const { context, page } = await newPage({ width: 1060, height: 600 });
  await openExample(page, "running-example", "Running example");
  const menu = await openAnalysisMenu(page);
  await menu.getByRole("button", { name: "Maximal cliques", exact: true }).click();
  const panel = page.locator(".solver-panel");
  await panel.getByText("Maximum cliques", { exact: true }).waitFor({ state: "visible", timeout: 60_000 });
  const maximumOnly = panel.getByRole("checkbox", { name: "Show only maximum cliques" });
  if (!(await maximumOnly.isChecked())) await maximumOnly.check();
  await panel.getByRole("button", { name: /a, c, u/ }).waitFor({ state: "visible" });
  await panel.getByRole("button", { name: /a, b, c/ }).first().click();
  await expectText(panel, /Maximum size\s+3 nodes/, "running-example maximum clique size");
  await page.addStyleTag({ content: `
    .solver-panel section[aria-labelledby="clique-configure-heading"], .solver-panel .clique-explanation,
    .solver-panel .chart-block, .solver-panel .method-details, .solver-panel .selected-analysis,
    .solver-panel .go-further, .solver-panel details:has(> summary:only-child) { display: none !important; }
    .solver-panel { width: 500px !important; max-width: none !important; max-height: calc(100vh - 96px) !important; }
  ` });
  // Drop the "go further" box and the chart blocks, which repeat the list of results.
  await hideElements(panel.locator("section, div").filter({ has: page.getByText(/^Go further$/i) }).filter({ hasNot: page.locator(".results, [role=list]") }));
  await hideElements(panel.locator("details").filter({ has: page.locator("summary", { hasText: "Method and how to read the result" }) }));
  await page.waitForTimeout(300);
  await viewAction(page, "Fit to network");
  await page.waitForTimeout(700);
  await viewAction(page, "Zoom out");
  await page.mouse.move(5, 590);
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(outputDir, "running-system.png"), animations: "disabled", caret: "hide" });
  log("saved journal-5/figures/ui/running-system.png");
  await context.close();
}

// ---------------------------------------------------------------------------------------
// Section 6, fig:witness: s-plex witness and completion, k-core why-not
// ---------------------------------------------------------------------------------------

async function captureKplexCompletion() {
  log("running example: 3-plex witness and its completion to a 2-plex");
  const { context, page } = await newPage({ width: 1280, height: 1000 });
  await openExample(page, "running-example", "Running example");
  await filterToPeople(page);
  const panel = await openStructural(page);
  await panel.locator("select").first().selectOption("kPlex");
  await panel.getByLabel("s", { exact: true }).fill("3");
  await panel.locator("details.optional-task-options summary").click();
  await panel.getByRole("checkbox", { name: "All optima (may take a long time)" }).check();
  await panel.getByRole("button", { name: "Run maximum-cardinality s-plex", exact: true }).click();
  const witness = panel.getByRole("button", { name: /a, b, c, d/ });
  await witness.waitFor({ state: "visible", timeout: 60_000 });
  await witness.click();
  const explanation = panel.locator(".kplex-explanation");
  await explanation.getByText("b — d", { exact: true }).waitFor({ state: "visible" });
  const completion = explanation.locator("details.kplex-counterfactual");
  await completion.locator("summary").click();
  await completion.locator('input[type="number"]').fill("2");
  await completion.getByRole("button", { name: "Compute minimum completion", exact: true }).click();
  await completion.getByText("ID x1", { exact: false }).waitFor({ state: "visible", timeout: 60_000 });
  await expectText(completion, /total cost 1/, "s-plex completion cost");
  await expectText(completion, /Optimum proven/, "s-plex completion status");
  await layoutForCrop(page, ".structural-panel", WIDTH.half);
  // The figure shows the witness, the question and the proven answer: the input hints, the
  // already-set option and the highlight button repeat what the caption states.
  await page.addStyleTag({ content: `
    .kplex-explanation { padding: 10px 12px 12px !important; border-radius: 8px; }
    .kplex-counterfactual .counterfactual-content > small, .kplex-counterfactual .checkbox-label,
    .kplex-counterfactual .counterfactual-proposal button { display: none !important; }
  ` });
  await save(explanation, "witness-kplex-completion.png");
  await context.close();
}

async function captureKcoreWhyNot() {
  log("running example: k-core why-not certificate");
  const { context, page } = await newPage({ width: 1280, height: 1000 });
  await openExample(page, "running-example", "Running example");
  await filterToPeople(page);
  const panel = await openStructural(page);
  await panel.locator("select").first().selectOption("kCore");
  await panel.getByLabel("k", { exact: true }).fill("2");
  await panel.locator("details.optional-task-options summary").click();
  await panel.getByRole("checkbox", { name: "Show why nodes are removed" }).check();
  await panel.getByRole("button", { name: "Run k-core", exact: true }).click();
  const core = panel.getByRole("button", { name: /a, b, c/ });
  await core.waitFor({ state: "visible", timeout: 60_000 });
  await core.click();
  const peeling = panel.locator(".kcore-peeling");
  await peeling.getByText(/Round 1: d/).waitFor({ state: "visible" });
  await expectText(peeling, /Active neighbor a/, "k-core supporting neighbour");
  await layoutForCrop(page, ".structural-panel", WIDTH.half);
  // The whole selected result: the 2-core, the degree certificate of its members and the
  // peeling certificate of the excluded node d. The counterfactual entry stays closed and is hidden.
  const result = panel.locator("li.result-item.selected").first();
  await hideElements(result.locator("details").filter({ has: page.locator("summary", { hasText: /Counterfactual/ }) }));
  await page.addStyleTag({ content: `.structural-panel li.result-item.selected { padding: 10px 12px 12px !important; }` });
  await save(result, "witness-kcore-why-not.png");
  await context.close();
}

// ---------------------------------------------------------------------------------------
// Section 7, fig:ui: the Psychology KG (person projection, Psicologia group)
// ---------------------------------------------------------------------------------------

async function openPsychology(page) {
  await page.goto(`${baseURL}/Sandbox/?start=data`, { waitUntil: "networkidle", timeout: 90_000 });
  await page.getByRole("textbox", { name: "JSON configuration" }).waitFor({ state: "visible" });
  const labels = page.locator("label.file-button");
  await labels.filter({ hasText: "Load JSON dataset" }).locator('input[type="file"]').setInputFiles(path.join(root, "src/lib/kliqueasp/data/my-dataset.json"));
  await labels.filter({ hasText: "Load configuration" }).locator('input[type="file"]').setInputFiles(path.join(root, "src/lib/kliqueasp/config/graph.config.json"));
  await page.getByRole("button", { name: "Apply graph", exact: true }).click();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: BASE_CSS });
  await page.waitForTimeout(1000);
  await filterToPeople(page, "Psicologia");
  const menu = await openAnalysisMenu(page);
  await menu.getByRole("button", { name: "Maximal cliques", exact: true }).click();
  const panel = page.locator(".solver-panel");
  await panel.getByText("Maximum cliques", { exact: true }).waitFor({ state: "visible", timeout: 120_000 });
  const maximumOnly = panel.getByRole("checkbox", { name: "Show only maximum cliques" });
  if (!(await maximumOnly.isChecked())) await maximumOnly.check();
  await expectText(panel, /Maximum size\s+4 nodes/, "Psychology maximum clique size");
  await expectText(panel, /Maximum cliques\s+2\b/, "Psychology number of maximum cliques");
  // Select the Berlin clique (the row that lists Max Wertheimer) to highlight it in the view.
  await panel.locator("button.clique-item").filter({ hasText: "Max Wertheimer" }).first().click();
  await page.waitForTimeout(500);
  return panel;
}

async function capturePsychologyProjection() {
  log("Psychology KG: person projection with the highlighted maximum clique");
  // The view is framed on the highlighted clique and cropped to 500x640 around it, the
  // proportions of the result panel beside it; at half text width the names print at ~7pt.
  const { context, page } = await newPage({ width: 1280, height: 1000 });
  const panel = await openPsychology(page);
  await panel.evaluate((element) => { element.style.setProperty("display", "none", "important"); });
  await viewAction(page, "Show labels");
  const search = page.locator('input[placeholder*="Node name or ID"]');
  await search.fill("max_wertheimer");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.waitForTimeout(1400);
  await page.locator(".info-panel").evaluate((element) => { element.style.setProperty("display", "none", "important"); }).catch(() => {});
  // The Search action frames the clique; PSY_ZOOM (positive: in, negative: out) adjusts it.
  const zoomSteps = Number(process.env.PSY_ZOOM ?? 0);
  for (let step = 1; step <= Math.abs(zoomSteps); step += 1) {
    await viewAction(page, zoomSteps > 0 ? "Zoom in" : "Zoom out");
  }
  // Keep the pointer off the canvas, so no hover label or ring is added to the view.
  await page.mouse.move(2, 998);
  await page.waitForTimeout(1200);
  await page.addStyleTag({ content: `.toolbar, .info-panel { display: none !important; } .graph-status-bar { top: 192px !important; left: 144px !important; }` });
  await page.waitForTimeout(800);
  await page.screenshot({
    path: path.join(outputDir, "psychology-person-projection.png"),
    clip: { x: 140, y: 180, width: 500, height: 640 },
    animations: "disabled",
    caret: "hide"
  });
  log("saved journal-5/figures/ui/psychology-person-projection.png");
  await context.close();
}

async function capturePsychologyResults() {
  log("Psychology KG: the result panel with both maximum cliques");
  const { context, page } = await newPage({ width: 1280, height: 1000 });
  const panel = await openPsychology(page);
  await panel.locator("summary").filter({ hasText: "Filter values" }).click();
  await page.addStyleTag({ content: `
    .solver-panel section[aria-labelledby="clique-configure-heading"], .solver-panel .selected-analysis,
    .solver-panel .method-details, .solver-panel .chart-block { display: none !important; }
  ` });
  // Slightly wider than the other half-width crops, so the four statistics fit on one row.
  await layoutForCrop(page, ".solver-panel", 500);
  // The expanded detail of the selected clique repeats its members; the two rows suffice.
  await page.addStyleTag({ content: `.solver-panel .clique-explanation { display: none !important; }` });
  await hideElements(panel.locator("details").filter({ has: page.locator("summary", { hasText: /Method and how to read/ }) }));
  await save(panel, "psychology-clique-results.png");
  await context.close();
}

// ---------------------------------------------------------------------------------------
// Section 8.3, fig:synthetic and fig:constraint-diagnosis
// ---------------------------------------------------------------------------------------

async function captureIntegrity() {
  log("synthetic KG: integrity report and minimum-cost repair");
  const { context, page } = await newPage({ width: 1280, height: 1000 });
  await openExample(page, "synthetic-graph", "Synthetic Graph");
  const menu = await openAnalysisMenu(page);
  await menu.getByRole("button", { name: /Integrity check and repair/ }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const panel = page.locator(".integrity-panel");
  await panel.waitFor({ state: "visible" });
  await panel.getByRole("button", { name: "Run check", exact: true }).click();
  await panel.getByText("Declared violations", { exact: true }).waitFor({ state: "visible", timeout: 60_000 });
  await expectText(panel, /Declared violations\s+2\b/, "synthetic violations");
  await panel.getByRole("button", { name: "Compute minimum proposal", exact: true }).click();
  await panel.getByText(/total cost 2/i).waitFor({ state: "visible", timeout: 60_000 });
  await page.keyboard.press("Escape");
  await page.addStyleTag({ content: `
    .integrity-panel > .panel-section[aria-labelledby="integrity-configure-heading"],
    .integrity-panel .method-details, .repair-proposal > .chart-block,
    .integrity-panel .bar-list-toolbar { display: none !important; }
    /* In print the constraint names must be readable in full, not cut by an ellipsis. */
    .integrity-panel .bar-row { grid-template-columns: minmax(120px, 52%) minmax(60px, 1fr) minmax(24px, auto) !important; }
    .integrity-panel .bar-label { white-space: normal !important; overflow: visible !important; }
  ` });
  const result = panel.locator('.panel-section[aria-labelledby="integrity-result-heading"]');
  const show = async (keep) => result.evaluate((section, keepClasses) => {
    for (const element of section.children) {
      const visible = keepClasses === null || keepClasses.some((name) => element.classList.contains(name));
      element.style.display = visible ? "" : "none";
    }
  }, keep);

  // (a, left) the summary: scope, status, counts and violations per constraint.
  await layoutForCrop(page, ".integrity-panel", WIDTH.half);
  await result.evaluate((section) => {
    for (const element of section.children) {
      if (element.matches(".repair-section, .results-heading, .results")) element.style.display = "none";
    }
  });
  await save(panel, "synthetic-integrity-summary.png");

  // (a, right) the two declared violations.
  await show(["section-heading", "results-heading", "results"]);
  await save(result, "synthetic-integrity-violations.png");

  // (a, below) the repair proposal, at full width.
  await page.addStyleTag({ content: `.integrity-panel { width: ${WIDTH.full}px !important; }` });
  await show(["repair-section"]);
  await hideElements(panel.getByRole("button", { name: "Highlight proposal", exact: true }));
  await save(panel.locator(".repair-proposal"), "synthetic-integrity-repair.png");
  await context.close();
}

async function loadSyntheticCohort(page) {
  const source = JSON.parse(readFileSync(path.join(root, "src/lib/kliqueasp/data/examples/synthetic-graph.json"), "utf8"));
  const nodes = source.nodes.filter((node) => /^person-00[1-9]$|^person-010$/.test(node.id));
  const ids = new Set(nodes.map((node) => node.id));
  const seen = new Set();
  const edges = source.edges.filter((edge) => ids.has(edge.source) && ids.has(edge.target)).flatMap((edge) => {
    const pair = [edge.source, edge.target].sort().join("\u0000");
    if (seen.has(pair)) return [];
    seen.add(pair);
    return [{ ...edge, weight: 1 }];
  });
  if (nodes.length !== 10 || edges.length !== 24) {
    throw new Error(`The cohort projection must contain 10 people and 24 adjacencies; got ${nodes.length} and ${edges.length}.`);
  }
  await page.getByRole("button", { name: "Data", exact: true }).click();
  await page.locator("label.file-button").filter({ hasText: "Load JSON dataset" }).locator('input[type="file"]').setInputFiles({
    name: "synthetic-cohort-01-ten-person-case.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ ...source, nodes, edges }))
  });
  await page.getByRole("button", { name: "Apply graph", exact: true }).click();
  await page.getByRole("button", { name: "Close", exact: true }).click();
}

async function captureSyntheticCommunity() {
  log("synthetic KG: optimal teams and the constraint diagnosis");
  const { context, page } = await newPage({ width: 1280, height: 1000 });
  await openExample(page, "synthetic-graph", "Synthetic Graph");
  await editGraphConfig(page, (config) => {
    config.graphAnalysis ??= {};
    config.graphAnalysis.communities = { ...(config.graphAnalysis.communities ?? {}), useEdgeWeights: true, mustLink: [], cannotLink: [], attributeBounds: [] };
    delete config.graphAnalysis.communities.diagnosisCosts;
  });
  await loadSyntheticCohort(page);
  await filterToPeople(page, "cohort-01", { excludeIsolates: true });

  // Step 3 of the use case: two optimal partitions with Q = 0.1866 (checked, not captured).
  let panel = await openStructural(page);
  await panel.locator("select").first().selectOption("communities");
  let counts = panel.locator('input[type="number"]');
  await counts.nth(0).fill("2");
  await counts.nth(1).fill("2");
  await panel.locator("details.optional-task-options summary").click();
  await panel.getByRole("checkbox", { name: /All optima/ }).check();
  await panel.getByRole("button", { name: "Run communities by modularity", exact: true }).click();
  await panel.locator(".community-partition").first().waitFor({ state: "visible", timeout: 120_000 });
  if (await panel.locator(".community-partition").count() !== 2) throw new Error("Expected two optimal partitions.");
  await expectText(panel, /0\.1866/, "cohort modularity");

  // Step 4: the incompatible requirements and their least-cost relaxation.
  await editGraphConfig(page, (config) => {
    Object.assign(config.graphAnalysis.communities, {
      mustLink: [["person-010", "person-002"], ["person-001", "person-010"]],
      cannotLink: [["person-001", "person-002"]],
      attributeBounds: [],
      diagnosisCosts: { mustLink: 2, cannotLink: 1, minimumCommunityCount: 3, maximumCommunityCount: 3 }
    });
  });
  await filterToPeople(page, "cohort-01");
  panel = await openStructural(page);
  await panel.locator("select").first().selectOption("communities");
  counts = panel.locator('input[type="number"]');
  await counts.nth(0).fill("3");
  await counts.nth(1).fill("3");
  await panel.locator("details.optional-task-options summary").click();
  await panel.getByRole("checkbox", { name: "Minimal constraint diagnosis" }).check();
  await panel.getByRole("button", { name: "Run communities by modularity", exact: true }).click();
  await panel.getByText(/admit no partition/i).waitFor({ state: "visible", timeout: 120_000 });
  const diagnosis = panel.locator(".community-constraint-diagnosis");
  await diagnosis.getByText(/Must be separate/i).waitFor({ state: "visible", timeout: 60_000 });
  await expectText(diagnosis, /total cost 1/, "constraint diagnosis cost");
  await layoutForCrop(page, ".structural-panel", WIDTH.diagnosis);
  await save(diagnosis, "synthetic-constraint-diagnosis.png");
  await context.close();
}

// ---------------------------------------------------------------------------------------

async function main() {
  mkdirSync(outputDir, { recursive: true });
  await ensureLocalServer();
  browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  const captures = [
    captureRunningSystem,
    captureKplexCompletion,
    captureKcoreWhyNot,
    capturePsychologyProjection,
    capturePsychologyResults,
    captureIntegrity,
    captureSyntheticCommunity
  ];
  const only = process.env.PAPER_SCREENSHOT_ONLY || process.argv[2]?.replace(/^--only=/, "");
  // --only accepts one or more comma-separated fragments of the capture function names.
  const fragments = only ? only.toLowerCase().split(",").map((part) => part.trim()).filter(Boolean) : [];
  const selected = fragments.length
    ? captures.filter((capture) => fragments.some((fragment) => capture.name.toLowerCase().includes(fragment)))
    : captures;
  if (selected.length === 0) throw new Error(`No capture matches "${only}".`);
  for (const capture of selected) await capture();
  if (failures.length > 0) throw new Error(`Browser page errors:\n${failures.join("\n")}`);
  log(`all screenshots written to ${path.relative(root, outputDir)}`);
}

try {
  await main();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => {});
  if (viteProcess && viteProcess.exitCode === null) viteProcess.kill();
}
