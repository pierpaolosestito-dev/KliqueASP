import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(
  new URL("../src/lib/kliqueasp/components/MotifAnalysisPanel.svelte", import.meta.url),
  "utf8"
);

test("motif heading summarizes the active semantics without repeating scope guidance", () => {
  const headerStart = panel.indexOf("<header>");
  const headerEnd = panel.indexOf("</header>", headerStart);
  const header = headerStart >= 0 && headerEnd >= 0
    ? panel.slice(headerStart, headerEnd)
    : "";

  assert.ok(header, "motif heading should be present");
  assert.match(header, /Required relationships and induced checks on/);
  assert.match(header, /Required relationships and absences are evaluated in the filtered projection/);
  assert.match(header, /Role assignments and motif relationships in the filtered projection/);
  assert.doesNotMatch(header, /The graph focus does not restrict/);
});

test("motif absence assumptions are summarized briefly and detailed on request", () => {
  const absenceStart = panel.indexOf('<div class="readiness absence-semantics"');
  const absenceEnd = panel.indexOf("\n      </div>\n    {/if}", absenceStart);
  const absenceSection = absenceStart >= 0 && absenceEnd >= 0
    ? panel.slice(absenceStart, absenceEnd)
    : "";

  assert.ok(absenceSection, "absence semantics section should be present");
  assert.match(absenceSection, /<span>The current filters define the scope;/);
  assert.match(absenceSection, /<details>\s*<summary>Semantics of absence constraints<\/summary>/);
  assert.match(absenceSection, /data are assumed to be complete for these types/);
  assert.match(absenceSection, /For induced types, all pairs of roles are checked/);
});

test("pre-run enumeration explanations stay in a collapsed disclosure", () => {
  const disclosure = panel.match(
    /\{#if !hasRun && !error\}\s*(<details class="motif-enumeration-details">[\s\S]*?<\/details>)\s*\{\/if\}/,
  )?.[1];

  assert.ok(disclosure, "pre-run enumeration details should be available");
  assert.doesNotMatch(disclosure, /<details[^>]*\sopen(?:\s|=|>)/);
  assert.match(disclosure, /<summary>Details on counting and enumeration<\/summary>/);
  assert.match(disclosure, /parallel edges can produce several sequences/);
  assert.match(disclosure, /Counting returns the exact total without listing instances/);
});

test("motif scenario identity and assumptions stay available in a collapsed disclosure", () => {
  const summary = "<summary>How to read presence and identity</summary>";
  const summaryStart = panel.indexOf(summary);
  const disclosureStart = panel.lastIndexOf('<details class="scenario-interpretation">', summaryStart);
  const disclosureEnd = panel.indexOf("</details>", summaryStart);
  assert.ok(disclosureStart >= 0 && disclosureEnd > summaryStart, "motif scenario interpretation should be disclosed");
  const disclosure = panel.slice(disclosureStart, disclosureEnd + "</details>".length);
  assert.doesNotMatch(disclosure.slice(0, disclosure.indexOf(">") + 1), /\sopen(?:\s|=|>)/,
    "the long scenario explanation must be collapsed by default");
  assert.match(panel, /<small>Presence follows the role assignment; supporting edges may vary across scenarios\.<\/small>/);
  assert.match(disclosure, /ordered assignment of all roles/);
  assert.match(disclosure, /the list is exhaustive/);
  assert.match(disclosure, /assigns no probabilities to the scenarios/);
  assert.match(disclosure, /time window\./);
});

test("motif evidence keeps the result rule visible and the temporal interpretation optional", () => {
  const visible = panel.match(/<small>\s*Each instance assigns[\s\S]*?<\/small>/)?.[0] ?? "";
  assert.ok(visible, "the concise motif evidence rule should remain visible");
  assert.match(visible, /distinct nodes to the roles/);
  assert.match(visible, /at least one edge record for every required relationship/);
  assert.match(visible, /require complete data for the types indicated/);
  assert.doesNotMatch(visible, /co-validity|temporal order|causality|historical truth/);

  const summary = "<summary>Check details</summary>";
  const summaryStart = panel.indexOf(summary);
  const disclosureStart = panel.lastIndexOf('<details class="instance-interpretation">', summaryStart);
  const disclosureEnd = panel.indexOf("</details>", summaryStart);
  assert.ok(disclosureStart >= 0 && disclosureEnd > summaryStart, "motif verification details should be disclosed");
  const disclosure = panel.slice(disclosureStart, disclosureEnd + "</details>".length);
  assert.doesNotMatch(disclosure.slice(0, disclosure.indexOf(">") + 1), /\sopen(?:\s|=|>)/);
  assert.match(disclosure, /it also shows the common instant/);
  assert.match(disclosure, /validity start used at each step/);
  assert.match(disclosure, /Types and intervals follow the mapping and the motif schema/);
  assert.match(disclosure, /not causality or historical truth/);
  assert.match(panel, /\.instance-interpretation > summary:focus-visible/);
});

test("motif counterfactual evidence distinguishes observed support from hypothetical edges", () => {
  assert.match(panel, /<small>Highlights show only the observed support; hypothetical edges remain separate\.<\/small>/);
  assert.match(panel, /<details class="counterfactual-evidence-details">\s*<summary>Evidence details<\/summary>/);
  assert.match(panel, /Hypothetical edges do not enter the graph view\./);
  assert.match(panel, /Optimality depends on the candidate edges, the costs, the motif, and the current projection\./);
  assert.doesNotMatch(panel, /<details class="counterfactual-evidence-details" open/);
  assert.match(panel, /\.counterfactual-evidence-details > summary:focus-visible/);
});

test("signed triad comparison keeps the essential status visible and metric definitions on request", () => {
  assert.match(panel, /<small>“Unclassified” does not mean “unbalanced”\.<\/small>/);
  assert.match(panel, /<small>Concordant parallel records count as one dyad; discordant records or missing signs prevent the computation\.<\/small>/);
  assert.match(panel, /<details class="triad-record-details">\s*<summary>Details on records and projection<\/summary>/);
  assert.match(panel, /Concordant records keep all source IDs\. Self-loops are excluded from triangles and the current filters define the graph examined\./);
  assert.doesNotMatch(panel, /<details class="triad-record-details" open/);
  assert.match(panel, /\.triad-record-details > summary:focus-visible/);
  const summary = "<summary>How to read shares and classifications</summary>";
  const summaryStart = panel.indexOf(summary);
  const disclosureStart = panel.lastIndexOf('<details class="scenario-interpretation">', summaryStart);
  const disclosureEnd = panel.indexOf("</details>", summaryStart);
  assert.ok(disclosureStart >= 0 && disclosureEnd > summaryStart, "signed triad interpretation should be disclosed");
  const disclosure = panel.slice(disclosureStart, disclosureEnd + "</details>".length);
  assert.doesNotMatch(disclosure.slice(0, disclosure.indexOf(">") + 1), /\sopen(?:\s|=|>)/,
    "metric explanations must be collapsed by default");
  assert.match(disclosure, /The first share uses the complete triangles classified/);
  assert.match(disclosure, /share on the common core uses only the same triad IDs/);
  assert.match(disclosure, /regardless of order/);
  assert.match(disclosure, /include all the cases to consider/);
});
