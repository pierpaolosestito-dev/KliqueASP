import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const shell = await readFile(new URL("../src/lib/kliqueasp/components/MotifAnalysisPanel.svelte", import.meta.url), "utf8");
const contextual = await readFile(new URL("../src/lib/kliqueasp/components/ContextualCliquePanel.svelte", import.meta.url), "utf8");

test("the relational panel shows one tab per configured analysis and no tab bar for a single one", () => {
  assert.match(shell, /templates\.length > 0 \? "motifs" : ""/);
  assert.match(shell, /signedTriadsEnabled \? "triads" : ""/);
  assert.match(shell, /contextualCliqueConfig \? "contextual" : ""/);
  assert.match(shell, /\$: showTabs = availableTabs\.length > 1;/);
  assert.match(shell, /\{#if showTabs\}\s*<div class="panel-tabs" role="tablist"/);
  assert.match(shell, /motifs: "Motifs",\s*triads: "Signed triads",\s*contextual: "Contextual clique"/);
  const motifs = shell.indexOf('id={tabPanelId("motifs")}');
  const triads = shell.indexOf('id={tabPanelId("triads")}');
  const contextualPanel = shell.indexOf('id={tabPanelId("contextual")}');
  assert.ok(motifs >= 0 && triads > motifs && contextualPanel > triads, "tab panels follow the order Motifs · Signed triads · Contextual clique");
});

test("tabs follow the ARIA tab pattern with roving focus and arrow keys", () => {
  assert.match(shell, /role="tab"/);
  assert.match(shell, /aria-selected=\{activeTab === tab\}/);
  assert.match(shell, /id=\{tabId\(tab\)\}/);
  assert.match(shell, /aria-controls=\{tabPanelId\(tab\)\}/);
  for (const tab of ["motifs", "triads", "contextual"]) {
    assert.match(shell, new RegExp(`id=\\{tabPanelId\\("${tab}"\\)\\}[\\s\\S]*?aria-labelledby=\\{showTabs \\? tabId\\("${tab}"\\) : undefined\\}`));
  }
  assert.match(shell, /tabindex=\{activeTab === tab \? 0 : -1\}/);
  for (const key of ["ArrowRight", "ArrowLeft", "Home", "End"]) {
    assert.match(shell, new RegExp(`event\\.key === "${key}"`));
  }
  assert.equal((shell.match(/role=\{showTabs \? "tabpanel" : undefined\}/g) ?? []).length, 3);
  assert.equal((shell.match(/hidden=\{showTabs && activeTab !== "(?:motifs|triads|contextual)"\}/g) ?? []).length, 3,
    "inactive tabs stay mounted but hidden, so their selection and pagination survive a tab switch");
});

test("the panel opens on the tab of the latest analysis", () => {
  assert.match(shell, /function tabForAnalysisKind\(kind: string\)/);
  assert.match(shell, /if \(kind === "signedTriads" \|\| kind === "signedTriadScenarioComparison"\) return "triads";/);
  assert.match(shell, /if \(kind === "contextualClique"\) return "contextual";/);
  assert.match(shell, /\(opening \|\| kindChanged\) && preferred && availableTabs\.includes\(preferred\)/);
});

test("the header keeps the configured title and gains the widen and close actions", () => {
  assert.match(shell, /<h3 id="motif-analysis-heading">\{panelHeading\}<\/h3>/);
  assert.match(shell, /<PanelHeaderActions title=\{panelHeading\} bind:expanded on:close=\{\(\) => dispatch\("close"\)\} \/>/);
  assert.match(shell, /class:analysis-panel-expanded=\{expanded\}/);
});

test("only the tab that drew the current highlight offers the 2D download", () => {
  assert.match(shell, /highlightActive=\{highlightOwner === "motifs"\}/);
  assert.match(shell, /highlightActive=\{highlightOwner === "triads"\}/);
  assert.match(shell, /highlightActive=\{highlightOwner === "contextual"\}/);
  assert.match(shell, /on:highlightContextualClique|forward\("contextual", "highlightContextualClique", event\)/);
});

test("solver diagnostics move to the method block of every tab", () => {
  assert.equal((shell.match(/<svelte:fragment slot="diagnostics">\s*<SolverDiagnosticsDetails/g) ?? []).length, 3);
  assert.match(contextual, /<slot name="diagnostics" \/>\s*<\/MethodDetails>/);
});

test("contextual results keep CSV and Clear after any completed run, including an empty one", () => {
  assert.match(contextual, /\{#if hasRun && !error\}\s*<div class="heading-actions">[\s\S]*?on:click=\{exportCsv\}>CSV<\/button>[\s\S]*?on:click=\{clear\}>Clear results<\/button>/);
  assert.match(contextual, /label: "Optimal size"/);
  assert.doesNotMatch(contextual, /Highlight in 3D|open the 2D view/);
});
