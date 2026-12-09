import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildContextualCliqueGraph2DOverlay } from "../src/lib/kliqueasp/graph/contextualCliqueGraph2D.ts";
import { buildGraph2DScene, buildGraph2DSvg } from "../src/lib/kliqueasp/graph/graph2dExport.ts";
import { buildAspFactsFromGraph, normalizeGraphData } from "../src/lib/kliqueasp/graph/graphModel.ts";
import { parseKliqueAspProject } from "../src/lib/kliqueasp/graph/projectFile.ts";
import {
  buildContextualCliqueIncidenceIndex,
  buildContextualCliqueProgram,
  parseContextualCliqueResults,
  validateContextualCliqueConfig
} from "../src/lib/kliqueasp/graph/contextualCliqueTask.ts";
import { createClingoWasmRunner } from "./helpers/clingoWasm.mjs";
import { readMotifPanelSource } from "./helpers/motifPanelSource.mjs";

const motifPanelSource = await readMotifPanelSource();

const projectFixture = parseKliqueAspProject(JSON.parse(readFileSync(new URL("./fixtures/contextual-clique-project.json", import.meta.url), "utf8")));
const config = validateContextualCliqueConfig(projectFixture.graphConfig.graphAnalysis.contextualClique);
function makeGraph() {
  return normalizeGraphData(projectFixture.graphData, projectFixture.graphConfig);
}

test("un risultato clingo contestuale diventa un export 2D con soli nodi e archi witness reali", async () => {
  const graph = makeGraph();
  assert.equal(graph.valid, true, JSON.stringify(graph.diagnostics));
  const facts = buildAspFactsFromGraph(graph);
  const incidenceIndex = buildContextualCliqueIncidenceIndex(graph, config, facts.indexByNodeId);
  const program = buildContextualCliqueProgram(config, graph.direction);
  const runner = await createClingoWasmRunner();
  const solved = await runner.run(`${facts.facts}\n${program}`, ["--opt-mode=optN"]);
  assert.equal(solved.Result, "OPTIMUM FOUND", solved.Error ?? JSON.stringify(solved));

  const results = parseContextualCliqueResults(
    solved.Call?.[0]?.Witnesses,
    facts.reverseIndex,
    facts.reverseSourceIndex,
    incidenceIndex,
    config.minimumSize
  );
  const result = results[0];
  assert.ok(result, "clingo must return a verified contextual group");
  assert.deepEqual(result.sourceNodeIds.sort(), ["p1", "p2", "p3"]);

  const overlay = buildContextualCliqueGraph2DOverlay(result, graph.links);
  const scene = buildGraph2DScene(graph.nodes, graph.links, {
    mode: "witness",
    graphDirection: graph.direction,
    highlightedNodeIds: overlay.nodeIds,
    highlightedEdgeIds: overlay.edgeIds,
    nodeAnnotations: overlay.nodeAnnotations,
    edgeAnnotations: overlay.edgeAnnotations
  });
  const expectedNodeIds = [...new Set([
    ...result.nodeIds,
    ...result.pairWitnesses.map(({ contextNodeId }) => contextNodeId)
  ])].sort();
  const expectedEdgeIds = [...new Set(result.pairWitnesses.flatMap(({ supportingEdges }) =>
    supportingEdges.map(({ edgeId }) => edgeId)
  ))].sort();

  assert.deepEqual(scene.nodes.map(({ id }) => id).sort(), expectedNodeIds);
  assert.deepEqual(scene.links.map(({ id }) => id).sort(), expectedEdgeIds);
  assert.equal(scene.nodes.some(({ label }) => label === "Persona esclusa"), false);
  assert.ok(scene.nodes.filter(({ id }) => result.nodeIds.includes(id))
    .every(({ annotation }) => annotation.includes("Focal node of the contextual group")));
  assert.ok(scene.nodes.filter(({ id }) => result.pairWitnesses.some((pair) => pair.contextNodeId === id))
    .every(({ annotation }) => annotation.includes("Context supporting a pair")));
  assert.ok(scene.links.every(({ selected, type, annotation }) =>
    selected && type === "person-place" && annotation?.label === "Contextual support relation"));

  const svg = buildGraph2DSvg(scene, {
    showLabels: true,
    showNodeIds: true,
    showAnnotations: true,
    showLegend: true,
    resultLabel: overlay.resultLabel,
    completionLabel: "Optimum proven · complete enumeration of the optima"
  });
  assert.match(svg, /Contextual group · 3 focal nodes/);
  assert.match(svg, /complete enumeration of the optima/);
  assert.match(svg, /Persona 1/);
  assert.match(svg, /Luogo A/);
  assert.match(svg, /Contextual support relation/);
  assert.doesNotMatch(svg, /Persona esclusa/);
});

