import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { readStructuralPanelSource } from "./helpers/structuralPanelSource.mjs";

const panel = await readStructuralPanelSource();
const graphApp = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");

test("optional structural explanations and profiles are grouped under task-specific disclosures", () => {
  // One "More options" disclosure per task: every option is gated by its task inside it.
  const disclosures = panel.match(/<details class="optional-task-options">[\s\S]*?<\/details>/g) ?? [];
  assert.equal(disclosures.length, 1);
  const [disclosure] = disclosures;
  assert.match(disclosure, /<summary>More options\{#if moreOptionsActiveCount > 0\} · \{moreOptionsActiveCount\} on\{\/if\}<\/summary>/);

  const expectedOptions = [
    ["path", ["explainPathMinimality"]],
    ["typedPath", ["explainTypedPathNoRoute"]],
    ["communities", ["explainCommunityContributions", "explainCommunityInfeasibility"]],
    ["kCore", ["includeKCoreNumbers", "explainKCoreExclusions"]],
    ["maximalKPlex", ["enumerateAllMaximalKPlex"]]
  ];
  for (const [task, options] of expectedOptions) {
    const taskStart = disclosure.indexOf(`{#if task === "${task}"}`);
    assert.ok(taskStart >= 0, `${task} options should only appear for that task`);
    for (const name of options) {
      const optionStart = disclosure.indexOf(`bind:checked={${name}}`);
      assert.ok(optionStart > taskStart, `disclosure missing option: ${name}`);
      assert.match(panel, new RegExp(`task === "${task}" && ${name}`), `${name} should count as an active option`);
    }
  }
  assert.match(disclosure, /bind:checked=\{enumerateAllOptima\}/);
});

test("advanced-option values remain in the saved and restored analysis state", () => {
  for (const field of [
    "includeKCoreNumbers",
    "explainKCoreExclusions",
    "explainCommunityContributions",
    "explainCommunityInfeasibility",
    "explainPathMinimality",
    "explainTypedPathNoRoute"
  ]) {
    const prop = `structural${field[0].toUpperCase()}${field.slice(1)}`;
    assert.match(graphApp, new RegExp(`${field}: ${prop}`), `${field} should be captured in the analysis snapshot`);
    assert.match(graphApp, new RegExp(`${prop} = structural\.${field} === true`), `${field} should be restored from the analysis snapshot`);
  }
});
