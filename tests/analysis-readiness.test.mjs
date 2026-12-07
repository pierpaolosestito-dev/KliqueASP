import test from "node:test";
import assert from "node:assert/strict";
import {
  describeCliqueAnalysisMenuBlocker,
  describeCommunityPairActionBlocker,
  describeCommunityCountBlocker,
  describeDirectedKCoreModeBlocker,
  describeKPlexMembershipBlocker,
  describeMissingRepairAttributeMappings,
  describeNeighborhoodRadiusBlocker,
  describeStructuralCounterfactualBlocker,
  describeStructuralEndpointBlocker,
  describeStructuralParameterBlocker,
  describeTypedPathStepAdditionBlocker,
  describeTypedPathCounterfactualBlocker,
  summarizeAnalysisReadiness
} from "../src/lib/kliqueasp/graph/analysisReadiness.ts";

test("clique menu explains missing graph data and a starting solver but leaves restart available", () => {
  assert.equal(describeCliqueAnalysisMenuBlocker({
    workerStatus: "ready",
    dataAvailable: true,
    dataReasons: []
  }), "");
  assert.equal(describeCliqueAnalysisMenuBlocker({
    workerStatus: "ready",
    dataAvailable: false,
    dataReasons: ["Map the edge endpoints.", "Add nodes to the graph."]
  }), "Map the edge endpoints. Add nodes to the graph.");
  assert.equal(describeCliqueAnalysisMenuBlocker({
    workerStatus: "initializing",
    dataAvailable: true,
    dataReasons: []
  }), "The analysis engine is starting. Wait until it is ready.");
  assert.match(describeCliqueAnalysisMenuBlocker({
    workerStatus: "initializing",
    dataAvailable: false,
    dataReasons: []
  }), /is starting[\s\S]*Complete the data and the mapping/);
  assert.equal(describeCliqueAnalysisMenuBlocker({
    workerStatus: "error",
    dataAvailable: false,
    dataReasons: ["missing data"]
  }), "", "the action remains available to restart a failed worker");
});

test("community pair actions explain stale analysis and incomplete or duplicate selections", () => {
  for (const action of ["membership", "topologyCounterfactual"]) {
    assert.match(describeCommunityPairActionBlocker({
      analysisAvailable: false,
      action,
      leftNodeId: "",
      rightNodeId: ""
    }), /Recompute modularity/);
    assert.match(describeCommunityPairActionBlocker({
      analysisAvailable: true,
      action,
      leftNodeId: "",
      rightNodeId: ""
    }), /first node/);
    assert.match(describeCommunityPairActionBlocker({
      analysisAvailable: true,
      action,
      leftNodeId: "a",
      rightNodeId: ""
    }), /second node/);
    assert.match(describeCommunityPairActionBlocker({
      analysisAvailable: true,
      action,
      leftNodeId: "a",
      rightNodeId: "a"
    }), /two distinct nodes/);
    assert.equal(describeCommunityPairActionBlocker({
      analysisAvailable: true,
      action,
      leftNodeId: "a",
      rightNodeId: "b"
    }), "");
  }
});

test("structural numeric parameters explain invalid bounds and allow valid values", () => {
  for (const task of ["kPlex", "maximalKPlex"]) {
    assert.match(describeStructuralParameterBlocker({ task, parameter: 0 }), /integer s of at least 1/);
    assert.equal(describeStructuralParameterBlocker({ task, parameter: 1 }), "");
    assert.match(describeStructuralParameterBlocker({ task, parameter: 1.5 }), /integer s of at least 1/);
  }
  assert.match(describeStructuralParameterBlocker({ task: "kCore", parameter: -1 }), /integer k of at least 0/);
  assert.equal(describeStructuralParameterBlocker({ task: "kCore", parameter: 0 }), "");
  assert.equal(describeStructuralParameterBlocker({ task: "kCore", parameter: "0" }), "");
  assert.match(describeStructuralParameterBlocker({ task: "kCore", parameter: undefined }), /integer k of at least 0/);
  assert.match(describeStructuralParameterBlocker({ task: "kCore", parameter: "" }), /integer k of at least 0/);
  assert.match(describeStructuralParameterBlocker({ task: "kCore", parameter: null }), /integer k of at least 0/);
  assert.match(describeStructuralParameterBlocker({ task: "path", parameter: 101 }), /integer limit from 0 to 100 edges/);
  assert.equal(describeStructuralParameterBlocker({ task: "path", parameter: 100 }), "");
  assert.equal(describeStructuralParameterBlocker({ task: "path", parameter: "0" }), "");
  assert.match(describeStructuralParameterBlocker({ task: "path", parameter: "" }), /integer limit from 0 to 100 edges/);
  assert.equal(describeStructuralParameterBlocker({ task: "communities", parameter: undefined }), "");
});

