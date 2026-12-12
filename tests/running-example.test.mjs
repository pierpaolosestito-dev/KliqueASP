import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { normalizeGraphData, buildAspFactsFromGraph } from "../src/lib/kliqueasp/graph/graphModel.ts";
import { filterLinksByProvenanceScenario } from "../src/lib/kliqueasp/graph/provenance.ts";

const load = async (name) => JSON.parse(await readFile(new URL(`../src/lib/kliqueasp/data/examples/${name}`, import.meta.url), "utf8"));
const [data, config] = await Promise.all([load("running-example.json"), load("running-example.config.json")]);
const graph = normalizeGraphData(data, config);
const pairs = (links) => links.map((l) => [l.source, l.target].sort().join("–")).sort();

test("the running example of the paper loads without errors", () => {
  assert.equal(graph.valid, true);
  assert.deepEqual(graph.diagnostics.filter((d) => d.severity === "error"), []);
  assert.deepEqual(graph.nodes.map((n) => n.id).sort(), ["a", "b", "c", "d", "u"]);
  assert.equal(graph.links.length, 7);
});

test("its facts carry no provenance, as in the application", () => {
  const { facts } = buildAspFactsFromGraph(graph, undefined, { includeEdgeProvenance: false });
  assert.doesNotMatch(facts, /provenance/);
  assert.match(facts, /\bnode\(/);
});

test("the two declared worlds keep the records of their source", () => {
  const scenarios = config.graphAnalysis.provenanceScenarios;
  const world = (id) => filterLinksByProvenanceScenario(graph.links, {
    ...scenarios.scenarios.find((s) => s.id === id),
    referenceMatching: scenarios.referenceMatching,
    unattributedEdges: scenarios.unattributedEdges
  });
  // survey: r1–r4; registry: r3, r5–r7 (r3 is attested by both sources).
  assert.equal(world("survey").length, 4);
  assert.equal(world("registry").length, 4);
  assert.ok(pairs(world("survey")).includes("a–b") && pairs(world("survey")).includes("b–c"));
  assert.ok(pairs(world("registry")).includes("a–u") && pairs(world("registry")).includes("c–u"));
});

test("its node icons are its own, not the Psychology case study's", async () => {
  const { existsSync } = await import("node:fs");
  const icons = Object.values(config.nodeTypes).map((t) => t.icon);
  assert.deepEqual(icons, ["assets/RunningExample/person.png", "assets/RunningExample/unit.png"]);
  for (const icon of icons) {
    assert.doesNotMatch(icon, /PsychologyHistoryGraph/);
    assert.ok(existsSync(new URL(`../static/${icon}`, import.meta.url)), `${icon} is missing from static/`);
  }
});

test("the counterfactual candidates are the two missing ties of the cohort", () => {
  assert.deepEqual(config.graphAnalysis.counterfactuals.edgeAdditions.map((e) => [e.sourceNodeId, e.targetNodeId, e.cost]),
    [["b", "d", 1], ["c", "d", 2]]);
});
