#!/usr/bin/env node
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "../..");
const outputDir = path.join(root, "journal", "figures", "ui");
const baseURL = (process.env.KLIQUEASP_BASE_URL || "http://127.0.0.1:4179").replace(/\/$/, "");
const width = Number(process.env.PAPER_SCREENSHOT_WIDTH || 1920);
const height = Number(process.env.PAPER_SCREENSHOT_HEIGHT || 1100);
const scale = Number(process.env.PAPER_SCREENSHOT_SCALE || 2);
const chromeCandidates = [
  process.env.PLAYWRIGHT_CHROME,
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
].filter(Boolean);
const executablePath = chromeCandidates.find((candidate) => existsSync(candidate));

let viteProcess;
let browser;
const failures = [];

function log(message) {
  console.log(`[paper-screenshots] ${message}`);
}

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
      const response = await fetch(`${baseURL}/Sandbox/`);
      if (response.status < 500) return;
    } catch {
      // The server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`Vite did not become available at ${baseURL}.`);
}

async function newPage(route, viewport = { width, height }) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: scale,
    locale: "en-US",
    timezoneId: "Europe/Rome"
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);
  page.on("pageerror", (error) => failures.push(`${route}: ${error.message}`));
  await page.goto(`${baseURL}${route}`, { waitUntil: "networkidle", timeout: 60_000 });
  await page.locator(".toolbar").waitFor({ state: "visible" });
  await page.waitForTimeout(700);
  await page.evaluate(() => document.fonts.ready);
  return { context, page };
}

async function prepareExample(page, exampleId, { removeDefaultIcons = exampleId !== "running-example" } = {}) {
  await page.goto(`${baseURL}/Sandbox/?start=example&example=${encodeURIComponent(exampleId)}`, {
    waitUntil: "networkidle",
    timeout: 60_000
  });
  await page.getByRole("button", { name: "Data", exact: true }).waitFor({ state: "visible" });
  await page.waitForFunction((name) => document.body.innerText.includes(name), exampleId === "running-example" ? "Running example" : "Synthetic Graph");
  if (removeDefaultIcons) {
    await page.getByRole("button", { name: "Data", exact: true }).click();
    const configField = page.getByRole("textbox", { name: "JSON configuration" });
    const config = JSON.parse(await configField.inputValue());
    config.nodeTypes ??= {};
    for (const type of ["person", "unit", "project"]) {
      config.nodeTypes[type] = { ...(config.nodeTypes[type] ?? {}), icon: null };
    }
    await configField.fill(JSON.stringify(config, null, 2));
    await page.getByRole("button", { name: "Apply graph", exact: true }).click();
    await page.getByRole("button", { name: "Close", exact: true }).click();
    await page.waitForTimeout(500);
  }
  await page.addStyleTag({ content: `
    /* Keep non-target workspace chrome from covering the figure subjects. */
    .graph-data-diagnostics, .history-panel { display: none !important; }
    *, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; caret-color: transparent !important; }
  ` });
  await page.waitForTimeout(500);
}

async function openAnalysis(page) {
  await page.locator('summary[aria-labelledby="analysis-menu-label"]').click();
  return page.getByRole("group", { name: "Choose an analysis" });
}

async function openStructural(page) {
  const menu = await openAnalysis(page);
  await menu.getByRole("button", { name: "Structural analysis…", exact: true }).click();
  const panel = page.locator(".structural-panel");
  await panel.waitFor({ state: "visible" });
  return panel;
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
  await page.waitForTimeout(350);
}

async function writeScreenshot(locator, filename) {
  const destination = path.join(outputDir, filename);
  await locator.scrollIntoViewIfNeeded();
  await locator.screenshot({ path: destination, animations: "disabled", caret: "hide" });
  log(`saved ${path.relative(root, destination)}`);
}

