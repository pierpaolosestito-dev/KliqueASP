import assert from "node:assert/strict";
import test from "node:test";
import {
  STRUCTURAL_TASK_CATALOG,
  getStructuralTaskEntry,
  getStructuralTaskFamily
} from "../src/lib/kliqueasp/graph/structuralTaskCatalog.ts";
import { createStructuralEdgeEvidence } from "../src/lib/kliqueasp/graph/structuralEdgeEvidence.ts";
import {
  buildBoundedPathNoRouteCsv,
  buildCommunitiesCsv,
  buildKCoreNumbersCsv,
  buildKCorePeelingCsv,
  buildPathWitnessCsv,
  buildStructuralResultSetsCsv,
  buildTypedPathCsv,
  buildTypedPathStaticNoRouteCsv
} from "../src/lib/kliqueasp/graph/structuralResultCsv.ts";

/** Cells of one CSV line produced with csvCell (every cell quoted, quotes doubled). */
function cells(line) {
  return [...line.matchAll(/"((?:[^"]|"")*)"/g)].map((match) => match[1].replace(/""/g, '"'));
}

function firstCells(line, count) {
  return cells(line).slice(0, count);
}

const evidence = createStructuralEdgeEvidence({
  sourceIdByNodeId: { n1: "A", n2: "B", n3: "C" },
  sourceIdByEdgeId: { e1: "E-1", e2: "E-2" },
  edgeSourceIdentityById: {
    e1: { sourceId: "E-1" },
    e3: { generatedRecordKey: "k3" },
    e4: { legacyEndpointPair: ["n1", "n2"] }
  },
  edgeProvenanceById: { e1: "report 1", e2: "report 2" },
  edgeProvenanceReferencesBySourceId: { "E-1": ["ref-a", "ref-b"] }
});

test("the task catalog covers every structural task once, with a one-line description", () => {
  const tasks = STRUCTURAL_TASK_CATALOG.map((entry) => entry.task);
  assert.equal(new Set(tasks).size, tasks.length);
  assert.deepEqual(tasks, [
    "kPlex", "maximalKPlex", "kCore", "components", "weakComponents", "strongComponents", "path", "typedPath",
    "minimumNodeSeparator", "minimumCostNodeSeparator", "minimumEdgeSeparator", "minimumCostEdgeSeparator",
    "dominatingSet", "communities"
  ]);
  for (const entry of STRUCTURAL_TASK_CATALOG) {
    assert.ok(entry.description.length > 0 && entry.description.length <= 120, `${entry.task} description should fit one line`);
    assert.doesNotMatch(entry.description, /\n| {2}|projection|ASP|witness/i);
    assert.ok(entry.description.endsWith("."));
  }
  assert.equal(getStructuralTaskEntry("kCore").label, "k-core");
  assert.equal(getStructuralTaskFamily("weakComponents"), "components");
  assert.equal(getStructuralTaskFamily("minimumCostEdgeSeparator"), "separator");
  assert.equal(getStructuralTaskFamily("typedPath"), "path");
});

test("edge evidence keeps source IDs, generated keys, legacy pairs, and provenance references distinct", () => {
  assert.deepEqual(evidence.provenanceEntries(["e1", "e2", "e3"]), [
    { edgeId: "e1", label: "E-1", provenance: "ref-a" },
    { edgeId: "e1", label: "E-1", provenance: "ref-b" },
    { edgeId: "e2", label: "E-2", provenance: "report 2" }
  ]);
  assert.equal(evidence.provenanceSummary(["e1", "e2", "e3"]), "E-1: report 1 | E-2: report 2");
  assert.deepEqual(evidence.structuredEvidence(["e1", "e3", "e4"]), [
    { edge_id: "E-1", provenance_references: ["ref-a", "ref-b"] },
    { generated_record_key: "k3", provenance_references: [] },
    { legacy_endpoint_pair: ["A", "B"], provenance_references: [] }
  ]);
  assert.deepEqual(evidence.structuredIds(["e1", "e3", "e4"]), ["E-1", "k3"]);
  assert.equal(evidence.recordDescription({ edgeIdentity: "e1", edgeId: "E-1", edgeIdGenerated: false }), "source edge ID E-1 (declared source: report 1)");
  assert.equal(evidence.recordDescription({ edgeIdentity: "e3", edgeId: "k3", edgeIdGenerated: true }), "local record key k3");
  assert.equal(evidence.recordDescription({ edgeIdentity: "e9", edgeIdGenerated: false }), "legacy endpoints");
});

