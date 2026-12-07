import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { buildAspFactsFromGraph, normalizeGraphData } from "../src/lib/kliqueasp/graph/graphModel.ts";
import { buildGraph2DScene, buildGraph2DSvg } from "../src/lib/kliqueasp/graph/graph2dExport.ts";
import { buildSignedTriadProgram, parseSignedTriadResults, prepareSignedTriads } from "../src/lib/kliqueasp/graph/signedTriadTask.ts";
import { getStructuralEdgeIdentity, hasCompleteModelEnumeration } from "../src/lib/kliqueasp/graph/structuralTasks.ts";
import { createClingoWasmRunner } from "./helpers/clingoWasm.mjs";

const config = {
  schemaVersion: 2,
  graphMapping: {
    node: { idField: "$.id", labelField: "$.label" },
    edge: {
      idField: "$.id",
      sourceField: "$.from",
      targetField: "$.to",
      direction: "undirected",
      identity: "multigraph",
      attributes: { polarity: "$.sign" }
    }
  },
  graphAnalysis: {
    signedTriads: { attribute: "polarity", positiveValues: ["+"], negativeValues: ["-"] }
  }
};

test("an ASP signed triad exports only its dyads with polarity and source ID", async () => {
  const graph = normalizeGraphData({
    nodes: ["a", "b", "c", "x", "y"].map((id) => ({ id, label: id.toUpperCase() })),
    edges: [
      { id: "ab-positive", from: "a", to: "b", sign: "+" },
      { id: "ac-positive", from: "a", to: "c", sign: "+" },
      { id: "bc-negative", from: "b", to: "c", sign: "-" },
      { id: "xy-unrelated", from: "x", to: "y", sign: "+" }
    ]
  }, config);
  assert.equal(graph.valid, true, JSON.stringify(graph.diagnostics));

  const facts = buildAspFactsFromGraph(graph);
  const preparation = prepareSignedTriads(
    config.graphAnalysis.signedTriads,
    graph.schemaVersion,
    graph.direction,
    graph.nodes,
    graph.links,
    new Set(["polarity"])
  );
  assert.equal(preparation.available, true, JSON.stringify(preparation.reasons));

  const result = await (await createClingoWasmRunner()).run(
    `${facts.facts}\n${buildSignedTriadProgram(preparation)}`
  );
  assert.equal(result.Result, "SATISFIABLE", result.Error ?? JSON.stringify(result));
  assert.equal(hasCompleteModelEnumeration(result), true);

  const [triad] = parseSignedTriadResults(result.Call?.[0]?.Witnesses, facts.reverseIndex, preparation.dyads);
  assert.ok(triad);
  assert.deepEqual(triad.nodeIds, ["a", "b", "c"]);
  assert.equal(triad.balanced, false);
  assert.equal(triad.negativeDyadCount, 1);

  const sourceEdgeIds = new Set(triad.dyads.flatMap((dyad) => dyad.edgeRecords.map((record) => record.id)));
  const edgeIdentities = new Set(graph.links
    .filter((link) => sourceEdgeIds.has(String(link.sourceId)))
    .map((link) => getStructuralEdgeIdentity(link)));
  assert.equal(edgeIdentities.size, 3, "all and only the three ASP dyads of the witness must have source identities");

  const edgeAnnotations = Object.fromEntries(triad.dyads.flatMap((dyad) => dyad.edgeRecords.map((record) => [
    `source:${record.id}`,
    dyad.polarity === "positive"
      ? { label: "Positive", description: "Positive polarity of the dyad", color: "#16834a" }
      : { label: "Negative", description: "Negative polarity of the dyad", color: "#b4233c", dashPattern: "dashed" }
  ])));
  const scene = buildGraph2DScene(graph.nodes, graph.links, {
    mode: "witness",
    graphDirection: "undirected",
    highlightedNodeIds: triad.nodeIds,
    highlightedEdgeIds: edgeIdentities,
    nodeAnnotations: Object.fromEntries(triad.nodeIds.map((nodeId, index) => [
      nodeId,
      `Node ${index + 1} · unbalanced triad`
    ])),
    edgeAnnotations
  });
  const svg = buildGraph2DSvg(scene, {
    title: "Signed triad",
    scope: "Current projection",
    resultLabel: "Unbalanced signed triad · nodes and polarity highlighted",
    completionLabel: "Complete enumeration · 1 triad classified",
    showLegend: true,
    showAnnotations: true
  });

  assert.deepEqual(scene.nodes.map((node) => node.id), ["a", "b", "c"]);
  assert.equal(scene.links.length, 3);
  assert.ok(scene.links.every((link) => link.selected && !link.contextOnly && !link.directed));
  assert.equal(scene.links.filter((link) => link.annotation?.label === "Positive").length, 2);
  assert.equal(scene.links.filter((link) => link.annotation?.label === "Negative").length, 1);
  assert.equal(scene.links.find((link) => link.annotation?.label === "Negative")?.annotation?.dashPattern, "dashed");
  assert.match(svg, /Unbalanced signed triad/);
  assert.match(svg, /Complete enumeration · 1 triad classified/);
  assert.match(svg, /Positive/);
  assert.match(svg, /Negative/);
  assert.match(svg, /bc-negative/);
  assert.doesNotMatch(svg, /xy-unrelated/);
  assert.match(svg, /unbalanced triad/);
  const accessibleDescription = svg.match(/<desc[^>]*>(.*?)<\/desc>/)?.[1] ?? "";
  assert.match(accessibleDescription, /Positive polarity of the dyad/);
  assert.match(accessibleDescription, /Negative polarity of the dyad/);
});

test("a triad click uses record identities and attaches polarity annotations to the 2D graph", async () => {
  const graphApp = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");
  const motifPanel = await readFile(new URL("../src/lib/kliqueasp/components/MotifAnalysisPanel.svelte", import.meta.url), "utf8");

  assert.match(motifPanel, /dispatch\("highlightSignedTriad", triad\)/);
  assert.match(graphApp, /on:highlightSignedTriad=\{\(event\) => showSignedTriadInGraph\(event\.detail as SignedTriadResult\)\}/);
  const handlerStart = graphApp.indexOf("function showSignedTriadInGraph(");
  const handlerEnd = graphApp.indexOf("\n  function clearSignedTriadGraphFocus", handlerStart);
  assert.ok(handlerStart >= 0 && handlerEnd > handlerStart);
  const handler = graphApp.slice(handlerStart, handlerEnd);
  assert.match(handler, /dyad\.edgeRecords\.map\(\(record\) => getStructuralEdgeIdentity/);
  assert.match(handler, /highlightedEdgeIds = edgeIdentities/);
  assert.match(handler, /dyad\.polarity === "positive"[\s\S]*?label: "Positive"[\s\S]*?label: "Negative"/);
  assert.match(handler, /Positive polarity of the dyad/);
  assert.match(handler, /Negative polarity of the dyad/);
  assert.match(handler, /graph2DHypotheticalLinks = \[\]/);
});