test("un nodo che ha entrambi i ruoli mantiene tutte le annotazioni", () => {
  const overlay = buildContextualCliqueGraph2DOverlay({
    nodeIds: ["n1", "n2", "n3"],
    sourceNodeIds: ["n1", "n2", "n3"],
    pairWitnesses: [{
      focusNodeIds: ["n1", "n2"],
      focusSourceIds: ["n1", "n2"],
      contextNodeId: "n1",
      contextSourceId: "n1",
      supportingEdges: []
    }]
  }, []);
  assert.match(overlay.nodeAnnotations.n1, /Focal node of the contextual group/);
  assert.match(overlay.nodeAnnotations.n1, /Context supporting a pair/);
});

test("il comando contestuale collega l'evidenza alla vista 2D e all'export", () => {
  const graphApp = readFileSync(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");
  const panel = readFileSync(new URL("../src/lib/kliqueasp/components/ContextualCliquePanel.svelte", import.meta.url), "utf8");
  const start = graphApp.indexOf("  function highlightContextualClique(");
  const end = graphApp.indexOf("\n  function ", start + 1);
  const handler = graphApp.slice(start, end);

  assert.notEqual(start, -1, "GraphApp must define the contextual result handler");
  assert.match(handler, /buildContextualCliqueGraph2DOverlay\(result, data\?\.links \?\? \[\]\)/);
  assert.doesNotMatch(handler, /showGraph2DExportPanel\s*=\s*true/, "selecting a result highlights it; the 2D export opens only from its 2D action");
  assert.match(handler, /graph2DOverlayResultLabel\s*=\s*overlay\.resultLabel/);
  assert.doesNotMatch(panel, /Highlight in 3D and open the 2D view/, "selecting a group highlights it; the 2D download is an explicit action");
  assert.match(panel, /class="group-row" aria-pressed=\{selectedResultKey === pairWitnessKey\(result\)\} on:click=\{\(\) => highlight\(result\)\}/);
  assert.match(panel, /\{#if selectedResultKey === pairWitnessKey\(result\)\}[\s\S]*?<ResultActions resultName=\{`contextual group \$\{index \+ 1\}`\}[^>]*on:export2D/);
  assert.match(panel, /aria-pressed=\{selectedResultKey === pairWitnessKey\(result\)\}/);
  assert.match(panel, /selectedResultKey = pairWitnessKey\(result\);\s+dispatch\("highlight", result\)/);
  assert.match(panel, /if \(results !== previousResults\)[\s\S]*?selectedResultKey = null/);
  assert.match(panel, /function criteriaChanged\(\)[\s\S]*?selectedResultKey = null/);
  assert.match(panel, /\.group-row\[aria-pressed="true"\]/);
});

test("cambiare i criteri contestuali scarta i risultati e il witness della ricerca precedente", () => {
  const graphApp = readFileSync(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");
  const motifPanel = motifPanelSource;
  const panel = readFileSync(new URL("../src/lib/kliqueasp/components/ContextualCliquePanel.svelte", import.meta.url), "utf8");
  const clearStart = graphApp.indexOf("  function clearContextualCliqueResultAndFocus() {");
  const clearEnd = graphApp.indexOf("\n  }", clearStart);
  const clearHandler = graphApp.slice(clearStart, clearEnd);

  assert.match(panel, /bind:value=\{selectedGroup\}[^>]*on:change=\{criteriaChanged\}/);
  assert.match(panel, /bind:checked=\{enumerateAllOptima\}[^>]*on:change=\{criteriaChanged\}/);
  assert.match(panel, /if \(hasRun \|\| results\.length > 0\) criteriaChangedAfterRun = true/);
  assert.match(panel, /Criteria changed: run the search again to update the result/);
  assert.match(panel, /criteriaChangedAfterRun = false;\s+expandedResultKey = null;\s+selectedResultKey = null;\s+dispatch\("run"/);
  assert.match(motifPanel, /on:criteriaChange=\{\(\) => dispatch\("clearContextualClique"\)\}/);
  assert.match(graphApp, /on:clearContextualClique=\{clearContextualCliqueResultAndFocus\}/);
  assert.match(clearHandler, /clearContextualCliqueAnalysis\(\);/);
  assert.match(clearHandler, /clearGraphAnalysisFocus\(\);/);
});
