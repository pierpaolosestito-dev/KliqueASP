import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const integrity = await readFile(new URL("../src/lib/kliqueasp/components/IntegrityPanel.svelte", import.meta.url), "utf8");
const scenarios = await readFile(new URL("../src/lib/kliqueasp/components/ProvenanceScenarioAnalysisPanel.svelte", import.meta.url), "utf8");

test("integrity panel follows the shared anatomy: configure, result states, method details last", () => {
  const configure = integrity.indexOf('id="integrity-configure-heading"');
  const run = integrity.indexOf('class="run" on:click={() => dispatch("run")}');
  const result = integrity.indexOf('id="integrity-result-heading"');
  const method = integrity.indexOf("<MethodDetails>");
  assert.ok(configure > 0 && run > configure && result > run && method > result);
  assert.match(integrity, /<PanelHeaderActions title=\{panelTitle\} bind:expanded on:close=\{\(\) => dispatch\("close"\)\} \/>/);
  assert.match(integrity, /class:analysis-panel-expanded=\{expanded\}/);
  assert.match(integrity, /checkRunning = running && !repairRunning;\s*\$: resultState = checkRunning \? "running" : error \? "error" : hasRun \? "done" : "idle"/);
  assert.match(integrity, /<ResultStatus state="idle"/);
  assert.match(integrity, /<ResultStatus state="error"[\s\S]*?<AnalysisErrorMessage message=\{error\} \/>/);
  assert.match(integrity, /\{#if hasRun && !error && !running && violations\.length > 0\}[\s\S]*?class="results"/,
    "the violation list is hidden when the check fails");
  assert.equal((integrity.match(/does not modify the graph|do not modify the graph/g) ?? []).length, 1);
  assert.ok(integrity.indexOf("<SolverDiagnosticsDetails") > method, "solver statistics live in the method details");
});

test("violations per constraint kind are charted and filter the list", () => {
  assert.match(integrity, /violationKindCounts = countIntegrityViolationsByKind\(violations\)/);
  assert.match(integrity, /<h5>Violations by constraint<\/h5>[\s\S]*?<BarList[\s\S]*?selectable[\s\S]*?selectedId=\{kindFilter\}[\s\S]*?on:select=\{selectViolationKind\}/);
  assert.match(integrity, /listedViolations = kindFilter \? violations\.filter\(\(violation\) => violation\.kind === kindFilter\) : violations/);
  assert.match(integrity, /total=\{listedViolations\.length\}/);
});

test("the repair proposal follows the violations summary and shows its outcome under its button", () => {
  const chart = integrity.indexOf("<h5>Violations by constraint</h5>");
  const repair = integrity.indexOf('id="integrity-repair-heading"');
  const repairButton = integrity.indexOf('dispatch("repair")');
  const outcome = integrity.indexOf('class="repair-outcome"');
  const proposal = integrity.indexOf('class="repair-proposal"');
  const list = integrity.indexOf('<ul class="results">');
  assert.ok(chart > 0 && repair > chart && repairButton > repair && outcome > repairButton && proposal > outcome && list > proposal);
  assert.doesNotMatch(integrity, /<details class="repair-proposal"/, "the computed proposal is shown expanded");
  assert.match(integrity, /\{ label: "Total cost", value: formatNumber\(repairProposal\.cost\), emphasis: true \}/);
  assert.match(integrity, /\{ label: "Actions", value: formatNumber\(repairProposalActionCount\) \}/);
  assert.match(integrity, /<h5>Actions by type<\/h5>/);
  assert.match(integrity, /dispatch\("highlightRepairProposal", repairProposal\)/);
  assert.match(integrity, /<ResultActions\s+resultName="repair proposal"\s+show2D=\{highlightOwner === "repairProposal"\}/);
  assert.doesNotMatch(integrity, /View proposal on the 2D graph/);
});

test("scenario comparison has its own run button and idle, running and error states", () => {
  assert.match(scenarios, /on:click=\{\(\) => dispatch\("run"\)\}\s*>\{running \? "Comparing…" : comparison \? "Compare again" : "Compare"\}<\/button>/);
  assert.match(scenarios, /disabled=\{running \|\| Boolean\(blocker\)\}/);
  assert.match(scenarios, /export let blocker = ""/);
  assert.match(scenarios, /<ResultStatus state="idle" message="Not run yet\. Compare computes the maximum cliques of every scenario/);
  assert.match(scenarios, /<ResultStatus state="running" message=\{progress \|\| "Computing maximum cliques per scenario…"\} \/>/);
  assert.match(scenarios, /\{#if comparison && !error && !running\}/);
});

test("scenario comparison summarizes presence with a segmented bar, per-scenario bars and a presence matrix", () => {
  assert.match(scenarios, /presence = comparison \? summarizeScenarioCliquePresence\(comparison\)/);
  assert.match(scenarios, /<SegmentedBar parts=\{presenceParts\}/);
  assert.match(scenarios, /tone: "neutral" as const/);
  assert.match(scenarios, /\{ label: "Scenarios", value: formatNumber\(comparison\.scenarioCount\) \}/);
  assert.match(scenarios, /\{ label: "Maximum cliques computed", value: formatNumber\(comparison\.totalOptimalAnswerSetCount\) \}/);
  assert.match(scenarios, /valueLabel: `\$\{scenario\.maximumCliqueSize\} · \$\{scenario\.maximumCliqueCount\} tied`/);
  assert.match(scenarios, /<PresenceMatrix[\s\S]*?selectable[\s\S]*?on:select=\{selectMatrixRow\}/);
  assert.match(scenarios, /presenceRows = comparison \? buildScenarioCliquePresenceRows\(comparison\) : \[\]/);
  assert.match(scenarios, /\{#if isMembershipRowSelected\(membership\.nodeId\)\}[\s\S]*?<ResultActions/);
  assert.match(scenarios, /aria-label="Download the node presence per scenario as CSV"[^>]*on:click=\{exportComparison\}>CSV<\/button>/);
  assert.doesNotMatch(scenarios, /maximal/i);
});
