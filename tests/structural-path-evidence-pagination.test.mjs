import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { readStructuralPanelSource } from "./helpers/structuralPanelSource.mjs";

const panel = await readStructuralPanelSource();
const counterfactualPanel = await readFile(new URL("../src/lib/kliqueasp/components/StructuralCompletionCounterfactualPanel.svelte", import.meta.url), "utf8");

test("path certificates let users inspect every reachable node and supporting edge record", () => {
  assert.match(panel, /items=\{layer\.nodeIds\} resetKey=\{layer\} label=\{`nodes reachable within/);
  assert.match(panel, /items=\{layer\.nodeIds\} resetKey=\{typedPathNoRouteCertificate\} label=\{`nodes reachable after step/);
  assert.match(panel, /items=\{edgeIds\} resetKey=\{typedPathNoRouteCertificate\} label=\{`edge records of step/);
  assert.match(panel, /items=\{pathEdgeIdsByStep\[step\] \?\? \[\]\}/);
  assert.match(panel, /items=\{edgeIds\} resetKey=\{resultSignature\} label="edge records of the step"/);
  assert.match(panel, /items=\{nodeSet\} resetKey=\{resultSignature\} label="path nodes"/);
  assert.match(panel, /items=\{removedIds\} resetKey=\{resultSignature\} label=\{edgeTask \? "removed edges" : "removed nodes"\}/);
  assert.doesNotMatch(panel, /layer\.nodeIds\.slice\(0, 20\)/);
  assert.doesNotMatch(panel, /edgeIds\.slice\(0, 15\)/);
});

test("structural completion witnesses expose all blocker neighbors and core members", () => {
  assert.match(counterfactualPanel, /items=\{blocker\.unfillableMissingNeighborIds\}[^>]*label="nodes without a candidate edge"/);
  assert.match(counterfactualPanel, /items=\{blocker\.additionalCandidateNeighborIds\}[^>]*label="addable neighbors"/);
  assert.match(counterfactualPanel, /items=\{step\.survivingNeighborIds\}[^>]*label="neighbors still active"/);
  assert.match(counterfactualPanel, /items=\{proposal\.coreWitnessNodeIds\}[^>]*label="k-core witness nodes"/);
  assert.doesNotMatch(counterfactualPanel, /(?:unfillableMissingNeighborIds|additionalCandidateNeighborIds|survivingNeighborIds|coreWitnessNodeIds)\.slice\(0, 20\)/);
});
