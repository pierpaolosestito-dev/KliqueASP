import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { buildAspFactsFromGraph, normalizeGraphData } from "../src/lib/kliqueasp/graph/graphModel.ts";
import {
  buildGraph2DAbsenceLinks,
  buildGraph2DScene,
  buildGraph2DSvg,
  estimateGraph2DSceneSize,
  formatGraph2DSceneCountSummary
} from "../src/lib/kliqueasp/graph/graph2dExport.ts";
import { graphDisplayLinkMatchesIdentities } from "../src/lib/kliqueasp/graph/graphVisualization.ts";
import {
  buildMaximumKPlexProgram,
  buildMaximalKPlexProgram,
  getStructuralSolverOptions,
  getStructuralEdgeIdentity,
  parseWitnessKPlexExplanations,
  parseWitnessMaximalKPlexExplanations
} from "../src/lib/kliqueasp/graph/structuralTasks.ts";
import { createClingoWasmRunner } from "./helpers/clingoWasm.mjs";

test("an ASP 2-plex witness exports observed edges and absent pairs as different evidence", async () => {
  const graph = normalizeGraphData({
    nodes: ["a", "b", "c", "d"].map((id) => ({ id, label: id.toUpperCase() })),
    edges: [
      { id: "ab", source: "a", target: "b" },
      { id: "bc", source: "b", target: "c" },
      { id: "cd", source: "c", target: "d" },
      { id: "da", source: "d", target: "a" },
      { id: "aa", source: "a", target: "a" }
    ]
  });
  const asp = buildAspFactsFromGraph(graph);
  const result = await (await createClingoWasmRunner()).run(`${asp.facts.trim()}\n\n${buildMaximalKPlexProgram(2)}`);
  assert.equal(result.Result, "SATISFIABLE", result.Error ?? JSON.stringify(result));

  const witnesses = parseWitnessMaximalKPlexExplanations(
    result.Call?.[0]?.Witnesses,
    asp.reverseIndex
  );
  const witness = witnesses.find((item) => item.nodeIds.length === 4);
  assert.ok(witness, "ASP must return the full maximal 2-plex on the four-cycle");
  assert.deepEqual(witness.missingTiePairs, [["a", "c"], ["b", "d"]]);

  const observedEdgeIds = graph.links
    .filter((link) => link.source !== link.target && witness.nodeIds.includes(String(link.source)) && witness.nodeIds.includes(String(link.target)))
    .map((link) => getStructuralEdgeIdentity(link));
  const threeDHighlightedLinks = graph.links.filter((link) =>
    graphDisplayLinkMatchesIdentities(link, new Set(observedEdgeIds), getStructuralEdgeIdentity));
  const absentLinks = buildGraph2DAbsenceLinks(witness.missingTiePairs, {
    scope: "k-plex-s2",
    description: "Absent in the analyzed projection; allowed by the 2-plex.",
    reservedSourceIds: graph.links.map((link) => link.sourceId ?? link.analysis?.id).filter(Boolean)
  });
  const inputs = [...graph.links, ...absentLinks];
  const scene = buildGraph2DScene(graph.nodes, inputs, {
    mode: "witness",
    graphDirection: "undirected",
    highlightedNodeIds: witness.nodeIds,
    highlightedEdgeIds: observedEdgeIds,
    nodeAnnotations: Object.fromEntries(witness.nodeIds.map((id) => [id, "k-plex member"]))
  });
  const svg = buildGraph2DSvg(scene, {
    showAnnotations: true,
    showLegend: true,
    resultLabel: "Inclusion-maximal k-plex selected",
    completionLabel: "Inclusion-maximality verified"
  });

  assert.equal(scene.nodes.length, 4);
  assert.equal(scene.links.length, 6);
  assert.equal(scene.links.filter((link) => !link.absence).length, 4);
  assert.equal(scene.links.filter((link) => link.absence).length, 2);
  assert.ok(scene.links.every((link) => link.selected && !link.contextOnly));
  assert.equal(threeDHighlightedLinks.length, 4,
    "l'highlight 3D deve includere le adiacenze osservate e ignorare i cappi esclusi dalla semantica k-plex");
  assert.ok(threeDHighlightedLinks.every((link) => link.source !== link.target));
  assert.ok(scene.links.filter((link) => link.absence).every((link) => !link.hypothetical && !link.directed));
  assert.equal(estimateGraph2DSceneSize(graph.nodes, inputs, {
    mode: "witness",
    highlightedNodeIds: witness.nodeIds,
    highlightedEdgeIds: observedEdgeIds
  }).edgeCount, 6);
  assert.equal(estimateGraph2DSceneSize(graph.nodes, inputs, { mode: "projection" }).edgeCount, 5,
    "assenze visuali non devono diventare archi nella proiezione completa");
  assert.equal(formatGraph2DSceneCountSummary(4, 4, 0, 2),
    "4 nodes · 4 observed edges · 2 non-adjacent pairs");
  assert.match(svg, /4 observed edges · 2 non-adjacent pairs/);
  assert.match(svg, /Inclusion-maximal k-plex selected/);
  assert.match(svg, /Inclusion-maximality verified/);
  assert.doesNotMatch(svg, /cardinalit\u00e0 massima|Ottimo provato/);
  assert.match(svg, /Non-adjacent pairs/);
  assert.match(svg, /Non-adjacent pair: A — C/);
  assert.match(svg, /not observed edges or proposals/);
  assert.match(svg, /With incomplete data, a pair without an edge may indicate an undocumented relation/);
  assert.doesNotMatch(svg, /Proposta ipotetica/);

  const projection = buildGraph2DScene(graph.nodes, inputs, { mode: "projection" });
  assert.equal(projection.links.length, 5);
  assert.ok(projection.links.every((link) => !link.absence));
});

