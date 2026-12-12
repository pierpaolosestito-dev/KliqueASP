import test from "node:test";
import assert from "node:assert/strict";
import { buildGraph2DStructuralResultLabel } from "../src/lib/kliqueasp/graph/graph2DStructuralSummary.ts";

test("etichetta s-plex massimi e massimali con parametro e gruppo", () => {
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "kPlex", parameter: 3, highlightedNodeCount: 5, highlightedEdgeCount: 6, group: "ricerca"
  }), "Maximum s-plex · s=3 · 5 highlighted nodes · group ricerca");
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "maximalKPlex", parameter: 2, highlightedNodeCount: 4, highlightedEdgeCount: 4
  }), "Maximal s-plex · s=2 · 4 highlighted nodes");
});

test("distingue un witness k-core dal profilo completo", () => {
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "kCore", parameter: 3, highlightedNodeCount: 4, highlightedEdgeCount: 6
  }), "k-core · k=3 · 4 highlighted nodes");
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "kCore", parameter: 3, highlightedNodeCount: 0, highlightedEdgeCount: 0, hasKCoreProfile: true, group: "coorte A"
  }), "Core profile on the current projection · group coorte A");
});

test("nomina le componenti secondo la semantica direzionale del task", () => {
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "components", highlightedNodeCount: 3, highlightedEdgeCount: 2
  }), "Connected component · 3 highlighted nodes");
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "weakComponents", highlightedNodeCount: 3, highlightedEdgeCount: 2
  }), "Weakly connected component · 3 highlighted nodes");
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "strongComponents", highlightedNodeCount: 2, highlightedEdgeCount: 1
  }), "Strongly connected component · 2 highlighted nodes");
});

test("descrive i cammini e conserva parametro, ordine e dominio", () => {
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "path", parameter: 6, highlightedNodeCount: 4, highlightedEdgeCount: 3, group: "A"
  }), "Selected minimum-edge-count path · 4 nodes in order · at most 6 edges · group A");
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "typedPath", highlightedNodeCount: 2, highlightedEdgeCount: 1
  }), "Selected typed path · 2 nodes in order");
});

test("descrive copertura, tagli e separatori, inclusi i terminali già separati", () => {
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "dominatingSet", highlightedNodeCount: 2, highlightedEdgeCount: 3, targetGroup: "studenti"
  }), "Minimum dominating set · 2 nodes selected · 3 supporting edges · target studenti");
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "minimumCostNodeSeparator", highlightedNodeCount: 1, highlightedEdgeCount: 0, minimumNodeRemovalCost: 7
  }), "Minimum-cost node separator · 1 node removed · total cost 7");
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "minimumCostNodeSeparator", highlightedNodeCount: 1, highlightedEdgeCount: 0,
    minimumNodeRemovalCost: 7, group: "coorte A"
  }), "Minimum-cost node separator · 1 node removed · total cost 7 · group coorte A");
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "minimumNodeSeparator", highlightedNodeCount: 1, highlightedEdgeCount: 0, minimumNodeRemovalCost: 7
  }), "Minimum separator by node count · 1 node removed");
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "minimumEdgeSeparator", highlightedNodeCount: 0, highlightedEdgeCount: 2, minimumCutCost: 4, group: "coorte A"
  }), "Minimum cut by edge count · 2 edges removed");
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "minimumCostEdgeSeparator", highlightedNodeCount: 0, highlightedEdgeCount: 2, minimumCutCost: 4, group: "coorte A"
  }), "Minimum-cost edge cut · 2 edges removed · total cost 4");
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "minimumNodeSeparator", highlightedNodeCount: 0, highlightedEdgeCount: 0
  }), "Terminals already disconnected · no node removed");
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "minimumCostEdgeSeparator", highlightedNodeCount: 0, highlightedEdgeCount: 0, minimumCutCost: 0
  }), "Terminals already disconnected · no edge removed · total cost 0");
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "minimumCostNodeSeparator", highlightedNodeCount: 0, highlightedEdgeCount: 0, minimumNodeRemovalCost: 0
  }), "Terminals already disconnected · no node removed · total cost 0");
});

test("mostra partizione e comunità selezionate senza inventare un witness", () => {
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "communities", highlightedNodeCount: 0, highlightedEdgeCount: 0,
    communityCount: 4, communityPartitionIndex: 1
  }), "Optimal partition 2 · 4 communities");
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "communities", highlightedNodeCount: 0, highlightedEdgeCount: 0,
    communityCount: 4, communityPartitionIndex: 1,
    modularity: 0.25, modularityResolution: "0.75", weightedModularity: true, group: "coorte A"
  }), "Optimal partition 2 · 4 communities · Qγ=0.2500 · γ=0.75 · weighted · group coorte A");
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "communities", highlightedNodeCount: 3, highlightedEdgeCount: 2,
    communityCount: 4, communityPartitionIndex: 1, communityIndex: 2,
    modularity: 0.25, modularityResolution: "0.75", weightedModularity: false
  }), "Community 3 highlighted · partition 2 · Qγ=0.2500 · γ=0.75 · unweighted");
  assert.equal(buildGraph2DStructuralResultLabel({
    task: "communities", highlightedNodeCount: 0, highlightedEdgeCount: 0, communityCount: 0
  }), null);
});