test("result-set CSVs keep their task-specific headers and file names", () => {
  const base = {
    parameter: 2,
    selectedGroup: "g",
    selectedTargetGroup: "t",
    directedGraph: false,
    kCoreMode: "",
    sourceIdByNodeId: { n1: "A", n2: "B" },
    sourceIdByEdgeId: { e1: "E-1" },
    evidence
  };
  assert.equal(buildStructuralResultSetsCsv({ ...base, task: "kPlex", resultSets: [] }), null);
  const kPlex = buildStructuralResultSetsCsv({ ...base, task: "kPlex", resultSets: [["n1", "n2"]] });
  assert.equal(kPlex.filename, "maximum_k_plex_2.csv");
  assert.equal(kPlex.csv.split("\n")[0], "task,parameter,plex_semantics,eligible_group,size,nodes,structured_witness_json");
  assert.deepEqual(cells(kPlex.csv.split("\n")[1]), ["kPlex", "2", "maximum_cardinality", "g", "2", "A | B", '{"element_ids":["A","B"]}']);

  const kCore = buildStructuralResultSetsCsv({ ...base, task: "kCore", resultSets: [["n1"]] });
  assert.equal(kCore.filename, "k_core_2.csv");
  assert.equal(kCore.csv.split("\n")[0], "task,parameter,k_core_mode,eligible_group,size,nodes,structured_witness_json");
  assert.deepEqual(firstCells(kCore.csv.split("\n")[1], 6), ["kCore", "2", "undirected", "g", "1", "A"]);

  const dominating = buildStructuralResultSetsCsv({ ...base, task: "dominatingSet", resultSets: [["n2"]] });
  assert.equal(dominating.filename, "minimum_dominating_set.csv");
  assert.deepEqual(firstCells(dominating.csv.split("\n")[1], 6), ["dominatingSet", "", "g", "t", "1", "B"]);

  const cut = buildStructuralResultSetsCsv({ ...base, task: "minimumCostEdgeSeparator", minimumCutCost: 7, resultSets: [["e1"]] });
  assert.equal(cut.filename, "minimum_cost_edge_separator.csv");
  assert.equal(cut.csv.split("\n")[0], "task,parameter,eligible_group,target_group,size,total_removal_cost,edges,edge_provenance,structured_witness_json");
  assert.deepEqual(firstCells(cut.csv.split("\n")[1], 8), ["minimumCostEdgeSeparator", "", "g", "", "1", "7", "E-1", "E-1: report 1"]);
  assert.match(cut.csv, /supporting_edge_evidence/);

  assert.equal(buildStructuralResultSetsCsv({ ...base, task: "path", resultSets: [["n1", "n2"]] }).filename, "shortest_path_max_2_edges.csv");
  assert.equal(buildStructuralResultSetsCsv({ ...base, task: "strongComponents", resultSets: [["n1"]] }).filename, "strongly_connected_components.csv");
});

test("path CSVs list one row per step and reject inconsistent step evidence", () => {
  const typed = buildTypedPathCsv({
    path: ["n1", "n2", "n3"],
    edgeTypeSequence: ["knows", "works"],
    edgeIdsByStep: [["e1"], ["e2"]],
    temporalSemantics: "static",
    startTimeValuesByStep: [],
    sourceIdByNodeId: { n1: "A", n2: "B", n3: "C" },
    evidence
  });
  assert.equal(typed.filename, "typed_path.csv");
  assert.equal(typed.csv.split("\n").length, 3);
  assert.deepEqual(firstCells(typed.csv.split("\n")[1], 6), ["1", "knows", "A", "B", "E-1", "E-1: report 1"]);
  assert.equal(buildTypedPathCsv({
    path: ["n1"], edgeTypeSequence: ["knows"], edgeIdsByStep: [], temporalSemantics: "static",
    startTimeValuesByStep: [], sourceIdByNodeId: {}, evidence
  }), null);

  const temporal = buildTypedPathCsv({
    path: ["n1", "n2"],
    edgeTypeSequence: ["knows"],
    edgeIdsByStep: [["e1"]],
    temporalSemantics: "orderedByStart",
    startTimeValuesByStep: [5],
    sourceIdByNodeId: {},
    evidence
  });
  assert.equal(temporal.filename, "typed_path_temporal.csv");
  assert.deepEqual(firstCells(temporal.csv.split("\n")[1], 8), ["1", "knows", "n1", "n2", "orderedByStart", "", "5", "E-1"]);

  const witness = buildPathWitnessCsv({
    path: ["n1", "n2"], edgeIdsByStep: [["e1"]], sourceIdByNodeId: { n1: "A", n2: "B" }, sourceIdByEdgeId: { e1: "E-1" }, evidence
  });
  assert.equal(witness.filename, "shortest_path_witnesses.csv");
  assert.deepEqual(firstCells(witness.csv.split("\n")[1], 5), ["1", "A", "B", "E-1", "E-1: report 1"]);
});

