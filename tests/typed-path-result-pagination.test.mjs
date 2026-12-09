import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { readStructuralPanelSource } from "./helpers/structuralPanelSource.mjs";

const panel = await readFile(new URL("../src/lib/kliqueasp/components/TypedPathCounterfactualPanel.svelte", import.meta.url), "utf8");
const structuralPanel = await readStructuralPanelSource();

test("typed-path witnesses and temporal steps use bounded progressive lists", () => {
  assert.match(panel, /import ProgressiveList from "\.\/ProgressiveList\.svelte"/);
  assert.match(panel, /items=\{whyNot\.walk\.nodeIds\}[^>]*label="prefix nodes"/);
  assert.match(panel, /items=\{proposal\.path\.nodeIds\}[^>]*label="path nodes"/);
  assert.match(panel, /items=\{whyNot\.startTimeValuesByStep\}/);
  assert.match(panel, /items=\{proposal\.path\.startTimeValuesByStep\}/);
  assert.match(panel, /items=\{whyNot\.repeatedNodeIds\}[^>]*label="revisited nodes"/);
  assert.doesNotMatch(panel, /repeatedNodeIds\.slice\(0, 20\)/);
  assert.doesNotMatch(panel, /candidateEdgeIds\.slice\(0, 20\)/);
  assert.doesNotMatch(panel, /walk\.nodeIds\.map\(nodeLabel\)\.join/);
  assert.doesNotMatch(panel, /proposal\.path\.nodeIds\.map\(nodeLabel\)\.join/);
});

test("structural typed-path sequences, start times, and edge provenance stay paged", () => {
  // The typed path (at most 100 steps) is drawn as a node-edge sequence labelled with each step's type.
  assert.match(structuralPanel, /\{ label: pathEdgeTypeSequence\[step\] \?\? "", title: `Step \$\{step \+ 1\}/);
  assert.match(structuralPanel, /<PathSequence\s+nodes=\{pathSequenceNodes\(nodeSet\)\}\s+edges=\{pathSequenceEdges\(nodeSet\)\}/);
  assert.match(structuralPanel, /items=\{orderedStartTimes\}[^>]*label="validity start times in the result"/);
  assert.match(structuralPanel, /items=\{resultProvenanceEntries\}[^>]*label="declared sources of the edges"/);
  assert.match(structuralPanel, /items=\{stepProvenanceEntries\}[^>]*label="declared sources of the step"/);
  assert.match(structuralPanel, /items=\{supportingEdgeProvenance\}[^>]*label="provenance references"/);
  assert.doesNotMatch(structuralPanel, /pathEdgeTypeSequence\.join\(/);
  assert.doesNotMatch(structuralPanel, /startTimeValuesByStep[^\n]*\.join\(/);
  assert.doesNotMatch(structuralPanel, /Declared sources: \{edgeProvenanceSummary/);
});
