import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  buildGraph2DComponentPresentation,
  buildGraph2DScene,
  buildGraph2DSvg
} from "../src/lib/kliqueasp/graph/graph2dExport.ts";
import { buildAspFactsFromGraph, normalizeGraphData } from "../src/lib/kliqueasp/graph/graphModel.ts";
import {
  buildConnectedComponentsProgram,
  buildStronglyConnectedComponentsProgram,
  buildWeaklyConnectedComponentsProgram,
  getStructuralSolverOptions,
  parseWitnessComponents,
  parseWitnessStrongComponents,
  parseWitnessWeakComponents
} from "../src/lib/kliqueasp/graph/structuralTasks.ts";
import { createClingoWasmRunner } from "./helpers/clingoWasm.mjs";

const graphConfig = (direction) => ({
  schemaVersion: 2,
  graphMapping: {
    edge: {
      idField: "$.id",
      sourceField: "$.from",
      targetField: "$.to",
      direction,
      identity: "multigraph"
    }
  }
});

async function solvePartition(graph, task, programBuilder, parser) {
  const asp = buildAspFactsFromGraph(graph);
  const result = await (await createClingoWasmRunner()).run(
    `${asp.facts.trim()}\n\n${programBuilder()}\n`,
    getStructuralSolverOptions(task)
  );
  assert.equal(result.Result, "SATISFIABLE", result.Error ?? JSON.stringify(result));
  return parser(result.Call?.[0]?.Witnesses, asp.reverseIndex);
}

const partitionLegend = (presentation, title) => ({
  title,
  items: presentation.legend,
  overflowLabel: "Other components"
});

test("the partition into connected components computed da clingo colors all groups in the export", async () => {
  const graph = normalizeGraphData({
    nodes: ["a", "b", "c", "d", "isolated"].map((id) => ({ id, label: `Nodo ${id}` })),
    edges: [
      { id: "ab", from: "a", to: "b" },
      { id: "cd", from: "c", to: "d" }
    ]
  }, graphConfig("undirected"));
  const components = await solvePartition(graph, "components", buildConnectedComponentsProgram, parseWitnessComponents);
  assert.deepEqual(components, [["a", "b"], ["c", "d"], ["isolated"]]);

  const presentation = buildGraph2DComponentPresentation(components);
  const scene = buildGraph2DScene(graph.nodes, graph.links, {
    graphDirection: graph.direction,
    nodeGroupIds: presentation.groupByNodeId,
    nodeColors: presentation.nodeColors
  });
  const svg = buildGraph2DSvg(scene, {
    showLegend: true,
    nodeGroupLegend: partitionLegend(presentation, "CONNECTED COMPONENTS"),
    resultLabel: "Partition into connected components"
  });

  assert.equal(scene.nodes.length, 5);
  assert.equal(new Set(scene.nodes.map((node) => node.color)).size, 3);
  assert.deepEqual(scene.nodes.map(({ id, nodeGroupId }) => [id, nodeGroupId]), [
    ["a", "p1"], ["b", "p1"], ["c", "p2"], ["d", "p2"], ["isolated", "p3"]
  ]);
  assert.equal(scene.links.length, 2);
  assert.match(svg, /CONNECTED COMPONENTS/);
  assert.match(svg, /Component 1/);
  assert.match(svg, /Component 3/);
  assert.match(svg, /graph-description[^>]*>[^<]*CONNECTED COMPONENTS: Component 1, Component 2, Component 3/);
});

