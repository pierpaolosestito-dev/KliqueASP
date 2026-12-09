import assert from "node:assert/strict";
import test from "node:test";
import {
  MIN_LISTED_CLIQUE_SIZE,
  normalizeCliqueMinimumSize,
  rankNodesByCliqueParticipation
} from "../src/lib/kliqueasp/graph/cliqueResultSummary.ts";
import {
  countIntegrityRepairActions,
  countIntegrityRepairActionsByType,
  countIntegrityViolationsByKind
} from "../src/lib/kliqueasp/graph/integrityResultSummary.ts";
import {
  buildScenarioCliquePresenceRows,
  summarizeScenarioCliquePresence
} from "../src/lib/kliqueasp/graph/provenanceScenarioCliquePresence.ts";

test("nodes are ranked by the number of listed cliques that contain them", () => {
  const ranked = rankNodesByCliqueParticipation([
    ["a", "b", "c"],
    ["b", "c", "d"],
    ["c", "d", "e", "e"],
    ["b", "c", "f"]
  ]);
  assert.deepEqual(ranked.slice(0, 3), [
    { nodeId: "c", cliqueCount: 4 },
    { nodeId: "b", cliqueCount: 3 },
    { nodeId: "d", cliqueCount: 2 }
  ]);
  assert.deepEqual(ranked.find(({ nodeId }) => nodeId === "e"), { nodeId: "e", cliqueCount: 1 },
    "a node repeated inside one clique counts once");
  assert.deepEqual(ranked.slice(3).map(({ nodeId }) => nodeId), ["a", "e", "f"], "ties are ordered by node ID");
});

test("the participation ranking keeps the top N and tolerates empty or malformed input", () => {
  const cliques = Array.from({ length: 15 }, (_, index) => [`n${String(index).padStart(2, "0")}`, "hub", "x"]);
  const top = rankNodesByCliqueParticipation(cliques, 10);
  assert.equal(top.length, 10);
  assert.deepEqual(top[0], { nodeId: "hub", cliqueCount: 15 });
  assert.deepEqual(top[1], { nodeId: "x", cliqueCount: 15 });
  assert.equal(rankNodesByCliqueParticipation(cliques, 0).length, 17, "limit 0 returns every node");
  assert.deepEqual(rankNodesByCliqueParticipation([]), []);
  assert.deepEqual(rankNodesByCliqueParticipation([null, ["a", "b", "c"]]).map(({ nodeId }) => nodeId), ["a", "b", "c"]);
});

test("the clique minimum size is an integer never below the listing threshold", () => {
  assert.equal(MIN_LISTED_CLIQUE_SIZE, 3);
  assert.equal(normalizeCliqueMinimumSize(1), 3);
  assert.equal(normalizeCliqueMinimumSize("5"), 5);
  assert.equal(normalizeCliqueMinimumSize(4.7), 4);
  assert.equal(normalizeCliqueMinimumSize(""), 3);
  assert.equal(normalizeCliqueMinimumSize(Number.NaN), 3);
});

test("integrity violations are counted per constraint kind, most frequent first", () => {
  const violations = [
    { kind: "missing_node_type", nodeIds: ["a"] },
    { kind: "cardinality_max", nodeIds: ["b"] },
    { kind: "missing_node_type", nodeIds: ["c"] },
    { kind: "edge_endpoint_type", nodeIds: ["d"] },
    { kind: "missing_node_type", nodeIds: ["e"] },
    { kind: "cardinality_max", nodeIds: ["f"] }
  ];
  assert.deepEqual(countIntegrityViolationsByKind(violations), [
    { kind: "missing_node_type", count: 3 },
    { kind: "cardinality_max", count: 2 },
    { kind: "edge_endpoint_type", count: 1 }
  ]);
  assert.deepEqual(countIntegrityViolationsByKind([]), []);
});