test("typed-path step addition explains missing edge types and the step limit", () => {
  assert.match(describeTypedPathStepAdditionBlocker({ availableTypeCount: 0, stepCount: 1 }), /Map the relation type/);
  assert.equal(describeTypedPathStepAdditionBlocker({ availableTypeCount: 2, stepCount: 1 }), "");
  assert.match(describeTypedPathStepAdditionBlocker({ availableTypeCount: 2, stepCount: 100 }), /limit of 100 steps/);
  assert.equal(describeTypedPathStepAdditionBlocker({ availableTypeCount: 2, stepCount: 12, maximumSteps: 12 }),
    "You have reached the limit of 12 steps for a typed path.");
});

test("community count limits explain invalid values and reversed intervals", () => {
  assert.match(describeCommunityCountBlocker({ minimum: -1, maximum: 0 }), /non-negative integers/);
  assert.match(describeCommunityCountBlocker({ minimum: 1.5, maximum: 4 }), /non-negative integers/);
  assert.match(describeCommunityCountBlocker({ minimum: undefined, maximum: 4 }), /non-negative integers/);
  assert.match(describeCommunityCountBlocker({ minimum: "", maximum: 0 }), /non-negative integers/);
  assert.match(describeCommunityCountBlocker({ minimum: 0, maximum: "" }), /non-negative integers/);
  assert.ok(describeCommunityCountBlocker({ minimum: 5, maximum: 4 }).includes("cannot exceed the maximum"));
  assert.equal(describeCommunityCountBlocker({ minimum: 0, maximum: 4 }), "");
  assert.equal(describeCommunityCountBlocker({ minimum: "0", maximum: "4" }), "");
  assert.equal(describeCommunityCountBlocker({ minimum: 4, maximum: 0 }), "");
  assert.equal(describeCommunityCountBlocker({ minimum: 4, maximum: 5 }), "");
});

test("directed k-core requires a visible degree semantic choice", () => {
  assert.match(describeDirectedKCoreModeBlocker({ directed: true, mode: "" }), /predecessors, successors, or only mutual neighbors/);
  for (const mode of ["in", "out", "mutual"]) {
    assert.equal(describeDirectedKCoreModeBlocker({ directed: true, mode }), "");
  }
  assert.equal(describeDirectedKCoreModeBlocker({ directed: false, mode: "" }), "");
});

test("k-plex membership actions distinguish a missing maximum result from a missing target node", () => {
  assert.match(describeKPlexMembershipBlocker({ maximumAvailable: false, targetNodeId: "" }), /First compute a maximum k-plex/);
  assert.equal(describeKPlexMembershipBlocker({ maximumAvailable: true, targetNodeId: "" }), "Select a node to explain.");
  assert.equal(describeKPlexMembershipBlocker({ maximumAvailable: true, targetNodeId: "target" }), "");
});

test("neighborhood focus accepts only a safe integer radius in the graph bounds", () => {
  assert.match(describeNeighborhoodRadiusBlocker({ radius: undefined, maximum: 5 }), /integer radius from 1 to 5/);
  assert.match(describeNeighborhoodRadiusBlocker({ radius: 0, maximum: 5 }), /integer radius from 1 to 5/);
  assert.match(describeNeighborhoodRadiusBlocker({ radius: 1.5, maximum: 5 }), /integer radius from 1 to 5/);
  assert.match(describeNeighborhoodRadiusBlocker({ radius: 6, maximum: 5 }), /integer radius from 1 to 5/);
  assert.equal(describeNeighborhoodRadiusBlocker({ radius: 1, maximum: 5 }), "");
  assert.equal(describeNeighborhoodRadiusBlocker({ radius: 5, maximum: 5 }), "");
});

test("missing repair mappings identify each graph element and exact attribute alias", () => {
  assert.deepEqual(describeMissingRepairAttributeMappings({
    nodeAttributes: ["email", "seniority"],
    edgeAttributes: ["relationStrength"]
  }), [
    'Map the node attribute "email" used by the repairs.',
    'Map the node attribute "seniority" used by the repairs.',
    'Map the edge attribute "relationStrength" used by the repairs.'
  ]);
  assert.deepEqual(describeMissingRepairAttributeMappings({ nodeAttributes: [], edgeAttributes: [] }), []);
});