async function captureRunningSystem() {
  log("capturing running example and maximum cliques");
  const { context, page } = await newPage("/Sandbox/?start=example&example=running-example");
  await prepareExample(page, "running-example");
  const menu = await openAnalysis(page);
  await menu.getByRole("button", { name: "Maximal cliques", exact: true }).click();
  const panel = page.locator(".solver-panel");
  await panel.waitFor({ state: "visible" });
  await panel.getByText("Maximum cliques", { exact: true }).waitFor({ state: "visible" });
  const maximumOnly = panel.getByRole("checkbox", { name: "Show only maximum cliques" });
  if (!(await maximumOnly.isChecked())) await maximumOnly.check();
  const firstClique = panel.getByRole("button", { name: /a, b, c/ }).first();
  await panel.getByRole("button", { name: /a, c, u/ }).waitFor({ state: "visible" });
  await firstClique.click();
  await page.waitForTimeout(600);
  await page.addStyleTag({ content: `
    .solver-panel section[aria-labelledby="clique-configure-heading"] { display: none !important; }
    .solver-panel .clique-explanation { display: none !important; }
    .timeline-container, .history-panel { display: none !important; }
  ` });
  await page.screenshot({ path: path.join(outputDir, "running-system.png"), animations: "disabled", caret: "hide" });
  await context.close();
}

async function captureKplexCompletion() {
  log("capturing the running-example k-plex witness and completion");
  const { context, page } = await newPage("/Sandbox/");
  await prepareExample(page, "running-example");
  await filterToPeople(page);
  const panel = await openStructural(page);
  await panel.locator("select").first().selectOption("kPlex");
  await panel.getByLabel("s", { exact: true }).fill("3");
  await panel.locator("details.optional-task-options summary").click();
  await panel.getByRole("checkbox", { name: "All optima (may take a long time)" }).check();
  await panel.getByRole("button", { name: "Run maximum-cardinality k-plex", exact: true }).click();
  await panel.getByRole("button", { name: /a, b, c, d/ }).waitFor({ state: "visible", timeout: 60_000 });
  await panel.getByRole("button", { name: /a, b, c, d/ }).click();
  const explanation = panel.locator(".kplex-explanation");
  await explanation.getByText("b — d", { exact: true }).waitFor({ state: "visible" });
  const completion = explanation.locator("details.kplex-counterfactual");
  await completion.locator("summary").click();
  await completion.locator('input[type="number"]').fill("2");
  await completion.getByRole("button", { name: "Compute minimum completion", exact: true }).click();
  await completion.getByText("ID x1", { exact: false }).waitFor({ state: "visible", timeout: 60_000 });
  await page.addStyleTag({ content: `
    .structural-panel { position: static !important; width: min(900px, calc(100vw - 32px)) !important; max-height: none !important; overflow: visible !important; margin: 0 auto !important; }
    .timeline-container, .graph-visualization-note, .history-panel, .graph-data-diagnostics { display: none !important; }
  ` });
  await writeScreenshot(explanation, "witness-kplex-completion.png");
  await context.close();
}

async function captureKcoreWhyNot() {
  log("capturing the running-example k-core why-not certificate");
  const { context, page } = await newPage("/Sandbox/");
  await prepareExample(page, "running-example");
  await filterToPeople(page);
  const panel = await openStructural(page);
  await panel.locator("select").first().selectOption("kCore");
  await panel.getByLabel("k", { exact: true }).fill("2");
  await panel.locator("details.optional-task-options summary").click();
  await panel.getByRole("checkbox", { name: "Show why nodes are removed" }).check();
  await panel.getByRole("button", { name: "Run k-core", exact: true }).click();
  await panel.getByRole("button", { name: /a, b, c/ }).waitFor({ state: "visible", timeout: 60_000 });
  await panel.getByRole("button", { name: /a, b, c/ }).click();
  const peeling = panel.locator(".kcore-peeling");
  await peeling.getByText(/Round 1: d/).waitFor({ state: "visible" });
  await page.addStyleTag({ content: `
    .structural-panel { position: static !important; width: min(900px, calc(100vw - 32px)) !important; max-height: none !important; overflow: visible !important; margin: 0 auto !important; }
    .timeline-container, .graph-visualization-note, .history-panel, .graph-data-diagnostics { display: none !important; }
  ` });
  await writeScreenshot(peeling, "witness-kcore-why-not.png");
  await context.close();
}

