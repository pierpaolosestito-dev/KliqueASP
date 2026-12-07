import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildGraphWitnessStatus } from "../src/lib/kliqueasp/graph/graphWitnessStatus.ts";

const graphApp = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");

test("highlight status describes node-only, edge-only, and mixed witnesses accurately", () => {
  assert.equal(buildGraphWitnessStatus(3, 0), "Result highlighted · 3 nodes");
  assert.equal(buildGraphWitnessStatus(0, 1), "Result highlighted · 1 edge");
  assert.equal(buildGraphWitnessStatus(2, 4), "Result highlighted · 2 nodes · 4 edges");
  assert.equal(buildGraphWitnessStatus(1, 1), "Result highlighted · 1 node · 1 edge");
});

test("highlight counts are formatted and invalid or zero-only inputs do not claim a witness", () => {
  assert.equal(buildGraphWitnessStatus(12500, Number.NaN), "Result highlighted · 12,500 nodes");
  assert.equal(buildGraphWitnessStatus(-1, 0), "No result highlighted");
});

test("the live graph status uses actual highlighted node and edge counts", () => {
  assert.match(graphApp, /buildGraphWitnessStatus\(cliqueNodes\.size, highlightedEdgeIds\.size\)/);
  assert.doesNotMatch(graphApp, /Result highlighted · \{cliqueNodes\.size\} nodes/);
});