test("summarizes ready and blocked analysis tasks without losing blockers", () => {
  const blockedTask = { label: "k-core", available: false, reasons: ["Mappa la direzione."] };
  const result = summarizeAnalysisReadiness([
    { label: "Clique", available: true, reasons: [] },
    blockedTask,
    { label: "Componenti", available: true, reasons: [] }
  ]);

  assert.deepEqual(result, {
    availableCount: 2,
    blockedCount: 1,
    totalCount: 3,
    blockedTasks: [blockedTask]
  });
});

test("empty readiness groups report zero tasks", () => {
  assert.deepEqual(summarizeAnalysisReadiness([]), {
    availableCount: 0,
    blockedCount: 0,
    totalCount: 0,
    blockedTasks: []
  });
});

test("structural path and separator actions explain missing or equal terminal selections", () => {
  assert.equal(describeStructuralEndpointBlocker({ task: "path", startNodeId: "", goalNodeId: "" }),
    "Select a start node and an end node.");
  assert.equal(describeStructuralEndpointBlocker({ task: "path", startNodeId: "a", goalNodeId: "" }),
    "Select an end node.");
  assert.equal(describeStructuralEndpointBlocker({ task: "minimumEdgeSeparator", startNodeId: "", goalNodeId: "b" }),
    "Select a start node.");
  for (const task of ["typedPath", "minimumNodeSeparator", "minimumCostNodeSeparator", "minimumEdgeSeparator", "minimumCostEdgeSeparator"]) {
    assert.equal(describeStructuralEndpointBlocker({ task, startNodeId: "same", goalNodeId: "same" }),
      "Choose two distinct terminal nodes.");
  }
  assert.equal(describeStructuralEndpointBlocker({ task: "path", startNodeId: "same", goalNodeId: "same" }),
    "", "un cammino di lunghezza zero verso lo stesso nodo resta ammesso");
  assert.equal(describeStructuralEndpointBlocker({ task: "kCore", startNodeId: "", goalNodeId: "" }), "");
});

test("all-blocked groups keep every task and its concrete reasons", () => {
  const tasks = [
    { label: "k-plex", available: false, reasons: ["Direzione non mappata."] },
    { label: "k-core", available: false, reasons: ["Nodi mancanti.", "Grafo vuoto."] }
  ];
  const result = summarizeAnalysisReadiness(tasks);

  assert.equal(result.availableCount, 0);
  assert.equal(result.blockedCount, 2);
  assert.deepEqual(result.blockedTasks, tasks);
});

test("typed-path counterfactual explains missing terminals and relationship steps", () => {
  const ready = { enabled: true, requirementReasons: [], startNodeId: "", goalNodeId: "b", edgeTypeSequence: [] };
  assert.match(describeTypedPathCounterfactualBlocker(ready), /start node/);
  assert.match(describeTypedPathCounterfactualBlocker({ ...ready, startNodeId: "a", goalNodeId: "a" }), /distinct/);
  assert.match(describeTypedPathCounterfactualBlocker({ ...ready, startNodeId: "a", edgeTypeSequence: [] }), /at least one step/);
  assert.match(describeTypedPathCounterfactualBlocker({ ...ready, startNodeId: "a", edgeTypeSequence: [""] }), /each step/);
  assert.equal(describeTypedPathCounterfactualBlocker({
    ...ready,
    startNodeId: "a",
    edgeTypeSequence: ["collabora"]
  }), "");
  assert.equal(describeTypedPathCounterfactualBlocker({ ...ready, enabled: false }), "",
    "la configurazione mancante viene spiegata dalla sezione candidati già visibile");
});

test("structural counterfactual explains invalid targets and empty target domains", () => {
  const base = {
    invalidTarget: false,
    minimumTarget: 2,
    maximumTarget: 5,
    cohortNodeCount: 2,
    targetNodeSelection: true,
    targetNodeCount: 0,
    targetNodeSelected: false
  };
  const invalidThreshold = describeStructuralCounterfactualBlocker({ ...base, invalidTarget: true });
  assert.match(invalidThreshold, /integer threshold from 2 to 5/);
  assert.doesNotMatch(invalidThreshold, /target/i);
  assert.match(describeStructuralCounterfactualBlocker({ ...base, cohortNodeCount: 0 }), /The candidate group contains no nodes/);
  assert.match(describeStructuralCounterfactualBlocker(base), /No target node/);
  assert.match(describeStructuralCounterfactualBlocker({ ...base, targetNodeCount: 2 }), /Select a target node/);
  assert.equal(describeStructuralCounterfactualBlocker({ ...base, targetNodeCount: 2, targetNodeSelected: true }), "");
});