test("absence markers are canonicalized, deduplicated, and kept out of source identity collisions", () => {
  const baseId = "graph2d-absence:k-plex-s2:%5B%22a%22%2C%22c%22%5D";
  const links = buildGraph2DAbsenceLinks([["c", "a"], ["a", "c"], ["d", "b"]], {
    scope: "k-plex-s2",
    description: "absence in the analyzed graph",
    reservedSourceIds: [baseId]
  });

  assert.equal(links.length, 2);
  assert.deepEqual(links.map(({ source, target }) => [source, target]), [["a", "c"], ["b", "d"]]);
  assert.equal(links[0].sourceId, `${baseId}:1`);
  assert.ok(links.every((link) => link.absence === true && link.hypothetical !== true));
});

test("the selected k-plex missing-pair evidence reaches the 3D highlight and 2D export flows", async () => {
  const graphApp = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");
  const structuralPanel = await readFile(new URL("../src/lib/kliqueasp/components/StructuralAnalysisPanel.svelte", import.meta.url), "utf8");
  const exportPanel = await readFile(new URL("../src/lib/kliqueasp/components/Graph2DExportPanel.svelte", import.meta.url), "utf8");

  assert.match(structuralPanel, /dispatch\("highlightKPlexWitness", \{\s*nodeIds,\s*missingTiePairs: kPlexMissingPairsBySet\[nextKplexSignature\] \?\? \[\],/);
  assert.match(graphApp, /on:highlightKPlexWitness=\{\(event\) => highlightKPlexWitness\(event\.detail\)\}/);
  const highlightStart = graphApp.indexOf("function highlightKPlexWitness(witness:");
  const highlightEnd = graphApp.indexOf("\n  function highlightTypedMotif", highlightStart);
  assert.ok(highlightStart >= 0 && highlightEnd > highlightStart);
  const handler = graphApp.slice(highlightStart, highlightEnd);
  assert.match(handler, /buildGraph2DAbsenceLinks\(missingTiePairs/);
  assert.match(handler, /highlightedEdgeIds = new Set\(observedLinks\.map/);
  assert.match(handler, /refreshLinkVisuals\(\)/);
  assert.match(exportPanel, /sceneAbsenceCount/);
  assert.match(exportPanel, /non-adjacent pairs in the current projection, not observed or proposed edges/);
  assert.match(exportPanel, /describeNonAdjacencyScope\(\)/);
  assert.match(structuralPanel, /describeNonAdjacencyScope\(\)/);
  assert.match(exportPanel, /inputAbsenceCount = links\.filter/);
  assert.match(exportPanel, /inputObservedCount = Math\.max\(0, links\.length - inputHypotheticalCount - inputAbsenceCount\)/);
  assert.match(exportPanel, /formatGraph2DSceneCountSummary\(\s*nodes\.length,\s*inputObservedCount,\s*inputHypotheticalCount/);
});

test("l'export distingue un k-plex massimale più piccolo del k-plex massimo", async () => {
  const nodes = ["a", "b", "c", "d", "e", "f", "g"];
  const edges = [
    ["a", "b"], ["a", "c"], ["b", "c"],
    ["d", "e"], ["d", "f"], ["d", "g"], ["e", "f"], ["e", "g"], ["f", "g"]
  ];
  const graph = normalizeGraphData({
    nodes: nodes.map((id) => ({ id, label: `Nodo ${id.toUpperCase()}` })),
    edges: edges.map(([source, target], index) => ({ id: `e${index + 1}`, source, target }))
  });
  const asp = buildAspFactsFromGraph(graph);
  const runner = await createClingoWasmRunner();
  const maximumResult = await runner.run(
    `${asp.facts.trim()}\n\n${buildMaximumKPlexProgram(1)}`,
    getStructuralSolverOptions("kPlex")
  );
  assert.equal(maximumResult.Result, "OPTIMUM FOUND", maximumResult.Error ?? JSON.stringify(maximumResult));
  const maximumSets = parseWitnessKPlexExplanations(maximumResult.Call?.[0]?.Witnesses, asp.reverseIndex);
  const maximumCardinality = Math.max(...maximumSets.map(({ nodeIds }) => nodeIds.length));
  assert.equal(maximumCardinality, 4);

  const maximalResult = await runner.run(
    `${asp.facts.trim()}\n\n${buildMaximalKPlexProgram(1)}`,
    getStructuralSolverOptions("maximalKPlex")
  );
  assert.equal(maximalResult.Result, "SATISFIABLE", maximalResult.Error ?? JSON.stringify(maximalResult));
  const maximalSets = parseWitnessMaximalKPlexExplanations(maximalResult.Call?.[0]?.Witnesses, asp.reverseIndex);
  const smallerMaximal = maximalSets.find(({ nodeIds }) => nodeIds.length === 3);
  assert.ok(smallerMaximal, "il triangolo disconnesso dal K4 deve risultare massimale per inclusione");
  assert.ok(smallerMaximal.nodeIds.length < maximumCardinality,
    "massimale per inclusione non implica cardinalita massima");
  assert.deepEqual(smallerMaximal.nodeIds, ["a", "b", "c"]);
  assert.deepEqual(smallerMaximal.missingTiePairs, []);
  assert.deepEqual(smallerMaximal.candidateNodeIds, ["d", "e", "f", "g"]);

  const nodeAnnotations = Object.fromEntries(smallerMaximal.nodeIds.map((id) => [id, "k-plex member"]));
  const scene = buildGraph2DScene(graph.nodes, graph.links, {
    mode: "witness",
    graphDirection: "undirected",
    highlightedNodeIds: smallerMaximal.nodeIds,
    nodeAnnotations
  });
  const graphApp = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");
  assert.match(graphApp, /witness\.task === "maximalKPlex"[\s\S]*?Maximal k-plex selected[\s\S]*?:[\s\S]*?Maximum-cardinality k-plex selected/);
  const svg = buildGraph2DSvg(scene, {
    showAnnotations: true,
    resultLabel: "Maximal k-plex selected · s=1 · 3 nodes",
    completionLabel: "Enumeration of maximal k-plexes complete"
  });

  assert.deepEqual(scene.nodes.map(({ id }) => id), ["a", "b", "c"]);
  assert.equal(scene.links.length, 3);
  assert.match(svg, /Maximal k-plex selected/);
  assert.match(svg, /Enumeration of maximal k-plexes complete/);
  assert.doesNotMatch(svg, /cardinalit\u00e0 massima|Ottimo provato/);
});
