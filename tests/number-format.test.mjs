import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { formatNumber } from "../src/lib/kliqueasp/graph/formatNumber.ts";
import { structuralPanelFiles } from "./helpers/structuralPanelSource.mjs";

test("formats decimals and grouped values for the English interface", () => {
  assert.equal(formatNumber(86.8, 1), "86.8");
  assert.equal(formatNumber(12345.5, 1), "12,345.5");
  assert.equal(formatNumber(12345.5, 2), "12,345.50");
  assert.equal(formatNumber(0.868 * 100, 1), "86.8");
});

test("clamps requested precision and formats non-finite values safely", () => {
  assert.equal(formatNumber(1.234, -2), "1");
  assert.equal(formatNumber(1.25, 24), "1.25000000000000000000");
  assert.equal(formatNumber(Number.NaN), "n/a");
  assert.equal(formatNumber(Number.POSITIVE_INFINITY), "n/a");
  assert.equal(formatNumber(null), "n/a");
  assert.equal(formatNumber(undefined), "n/a");
});

test("UI result panels use localized display formatting while CSV precision stays machine-readable", async () => {
  const panels = [
    "ContextualCliquePanel.svelte",
    "IntegrityPanel.svelte",
    "ProvenanceScenarioAnalysisPanel.svelte",
    "MotifAnalysisPanel.svelte",
    "motif/MotifTab.svelte",
    "motif/SignedTriadTab.svelte",
    "SolverPanel.svelte",
    "StructuralCompletionCounterfactualPanel.svelte",
    ...structuralPanelFiles,
    "TypedPathCounterfactualPanel.svelte",
    "WorkerMemoryReadout.svelte"
  ];

  for (const name of panels) {
    const source = await readFile(new URL(`../src/lib/kliqueasp/components/${name}`, import.meta.url), "utf8");
    const template = source.slice(source.indexOf("</script>") + "</script>".length);
    assert.doesNotMatch(template, /\.toFixed\(/, `${name} should localize visible decimals`);
  }

  const script = await readFile(new URL("../src/lib/kliqueasp/graph/structuralResultCsv.ts", import.meta.url), "utf8");
  assert.match(script, /modularity\?\.toFixed\(6\)/, "CSV precision should retain its machine-readable decimal point");
});

test("counts and costs are shown as integers unless a precision is requested", () => {
  assert.equal(formatNumber(2), "2");
  assert.equal(formatNumber(1365), "1,365");
  assert.equal(formatNumber(2.25), "2.3");
  assert.equal(formatNumber(2, 1), "2.0");
});
