import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const graphApp = readFileSync(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");
const solverPanel = readFileSync(new URL("../src/lib/kliqueasp/components/SolverPanel.svelte", import.meta.url), "utf8");

test("clique group changes expose an explicit rerun action", () => {
  assert.match(solverPanel, /groupSelectionChanged = \(selectedGroup \|\| ""\) !== \(stats\?\.selectedGroup \|\| ""\)/);
  assert.match(solverPanel, /Analyzed group: \{stats\?\.selectedGroup \|\| "all nodes"\}/);
  assert.equal((solverPanel.match(/Analyzed group:/g) ?? []).length, 1, "the analyzed group is shown once");
  assert.match(solverPanel, /on:click=\{\(\) => dispatch\("rerun"\)\}/);
  assert.match(graphApp, /on:rerun=\{\(\) => runMaximumClique\(\)\}/);
});

test("clique group choices follow the current projection and reject an empty scope", () => {
  assert.match(graphApp, /visibleAnalysisGroups = Array\.from\(new Set<string>/);
  assert.match(graphApp, /if \(selectedGroup && !visibleAnalysisGroups\.includes\(selectedGroup\)\) selectedGroup = ""/);
  assert.match(graphApp, /availableGroups=\{visibleAnalysisGroups\}/);
  assert.match(graphApp, /The selected group contains no nodes in the current projection/);
});
