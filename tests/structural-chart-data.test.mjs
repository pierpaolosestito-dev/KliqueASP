import assert from "node:assert/strict";
import test from "node:test";
import {
  OTHER_COMPONENTS_ID,
  countCoveredTargets,
  getNodeIdsAtCoreThreshold,
  modularityScaleDenominator,
  scaledModularityToDecimal,
  summarizeCoassignmentShares,
  summarizeCommunityContributions,
  summarizeComponentSizes,
  summarizeCoreNumberLevels,
  summarizeDominatingCoverageByNode,
  summarizeReachabilityLayers,
  summarizeSeparatorCosts
} from "../src/lib/kliqueasp/graph/structuralChartData.ts";

test("core number levels are ascending and carry the size of each c-core", () => {
  const levels = summarizeCoreNumberLevels({ a: 1, b: 3, c: 2, d: 3, e: 1 });
  assert.deepEqual(levels.map((level) => level.coreNumber), [1, 2, 3]);
  assert.deepEqual(levels.map((level) => level.nodeIds.length), [2, 1, 2]);
  assert.deepEqual(levels.map((level) => level.coreSize), [5, 3, 2]);
  assert.deepEqual(summarizeCoreNumberLevels(null), []);
  assert.deepEqual(getNodeIdsAtCoreThreshold({ a: 1, b: 3, c: 2 }, 2).sort(), ["b", "c"]);
});

test("component sizes keep the 10 largest and aggregate the rest as Other", () => {
  const components = Array.from({ length: 13 }, (_, index) => Array.from({ length: index + 1 }, (__, node) => `${index}-${node}`));
  const bars = summarizeComponentSizes(components, 10);
  assert.equal(bars.length, 11);
  assert.equal(bars[0].size, 13);
  assert.equal(bars[0].componentIndex, 12);
  const other = bars.at(-1);
  assert.equal(other.id, OTHER_COMPONENTS_ID);
  assert.equal(other.componentIndex, null);
  assert.equal(other.componentCount, 3);
  assert.equal(other.size, 1 + 2 + 3);
  assert.equal(summarizeComponentSizes([["a"], ["b", "c"]]).length, 2);
});

test("ties between components keep the result order", () => {
  const bars = summarizeComponentSizes([["a", "b"], ["c", "d"], ["e"]]);
  assert.deepEqual(bars.map((bar) => bar.componentIndex), [0, 1, 2]);
});

test("community contributions are converted to the decimal Qγ scale and sum to the modularity", () => {
  const partition = {
    communities: [["a", "b"], ["c"]],
    scaledScore: 30,
    communityContributions: [
      { communityId: "a", scaledContribution: 40 },
      { communityId: "c", scaledContribution: -10 }
    ]
  };
  const shares = summarizeCommunityContributions(partition, 5, 1);
  assert.equal(modularityScaleDenominator(5, 1), 100);
  assert.deepEqual(shares.map((share) => share.communityIndex), [0, 1]);
  assert.deepEqual(shares.map((share) => share.contribution), [0.4, -0.1]);
  assert.ok(Math.abs(shares.reduce((sum, share) => sum + share.contribution, 0) - partition.scaledScore / 100) < 1e-12);
  assert.deepEqual(summarizeCommunityContributions({ communities: [["a"]] }, 5, 1), []);
  assert.deepEqual(summarizeCommunityContributions(partition, 0, 1), []);
});

test("scaled modularity values become decimals only when both terms are defined", () => {
  assert.equal(scaledModularityToDecimal(25, 100), 0.25);
  assert.equal(scaledModularityToDecimal("-3", "12"), -0.25);
  assert.equal(scaledModularityToDecimal(null, 100), null);
  assert.equal(scaledModularityToDecimal(5, 0), null);
});

test("reachability layers are ordered by depth or step", () => {
  assert.deepEqual(
    summarizeReachabilityLayers([{ depth: 2, nodeIds: ["a", "b", "c"] }, { depth: 0, nodeIds: ["s"] }]),
    [{ depth: 0, count: 1 }, { depth: 2, count: 3 }]
  );
  assert.deepEqual(summarizeReachabilityLayers([{ step: 1, nodeIds: [] }]), [{ depth: 1, count: 0 }]);
});

test("dominating coverage counts distinct targets per selected node", () => {
  const coverage = [
    { targetNodeId: "t1", coveringNodeId: "a" },
    { targetNodeId: "t2", coveringNodeId: "a" },
    { targetNodeId: "t2", coveringNodeId: "b" },
    { targetNodeId: "t1", coveringNodeId: "a" }
  ];
  assert.deepEqual(summarizeDominatingCoverageByNode(coverage), [
    { nodeId: "a", targetCount: 2 },
    { nodeId: "b", targetCount: 1 }
  ]);
  assert.equal(countCoveredTargets(coverage), 2);
});

test("co-membership shares are sorted from the most to the least stable", () => {
  const shares = summarizeCoassignmentShares([
    { nodeId: "x", sameCommunityOptima: 1, totalOptima: 4 },
    { nodeId: "y", sameCommunityOptima: 4, totalOptima: 4 },
    { nodeId: "z", sameCommunityOptima: 0, totalOptima: 0 }
  ]);
  assert.deepEqual(shares.map((share) => share.nodeId), ["y", "x", "z"]);
  assert.equal(shares[1].share, 0.25);
  assert.equal(shares[2].share, 0);
});

test("separator costs are drawn only when every removed element has a cost", () => {
  assert.deepEqual(summarizeSeparatorCosts(["a", "b"], { a: 2, b: 5 }), [{ id: "b", cost: 5 }, { id: "a", cost: 2 }]);
  assert.equal(summarizeSeparatorCosts(["a", "b"], { a: 2 }), null);
  assert.equal(summarizeSeparatorCosts([], { a: 2 }), null);
  assert.equal(summarizeSeparatorCosts(["a"], undefined), null);
});
