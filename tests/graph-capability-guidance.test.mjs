import test from "node:test";
import assert from "node:assert/strict";
import { normalizeGraphData } from "../src/lib/kliqueasp/graph/graphModel.ts";

test("capability prerequisites guide mapping without exposing internal keys", () => {
  const graph = normalizeGraphData({
    nodes: [{ id: "a" }, { id: "b" }],
    edges: [{ id: "ab", source: "a", target: "b" }]
  }, {
    schemaVersion: 2,
    graphMapping: {
      node: { idField: "$.id" },
      edge: { idField: "$.id", sourceField: "$.source", targetField: "$.target" }
    }
  });

  assert.equal(graph.valid, true);
  assert.equal(graph.capabilities.edgeTypes.available, false);
  assert.equal(graph.capabilities.edgeTypes.reason,
    "In Data → Quick mapping, map the field that contains the type of each edge.");

  const reasons = Object.values(graph.capabilities)
    .filter(({ available }) => !available)
    .map(({ reason }) => reason);
  assert.ok(reasons.every((reason) => typeof reason === "string" && reason.length > 0));
  for (const reason of reasons) {
    assert.doesNotMatch(reason, /(?:graphMapping\.|graphAnalysis\.|typeField|idField|identity:|confidenceRange)/,
      "the prerequisite message must describe the user step, not a configuration key");
  }
});