async function captureWorlds() {
  log("capturing the running-example provenance comparison");
  const { context, page } = await newPage("/Sandbox/");
  await prepareExample(page, "running-example");
  const menu = await openAnalysis(page);
  await menu.getByRole("button", { name: "Compare maximum cliques", exact: true }).click();
  const panel = page.locator(".scenario-comparison-panel");
  await panel.waitFor({ state: "visible" });
  await panel.getByText("Nodes and presence in maximum cliques", { exact: true }).waitFor({ state: "visible", timeout: 60_000 });
  await panel.evaluate((element) => { element.scrollTop = 0; });
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outputDir, "worlds-comparison.png"), animations: "disabled", caret: "hide" });
  await context.close();
}

async function captureIntegrity() {
  log("capturing the synthetic integrity report and repair");
  const { context, page } = await newPage("/Sandbox/");
  await prepareExample(page, "synthetic-graph");
  const menu = await openAnalysis(page);
  await menu.getByRole("button", { name: /Integrity check and repair/ }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const panel = page.locator(".integrity-panel");
  await panel.waitFor({ state: "visible" });
  await panel.getByRole("button", { name: "Run check", exact: true }).click();
  await page.waitForFunction(() => {
    const text = document.querySelector(".integrity-panel")?.innerText ?? "";
    return text.includes("Declared violations") || text.includes("No violations of the configured constraints") || text.includes("Check unavailable");
  }, { timeout: 60_000 });
  log(`integrity result: ${(await panel.innerText()).slice(0, 1800).replace(/\s+/g, " ")}`);
  if (!(await panel.innerText()).includes("2")) throw new Error("Synthetic integrity screen did not show the expected two violations.");
  await panel.getByRole("button", { name: "Compute minimum proposal", exact: true }).click();
  await panel.getByText(/total cost 2/i).waitFor({ state: "visible", timeout: 60_000 });
  await page.keyboard.press("Escape");
  await page.addStyleTag({ content: `
    .integrity-panel { position: static !important; top: auto !important; right: auto !important; width: min(1080px, calc(100vw - 32px)) !important; max-height: none !important; overflow: visible !important; margin: 0 auto !important; }
    .timeline-container, .graph-visualization-note, .history-panel, .graph-data-diagnostics { display: none !important; }
    .integrity-panel > .panel-section[aria-labelledby="integrity-configure-heading"] { display: none !important; }
    .integrity-panel .method-details { display: none !important; }
    .repair-proposal > .chart-block { display: none !important; }
  ` });
  const resultSection = panel.locator('.panel-section[aria-labelledby="integrity-result-heading"]');
  await resultSection.evaluate((section) => {
    for (const element of section.children) {
      if (element.matches(".repair-section, .results-heading, .results, .results + *")) element.style.display = "none";
    }
  });
  await writeScreenshot(panel, "synthetic-integrity-summary.png");
  await resultSection.evaluate((section) => {
    for (const element of section.children) element.style.display = element.classList.contains("repair-section") ? "" : "none";
  });
  await writeScreenshot(panel.locator(".repair-proposal"), "synthetic-integrity-repair.png");
  await resultSection.evaluate((section) => {
    for (const element of section.children) {
      const keep = element.classList.contains("section-heading") || element.classList.contains("results-heading") || element.classList.contains("results");
      element.style.display = keep ? "" : "none";
    }
  });
  await writeScreenshot(resultSection, "synthetic-integrity-violations.png");
  await context.close();
}

async function editGraphConfig(page, update) {
  const dataButton = page.getByRole("button", { name: "Data", exact: true });
  if (!(await page.locator(".json-editor-panel").isVisible().catch(() => false))) await dataButton.click();
  const configField = page.getByRole("textbox", { name: "JSON configuration" });
  const config = JSON.parse(await configField.inputValue());
  update(config);
  await configField.fill(JSON.stringify(config, null, 2));
  await page.getByRole("button", { name: "Apply graph", exact: true }).click();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.waitForTimeout(500);
}

async function prepareSyntheticCommunity(page, constrained) {
  await prepareExample(page, "synthetic-graph");
  await editGraphConfig(page, (config) => {
    config.graphAnalysis ??= {};
    config.graphAnalysis.communities ??= {};
    const communities = config.graphAnalysis.communities;
    communities.useEdgeWeights = true;
    if (constrained) {
      communities.mustLink = [["person-010", "person-002"], ["person-001", "person-010"]];
      communities.cannotLink = [["person-001", "person-002"]];
      communities.attributeBounds = [];
      communities.diagnosisCosts = {
        mustLink: 2,
        cannotLink: 1,
        minimumCommunityCount: 3,
        maximumCommunityCount: 3
      };
    } else {
      communities.mustLink = [];
      communities.cannotLink = [];
      communities.attributeBounds = [];
      delete communities.diagnosisCosts;
    }
  });
  const source = JSON.parse(readFileSync(path.join(root, "src/lib/kliqueasp/data/examples/synthetic-graph.json"), "utf8"));
  const cohortNodes = source.nodes.filter((node) => /^person-00[1-9]$|^person-010$/.test(node.id));
  const cohortIds = new Set(cohortNodes.map((node) => node.id));
  const seenPairs = new Set();
  const cohortEdges = source.edges.filter((edge) => cohortIds.has(edge.source) && cohortIds.has(edge.target)).flatMap((edge) => {
    const pair = [edge.source, edge.target].sort().join("\u0000");
    if (seenPairs.has(pair)) return [];
    seenPairs.add(pair);
    return [{ ...edge, weight: 1 }];
  });
  const cohortProjection = {
    ...source,
    nodes: cohortNodes,
    edges: cohortEdges
  };
  if (cohortNodes.length !== 10 || cohortEdges.length !== 24) {
    throw new Error(`The synthetic paper projection must contain 10 people and 24 adjacencies; got ${cohortNodes.length} and ${cohortEdges.length}.`);
  }
  await page.getByRole("button", { name: "Data", exact: true }).click();
  const labels = page.locator("label.file-button");
  await labels.filter({ hasText: "Load JSON dataset" }).locator('input[type="file"]').setInputFiles({
    name: "synthetic-cohort-01-ten-person-case.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(cohortProjection))
  });
  await page.getByRole("button", { name: "Apply graph", exact: true }).click();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await filterToPeople(page, "cohort-01", { excludeIsolates: true });
}

async function selectCommunityPair(panel, leftId, rightId) {
  const section = panel.locator('section[aria-labelledby="community-pair-membership-title"]');
  const left = section.getByRole("combobox", { name: "Search for the first node of the pair" });
  const right = section.getByRole("combobox", { name: "Search for the second node of the pair" });
  await left.fill(leftId);
  await section.getByRole("option", { name: new RegExp(leftId) }).click();
  await right.fill(rightId);
  await section.getByRole("option", { name: new RegExp(rightId) }).click();
  await section.getByRole("button", { name: "Check the pair's relationship", exact: true }).click();
  await section.getByText(/is together in some optima|is separate in every optimum/i).waitFor({ state: "visible", timeout: 60_000 });
  return section;
}

async function captureSyntheticCommunity() {
  log("capturing the synthetic community pair probes and constraint diagnosis");
  const { context, page } = await newPage("/Sandbox/");
  await prepareSyntheticCommunity(page, false);
  let panel = await openStructural(page);
  await panel.locator("select").first().selectOption("communities");
  const communityCounts = panel.locator('input[type="number"]');
  await communityCounts.nth(0).fill("2");
  await communityCounts.nth(1).fill("2");
  await panel.locator("details.optional-task-options summary").click();
  await panel.getByRole("checkbox", { name: /All optima/ }).check();
  await panel.getByRole("button", { name: "Run communities by modularity", exact: true }).click();
  await panel.locator(".community-partition").first().waitFor({ state: "visible", timeout: 120_000 });
  await panel.locator("section[aria-labelledby='community-pair-membership-title']").waitFor({ state: "visible" });
  const partitions = panel.locator(".community-partition");
  if (await partitions.count() !== 2) throw new Error(`Expected two optimal partitions; got ${await partitions.count()}.`);
  if (!(await panel.innerText()).includes("0.1866")) throw new Error("Community modularity differs from the paper's Q = 0.1866.");

  let pairSection = await selectCommunityPair(panel, "person-001", "person-005");
  if (!(await pairSection.getByText(/is together in some optima and separate in others/i).isVisible())) {
    throw new Error("The pair 1–5 result differs from the paper's stability claim.");
  }
  await pairSection.locator("details.community-pair-score-details summary").click();
  await writeScreenshot(pairSection, "synthetic-pair-1-5.png");
  pairSection = await selectCommunityPair(panel, "person-001", "person-010");
  if (!(await pairSection.getByText(/is separate in every optimum/i).isVisible())) {
    throw new Error("The pair 1–10 result differs from the paper's stability claim.");
  }
  await writeScreenshot(pairSection, "synthetic-pair-1-10.png");
  await page.getByRole("button", { name: "Data", exact: true }).click();
  await editGraphConfig(page, (config) => {
    config.graphAnalysis.communities.mustLink = [["person-010", "person-002"], ["person-001", "person-010"]];
    config.graphAnalysis.communities.cannotLink = [["person-001", "person-002"]];
    config.graphAnalysis.communities.attributeBounds = [];
    config.graphAnalysis.communities.diagnosisCosts = {
      mustLink: 2,
      cannotLink: 1,
      minimumCommunityCount: 3,
      maximumCommunityCount: 3
    };
  });
  await filterToPeople(page, "cohort-01");
  panel = await openStructural(page);
  await panel.locator("select").first().selectOption("communities");
  const counts = panel.locator('input[type="number"]');
  await counts.nth(0).fill("3");
  await counts.nth(1).fill("3");
  await panel.locator("details.optional-task-options summary").click();
  await panel.getByRole("checkbox", { name: "Minimal constraint diagnosis" }).check();
  await panel.getByRole("button", { name: "Run communities by modularity", exact: true }).click();
  await panel.getByText(/admit no partition/i).waitFor({ state: "visible", timeout: 120_000 });
  const diagnosis = panel.locator(".community-constraint-diagnosis");
  await diagnosis.getByText(/cannot-link|Must be separate/i).waitFor({ state: "visible", timeout: 60_000 });
  if (!(await diagnosis.innerText()).includes("total cost 1")) throw new Error("The community diagnosis does not show the paper's cost-1 relaxation.");
  await writeScreenshot(diagnosis, "synthetic-constraint-diagnosis.png");
  await context.close();
}

async function capturePsychologyInterface() {
  log("capturing the Psychology interface with data editor and clique results");
  const { context, page } = await newPage("/Sandbox/?start=data", { width: 1440, height: 1100 });
  await page.getByRole("textbox", { name: "JSON configuration" }).waitFor({ state: "visible" });
  const labels = page.locator("label.file-button");
  await labels.filter({ hasText: "Load JSON dataset" }).locator('input[type="file"]').setInputFiles(path.join(root, "src/lib/kliqueasp/data/my-dataset.json"));
  await labels.filter({ hasText: "Load configuration" }).locator('input[type="file"]').setInputFiles(path.join(root, "src/lib/kliqueasp/config/graph.config.json"));
  await page.getByRole("button", { name: "Apply graph", exact: true }).click();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.waitForTimeout(1000);
  await page.addStyleTag({ content: `
    .graph-data-diagnostics, .history-panel { display: none !important; }
    *, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; caret-color: transparent !important; }
  ` });
  await filterToPeople(page, "Psicologia");
  const menu = await openAnalysis(page);
  await menu.getByRole("button", { name: "Maximal cliques", exact: true }).click();
  const panel = page.locator(".solver-panel");
  await panel.waitFor({ state: "visible" });
  await panel.getByText("Maximum cliques", { exact: true }).waitFor({ state: "visible", timeout: 120_000 });
  const maximumOnly = panel.getByRole("checkbox", { name: "Show only maximum cliques" });
  if (!(await maximumOnly.isChecked())) await maximumOnly.check();
  const maximumSummary = await panel.innerText();
  if (!maximumSummary.includes("Maximum size") || !maximumSummary.includes("4 nodes") || !/Maximum cliques\s+2(?:\.0)?/.test(maximumSummary)) {
    throw new Error(`The Psychology group should show two optimal cliques of size 4. Summary: ${maximumSummary.slice(0, 900)}`);
  }
  await panel.getByRole("button", { name: /[0-9]+ nodes/ }).first().click();
  const search = page.locator('input[placeholder*="Node name or ID"]');
  await search.fill("max_wertheimer");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.waitForTimeout(1100);
  await page.addStyleTag({ content: ".info-panel { display: none !important; }" });
  await panel.locator("summary").filter({ hasText: "Filter values" }).click();
  await page.addStyleTag({ content: `
    .timeline-container, .history-panel, .graph-data-diagnostics { display: none !important; }
    .solver-panel section[aria-labelledby="clique-configure-heading"] { display: none !important; }
    .solver-panel .selected-analysis, .solver-panel .method-details { display: none !important; }
    .solver-panel section[aria-labelledby="clique-result-heading"] .chart-block { display: none !important; }
    *, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; caret-color: transparent !important; }
  ` });
  await panel.evaluate((element) => { element.style.display = "none"; });
  await writeScreenshot(page.locator(".graph"), "psychology-person-projection.png");
  await panel.evaluate((element) => { element.style.display = ""; });
  await panel.evaluate((element) => {
    element.style.position = "static";
    element.style.top = "auto";
    element.style.right = "auto";
    element.style.width = "min(760px, calc(100vw - 32px))";
    element.style.maxHeight = "none";
    element.style.overflow = "visible";
    element.style.margin = "0 auto";
  });
  await writeScreenshot(panel, "psychology-clique-results.png");
  await page.getByRole("button", { name: "Data", exact: true }).click();
  await page.locator(".json-editor-panel").waitFor({ state: "visible", timeout: 10_000 });
  await page.addStyleTag({ content: `
    .json-editor-panel { position: static !important; width: min(980px, calc(100vw - 32px)) !important; height: auto !important; max-height: none !important; overflow: hidden !important; margin: 0 auto !important; padding: 22px !important; gap: 12px !important; }
    .json-editor-body { display: block !important; flex: none !important; min-height: 0 !important; overflow: visible !important; }
    .toolbar, .graph-status-bar, .timeline-container, .graph-visualization-note, .history-panel, .graph-data-diagnostics { display: none !important; }
    .json-editor-panel .project-identity, .json-editor-panel .project-file-actions,
      .json-editor-panel .session-status, .json-editor-panel .file-hint, .json-editor-panel .example-list,
      .json-editor-panel .input-validation, .json-editor-panel .mapping-section,
      .json-editor-panel .compute-options, .json-editor-panel .json-editor-section:last-of-type { display: none !important; }
    .json-editor-panel .json-code-editor { height: 400px !important; min-height: 400px !important; flex: none !important; overflow: hidden !important; }
    .json-editor-panel .json-code-input { height: 100% !important; min-height: 0 !important; overflow: hidden !important; }
  ` });
  await writeScreenshot(page.locator(".json-editor-panel"), "psychology-data-editor.png");
  await context.close();
}

async function main() {
  mkdirSync(outputDir, { recursive: true });
  await ensureLocalServer();
  browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {})
  });

  const captures = [
    captureRunningSystem,
    captureKplexCompletion,
    captureKcoreWhyNot,
    captureWorlds,
    captureIntegrity,
    captureSyntheticCommunity,
    capturePsychologyInterface
  ];
  const only = process.env.PAPER_SCREENSHOT_ONLY || process.argv[2]?.replace(/^--only=/, "");
  const selectedCaptures = only
    ? captures.filter((capture) => capture.name.toLowerCase().includes(only.toLowerCase()))
    : captures;
  if (selectedCaptures.length === 0) throw new Error(`No capture name matches PAPER_SCREENSHOT_ONLY=${only}.`);
  for (const capture of selectedCaptures) await capture();
  if (failures.length > 0) {
    throw new Error(`Browser page errors:\n${failures.join("\n")}`);
  }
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
