import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { getStructuralTaskQuestion } from "../src/lib/kliqueasp/graph/structuralTaskQuestion.ts";

const base = {
  parameter: 2,
  directedGraph: false,
  kCoreMode: "",
  pathTemporalSemantics: "static",
  strictTemporalOrder: false
};

test("structural task questions cover every primary task with its selected parameter", () => {
  const cases = [
    ["kPlex", "largest k-plex", "s=2"],
    ["maximalKPlex", "cannot be extended", "s=2"],
    ["kCore", "k-core", "k=2"],
    ["components", "maximal connected components", "undirected"],
    ["weakComponents", "edge direction is ignored", ""],
    ["strongComponents", "mutually reachable", "direction"],
    ["path", "shortest path", "within 2 edges"],
    ["typedPath", "simple path", "selected type sequence"],
    ["dominatingSet", "smallest set of candidates", "target nodes"],
    ["minimumNodeSeparator", "smallest number of removable nodes", "terminals"],
    ["minimumCostNodeSeparator", "lowest total cost", "removable nodes"],
    ["minimumEdgeSeparator", "fewest edges", "cut"],
    ["minimumCostEdgeSeparator", "lowest total cost", "cut"],
    ["communities", "maximizes modularity", "configured bounds and constraints"]
  ];
  for (const [task, ...phrases] of cases) {
    const question = getStructuralTaskQuestion({ ...base, task });
    for (const phrase of phrases) assert.ok(question.includes(phrase), `${task}: ${question}`);
    assert.ok(question.endsWith("?"), `${task} must be presented as a question`);
  }
});

test("directed k-core and typed-path questions expose the selected degree and temporal semantics", () => {
  assert.match(getStructuralTaskQuestion({
    ...base,
    task: "kCore",
    directedGraph: true,
    kCoreMode: "in"
  }), /predecessors/);
  assert.match(getStructuralTaskQuestion({
    ...base,
    task: "kCore",
    directedGraph: true,
    kCoreMode: "out"
  }), /successors/);
  assert.match(getStructuralTaskQuestion({
    ...base,
    task: "kCore",
    directedGraph: true,
    kCoreMode: "mutual"
  }), /mutual neighbors/);
  assert.match(getStructuralTaskQuestion({ ...base, task: "typedPath", pathTemporalSemantics: "coValid" }), /valid at the same instant/);
  assert.match(getStructuralTaskQuestion({ ...base, task: "typedPath", pathTemporalSemantics: "orderedByStart" }), /non-decreasing/);
  assert.match(getStructuralTaskQuestion({
    ...base,
    task: "typedPath",
    pathTemporalSemantics: "orderedByStart",
    strictTemporalOrder: true
  }), /strictly increasing/);
});

test("the structural panel displays the question generated from its active task settings", async () => {
  const panel = await readFile(new URL("../src/lib/kliqueasp/components/StructuralAnalysisPanel.svelte", import.meta.url), "utf8");
  assert.match(panel, /taskQuestion = getStructuralTaskQuestion\(/);
  assert.match(panel, /<p class="panel-description">\{taskQuestion\}<\/p>/);
  assert.doesNotMatch(panel, /Is there a simple path between the two terminals that follows the selected type sequence/);
});