test("no-route certificates export every reachable layer", () => {
  const bounded = buildBoundedPathNoRouteCsv({
    maximumLength: 2,
    reachableByDepth: [{ depth: 0, nodeIds: ["n1"] }, { depth: 1, nodeIds: ["n1", "n2"] }]
  }, { n1: "A" });
  assert.equal(bounded.filename, "bounded_path_why_not_certificate.csv");
  assert.deepEqual(bounded.csv.split("\n").map(cells), [
    ["maximum_path_length", "reachable_with_at_most", "node_id"], ["2", "0", "A"], ["2", "1", "A"], ["2", "1", "n2"]
  ]);

  const typed = buildTypedPathStaticNoRouteCsv({
    edgeTypeSequence: ["knows"],
    goalReachableAsWalk: false,
    reachableByStep: [{ step: 0, nodeIds: ["n1"] }, { step: 1, nodeIds: [] }]
  }, { n1: "A" });
  assert.equal(typed.filename, "typed_path_why_not_certificate.csv");
  assert.deepEqual(firstCells(typed.csv.split("\n")[1], 4), ["0", "", "A", "false"]);
  assert.deepEqual(firstCells(typed.csv.split("\n")[2], 4), ["1", "knows", "", "false"]);
});

test("community and k-core CSVs keep exact values and stable ordering", () => {
  const partitions = [{ communities: [["n1", "n2"], ["n3"]], scaledScore: 3 }];
  const plain = buildCommunitiesCsv({
    partitions, modularity: 0.25, resolution: 1, resolutionNumerator: 1, resolutionDenominator: 1, sourceIdByNodeId: { n1: "A" }
  });
  assert.equal(plain.filename, "modularity_communities.csv");
  assert.equal(plain.csv.split("\n")[0], "solution,community,size,nodes,modularity,structured_witness_json");
  assert.deepEqual(firstCells(plain.csv.split("\n")[1], 5), ["1", "1", "2", "A | n2", "0.250000"]);
  const resolved = buildCommunitiesCsv({
    partitions, modularity: 0.25, resolution: "0.5", resolutionNumerator: 1, resolutionDenominator: 2, sourceIdByNodeId: {}
  });
  assert.match(resolved.csv.split("\n")[0], /resolution_gamma,resolution_numerator_p,resolution_denominator_q$/);
  assert.deepEqual(cells(resolved.csv.split("\n")[2]).slice(-3), ["0.5", "1", "2"]);
  assert.equal(buildCommunitiesCsv({ partitions: [], resolution: 1, resolutionNumerator: 1, resolutionDenominator: 1, sourceIdByNodeId: {} }), null);

  const numbers = buildKCoreNumbersCsv({ coreNumbers: { n2: 2, n1: 2, n3: 1 }, kCoreMode: "", selectedGroup: "", sourceIdByNodeId: { n1: "A" } });
  assert.equal(numbers.filename, "k_core_numbers.csv");
  assert.deepEqual(numbers.csv.split("\n").slice(1).map((line) => cells(line)[0]), ["n3", "A", "n2"]);

  const peeling = buildKCorePeelingCsv({
    peeling: [{
      nodeId: "n3",
      round: 1,
      survivingNeighborIds: ["n1"],
      supportingPairs: [{
        sourceNodeId: "n3",
        targetNodeId: "n1",
        supportingRecords: [{ edgeIdentity: "e1", edgeId: "E-1", edgeIdGenerated: false }]
      }]
    }],
    parameter: 2,
    kCoreMode: "undirected",
    sourceIdByNodeId: { n1: "A" },
    evidence
  });
  assert.equal(peeling.filename, "k_core_2_peeling_witnesses.csv");
  assert.deepEqual(firstCells(peeling.csv.split("\n")[1], 10), ["n3", "1", "undirected", "2", "1", "A", "E-1", "E-1: report 1", "", ""]);
});

test("record descriptions list several declared sources in words, not as a JSON array", () => {
  const multi = createStructuralEdgeEvidence({
    sourceIdByNodeId: {},
    sourceIdByEdgeId: {},
    edgeSourceIdentityById: {},
    edgeProvenanceById: { r3: JSON.stringify(["registry", "survey"]), r9: "[draft]" },
    edgeProvenanceReferencesBySourceId: {}
  });
  assert.equal(multi.recordDescription({ edgeIdentity: "r3", edgeId: "r3", edgeIdGenerated: false }), "source edge ID r3 (declared sources: registry, survey)");
  assert.equal(multi.recordDescription({ edgeIdentity: "r9", edgeId: "r9", edgeIdGenerated: false }), "source edge ID r9 (declared source: [draft])");
});