test("weak and strong components keep directed semantics and restrict the legend to the witness", async () => {
  const graph = normalizeGraphData({
    nodes: ["a", "b", "c", "d", "e"].map((id) => ({ id, label: `Nodo ${id}` })),
    edges: [
      { id: "ab", from: "a", to: "b" },
      { id: "ba", from: "b", to: "a" },
      { id: "bc", from: "b", to: "c" },
      { id: "cd", from: "c", to: "d" },
      { id: "dc", from: "d", to: "c" },
      { id: "ee", from: "e", to: "e" }
    ]
  }, graphConfig("directed"));

  const weakComponents = await solvePartition(graph, "weakComponents", buildWeaklyConnectedComponentsProgram, parseWitnessWeakComponents);
  assert.deepEqual(weakComponents, [["a", "b", "c", "d"], ["e"]]);
  const weakPresentation = buildGraph2DComponentPresentation(weakComponents, "Weak component");
  const weakWitness = buildGraph2DScene(graph.nodes, graph.links, {
    mode: "witness",
    graphDirection: graph.direction,
    highlightedNodeIds: ["a", "b", "c", "d"],
    nodeGroupIds: weakPresentation.groupByNodeId,
    nodeColors: weakPresentation.nodeColors
  });
  const weakSvg = buildGraph2DSvg(weakWitness, {
    showLegend: true,
    nodeGroupLegend: partitionLegend(weakPresentation, "WEAK COMPONENTS"),
    resultLabel: "Weak component 1 evidenziato"
  });
  assert.deepEqual(weakWitness.nodes.map((node) => node.id), ["a", "b", "c", "d"]);
  assert.equal(weakWitness.links.length, 5);
  assert.ok(weakWitness.links.every((link) => link.directed));
  assert.match(weakSvg, /WEAK COMPONENTS/);
  assert.match(weakSvg, /Weak component 1/);
  assert.doesNotMatch(weakSvg, /Weak component 2/);

  const strongComponents = await solvePartition(graph, "strongComponents", buildStronglyConnectedComponentsProgram, parseWitnessStrongComponents);
  assert.deepEqual(strongComponents, [["a", "b"], ["c", "d"], ["e"]]);
  const strongPresentation = buildGraph2DComponentPresentation(strongComponents, "Strong component");
  const strongWitness = buildGraph2DScene(graph.nodes, graph.links, {
    mode: "witness",
    graphDirection: graph.direction,
    highlightedNodeIds: ["c", "d"],
    nodeGroupIds: strongPresentation.groupByNodeId,
    nodeColors: strongPresentation.nodeColors
  });
  const strongSvg = buildGraph2DSvg(strongWitness, {
    showLegend: true,
    nodeGroupLegend: partitionLegend(strongPresentation, "STRONG COMPONENTS"),
    resultLabel: "Strong component 2 evidenziato"
  });
  assert.deepEqual(strongWitness.nodes.map((node) => node.id), ["c", "d"]);
  assert.deepEqual(strongWitness.links.map((link) => link.id), ["cd", "dc"]);
  assert.ok(strongWitness.links.every((link) => link.directed));
  assert.match(strongSvg, /STRONG COMPONENTS/);
  assert.match(strongSvg, /Strong component 2/);
  assert.doesNotMatch(strongSvg, /Strong component 1|Strong component 3/);
  assert.doesNotMatch(strongSvg, /a &#183;|Nodo a|Nodo e/);
});

test("GraphApp passes the full partition of the three component tasks to the 2D panel", async () => {
  const [graphApp, exportPanel] = await Promise.all([
    readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8"),
    readFile(new URL("../src/lib/kliqueasp/components/Graph2DExportPanel.svelte", import.meta.url), "utf8")
  ]);
  assert.match(graphApp, /componentPartition=\{!graph2DOverlayResultLabel && showStructuralPanel && \["components", "weakComponents", "strongComponents"\]\.includes\(structuralStats\?\.task \?\? ""\) \? structuralResults : \[\]\}/);
  assert.match(graphApp, /STRONG COMPONENTS/);
  assert.match(graphApp, /WEAK COMPONENTS/);
  assert.match(graphApp, /CONNECTED COMPONENTS/);
  assert.match(exportPanel, /\$:\s*exportResultLabel\s*=\s*componentPartition\.length[\s\S]*?\$\{componentPartition\.length\} \$\{componentPartition\.length === 1 \? "component" : "components"\}/);
});

test("the component and relation legend stays within the narrow SVG limits", () => {
  const presentation = buildGraph2DComponentPresentation([["a"], ["b"]], "Weak component");
  const scene = buildGraph2DScene(
    [{ id: "a" }, { id: "b" }],
    [{ source: "a", target: "b", type: "relazione" }],
    {
      width: 300,
      height: 320,
      graphDirection: "directed",
      nodeGroupIds: presentation.groupByNodeId,
      nodeColors: presentation.nodeColors
    }
  );
  const svg = buildGraph2DSvg(scene, {
    showLegend: true,
    nodeGroupLegend: partitionLegend(presentation, "WEAK COMPONENTS")
  });
  const groupLegendY = Number(/<g transform="translate\(22, (\d+)\)"><rect width="250"/.exec(svg)?.[1]);
  const relationLegendY = Number(/<g transform="translate\(76, (\d+)\)"><rect width="202"/.exec(svg)?.[1]);
  assert.ok(Number.isFinite(groupLegendY) && groupLegendY > 0);
  assert.ok(Number.isFinite(relationLegendY) && relationLegendY > groupLegendY);
  assert.match(svg, /viewBox="0 0 300 320"/);
});
