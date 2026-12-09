import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readMotifPanelSource } from "./helpers/motifPanelSource.mjs";
import { readStructuralPanelSource } from "./helpers/structuralPanelSource.mjs";

const component = (name) => readFile(new URL(`../src/lib/kliqueasp/components/${name}`, import.meta.url), "utf8");
const [contextual, integrity, motif, structural, typedPathCounterfactual] = await Promise.all([
  component("ContextualCliquePanel.svelte"),
  component("IntegrityPanel.svelte"),
  readMotifPanelSource(),
  readStructuralPanelSource(),
  component("TypedPathCounterfactualPanel.svelte")
]);
const graphApp = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");

test("task prerequisite diagnostics disclose long lists progressively across analysis panels", () => {
  assert.match(contextual, /items=\{requirementReasons\} label="missing prerequisites"/);
  assert.match(integrity, /items=\{requirementReasons\} label="missing prerequisites"/);
  assert.match(integrity, /items=\{repairRequirementReasons\} label="repair prerequisites"/);
  assert.match(motif, /items=\{selectedRequirementReasons\} label="missing prerequisites"/);
  assert.match(motif, /items=\{signedTriadRequirementReasons\} label="triad prerequisites"/);
  assert.match(structural, /items=\{taskRequirementReasons\} label="missing requirements for this analysis"/);
  assert.match(typedPathCounterfactual, /items=\{requirementReasons\} label="path prerequisites"/);
  assert.match(graphApp, /describeMissingRepairAttributeMappings\(\{\s*nodeAttributes: missingNodeAttributes,\s*edgeAttributes: missingEdgeAttributes\s*\}\)/);
  assert.doesNotMatch(contextual + integrity + motif + structural + typedPathCounterfactual,
    /#each (?:requirementReasons|repairRequirementReasons|selectedRequirementReasons|signedTriadRequirementReasons|taskRequirementReasons) as reason|requirementReasons\.join\("; "\)/);
});