test("repair actions are grouped by type with counts and summed costs", () => {
  const proposal = {
    edgeIds: ["e1", "e2"],
    edgeCosts: { e1: 2, e2: 3 },
    nodeAttributes: [{ nodeId: "a", attribute: "role", value: "x", cost: 1 }],
    nodeTypeReplacements: [
      { nodeId: "a", expectedType: "t1", newType: "t2", cost: 4 },
      { nodeId: "b", expectedType: "t1", newType: "t2", cost: 4 },
      { nodeId: "c", expectedType: "t1", newType: "t2", cost: 4 }
    ],
    edgeIntervalReplacements: [],
    cost: 18
  };
  assert.deepEqual(countIntegrityRepairActionsByType(proposal), [
    { type: "replace_node_type", label: "Correct node type", count: 3, cost: 12 },
    { type: "remove_edge", label: "Remove edge", count: 2, cost: 5 },
    { type: "fill_node_attribute", label: "Fill node attribute", count: 1, cost: 1 }
  ]);
  assert.equal(countIntegrityRepairActions(proposal), 6);
  assert.deepEqual(countIntegrityRepairActionsByType(null), []);
  assert.equal(countIntegrityRepairActions({ edgeIds: [], cost: 0 }), 0);
  assert.deepEqual(countIntegrityRepairActionsByType({ edgeIds: ["e"], cost: 0 }), [
    { type: "remove_edge", label: "Remove edge", count: 1, cost: 0 }
  ], "a missing edge cost does not invent a value");
});

const comparison = {
  scenarios: [
    { scenarioId: "s1" },
    { scenarioId: "s2" },
    { scenarioId: "s3" }
  ],
  memberships: [
    { nodeId: "b", scenarioSupportCount: 1, scenarioIds: ["s2"], optimalAnswerSetCount: 1, totalOptimalAnswerSetCount: 4, stableAcrossEveryOptimalAnswerSet: false, candidateScenarioIds: ["s1", "s2"] },
    { nodeId: "a", scenarioSupportCount: 3, scenarioIds: ["s1", "s2", "s3"], optimalAnswerSetCount: 4, totalOptimalAnswerSetCount: 4, stableAcrossEveryOptimalAnswerSet: true, candidateScenarioIds: ["s1", "s2", "s3"] },
    { nodeId: "c", scenarioSupportCount: 0, scenarioIds: [], optimalAnswerSetCount: 0, totalOptimalAnswerSetCount: 4, stableAcrossEveryOptimalAnswerSet: false, candidateScenarioIds: ["s3"] },
    { nodeId: "d", scenarioSupportCount: 1, scenarioIds: ["s1"], optimalAnswerSetCount: 2, totalOptimalAnswerSetCount: 4, stableAcrossEveryOptimalAnswerSet: false, candidateScenarioIds: ["s1", "s2", "s3"] }
  ]
};

test("scenario clique presence splits nodes into present in all, in some, and never selected", () => {
  assert.deepEqual(summarizeScenarioCliquePresence(comparison), { presentInAll: 1, presentInSome: 2, neverSelected: 1 });
  assert.deepEqual(summarizeScenarioCliquePresence({ memberships: [] }), { presentInAll: 0, presentInSome: 0, neverSelected: 0 });
});

test("the node × scenario matrix is sorted by presence and marks non-candidate scenarios", () => {
  const rows = buildScenarioCliquePresenceRows(comparison);
  assert.deepEqual(rows.map(({ nodeId }) => nodeId), ["a", "d", "b", "c"]);
  assert.deepEqual(rows[0].cells, [true, true, true]);
  assert.deepEqual(rows[1].cells, [true, false, false]);
  assert.deepEqual(rows[2].cells, [false, true, null], "s3 is outside the candidate domain of b");
  assert.deepEqual(rows[3].cells, [null, null, false]);
  assert.equal(rows[0].membership.optimalAnswerSetCount, 4);

  const withoutDomain = buildScenarioCliquePresenceRows({
    scenarios: [{ scenarioId: "s1" }, { scenarioId: "s2" }],
    memberships: [{ nodeId: "x", scenarioSupportCount: 1, scenarioIds: ["s2"], optimalAnswerSetCount: 1, totalOptimalAnswerSetCount: 2, stableAcrossEveryOptimalAnswerSet: false }]
  });
  assert.deepEqual(withoutDomain[0].cells, [false, true], "without a candidate domain absence is never 'not applicable'");
});
