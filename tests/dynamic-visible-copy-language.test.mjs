import assert from "node:assert/strict";
import test from "node:test";
import {
  buildGraph2DIncompleteAnalysisSummary,
  buildGraph2DInfeasibleAnalysisSummary,
  buildGraph2DOptimizationCompletionLabel,
  buildGraph2DScenarioComparisonCompletionLabel,
  buildGraph2DStructuralCompletionLabel,
  buildGraph2DTemporalNoRouteDiagnosticSummary
} from "../src/lib/kliqueasp/graph/graph2DAnalysisOutcome.ts";
import {
  GRAPH_CAPABILITY_LABELS,
  GRAPH_TASK_CONTRACTS,
  getTaskEnumerationDescription
} from "../src/lib/kliqueasp/graph/graphTaskContracts.ts";
import { buildGraph2DCliqueResultLabel } from "../src/lib/kliqueasp/graph/graph2DCliqueSummary.ts";
import { buildGraph2DStructuralResultLabel } from "../src/lib/kliqueasp/graph/graph2DStructuralSummary.ts";
import {
  buildGraph2DAnalysisSummary,
  describeActiveGraph2DLabelOverlaps,
  describeGraph2DLabelOverlaps
} from "../src/lib/kliqueasp/graph/graph2dExport.ts";
import { presentAnalysisError } from "../src/lib/kliqueasp/graph/analysisErrorPresentation.ts";
import {
  describeCliqueAnalysisMenuBlocker,
  describeCommunityCountBlocker,
  describeCommunityPairActionBlocker,
  describeDirectedKCoreModeBlocker,
  describeMissingRepairAttributeMappings,
  describeNeighborhoodRadiusBlocker,
  describeStructuralCounterfactualBlocker,
  describeStructuralEndpointBlocker,
  describeStructuralParameterBlocker,
  describeTypedPathCounterfactualBlocker,
  describeTypedPathStepAdditionBlocker
} from "../src/lib/kliqueasp/graph/analysisReadiness.ts";
import { getCliqueTaskLabel, getCliqueTaskQuestion } from "../src/lib/kliqueasp/graph/cliqueTaskCopy.ts";
import { GraphJsonTextParseError } from "../src/lib/kliqueasp/graph/graphJsonText.ts";
import { formatGraphDiagnostic } from "../src/lib/kliqueasp/graph/graphInputValidation.ts";
import { getGraphSearchSuggestionLabel } from "../src/lib/kliqueasp/graph/graphNodeSearch.ts";
import { formatGraphDisplayLinkTooltip } from "../src/lib/kliqueasp/graph/graphVisualization.ts";
import { buildGraphWitnessStatus } from "../src/lib/kliqueasp/graph/graphWitnessStatus.ts";
import { getIntegrityViolationLabel } from "../src/lib/kliqueasp/graph/integrityViolationLabels.ts";
import { describeKPlexMissingTieAllowance } from "../src/lib/kliqueasp/graph/kplexMissingTieSummary.ts";
import { describeNonAdjacencyScope } from "../src/lib/kliqueasp/graph/nonAdjacencyScope.ts";
import { buildIntegrityViolationVisualization } from "../src/lib/kliqueasp/graph/integrityVisualization.ts";
import { getStructuralTaskQuestion } from "../src/lib/kliqueasp/graph/structuralTaskQuestion.ts";

const italianCopy = /\b(?:il|lo|la|le|gli|dei|delle|della|del|nel|nella|sul|sulla|per|con|che|sono|nodo|nodi|arco|archi|grafo|gruppo|gruppi|risultati?|calcolo|analisi|cammino|clique massimali|tutte|massima|massimo|scegli|seleziona|mappa|dati|vista|filtri|errore|manca|impossibile|verificata|tra|dopo|prima|annullat[oa]|completa|completo|enumerazione|istanze|evidenziat[oi])\b/i;
const asprJargon = /\b(?:asp|clingo|answer\s+set|why-not)\b/i;

const graphTasks = [
  "kPlex", "maximalKPlex", "kCore", "components", "weakComponents", "strongComponents",
  "path", "typedPath", "dominatingSet", "minimumNodeSeparator", "minimumCostNodeSeparator",
  "minimumEdgeSeparator", "minimumCostEdgeSeparator", "communities"
];
const integrityViolationKinds = [
  "edge_endpoint_type", "missing_endpoint_node_type", "missing_node_type", "missing_edge_type",
  "node_type_out_of_domain", "edge_type_out_of_domain", "missing_node_attribute", "missing_edge_attribute",
  "node_attribute_out_of_domain", "edge_attribute_out_of_domain", "missing_edge_interval",
  "invalid_edge_interval_value", "invalid_edge_interval", "duplicate_node_attribute", "duplicate_edge_attribute",
  "cardinality_min", "cardinality_max"
];
const allOptimaTasks = new Set([
  "dominatingSet", "minimumNodeSeparator", "minimumCostNodeSeparator",
  "minimumEdgeSeparator", "minimumCostEdgeSeparator", "communities"
]);

function getEnumerationContext(task, enumeration) {
  if (task === "clique") return { cliqueMode: enumeration };
  if (task === "kPlex" || task === "contextualClique") return { enumerateAllOptima: enumeration === "all-maximum" };
  if (task === "maximalKPlex") return { enumerateAllMaximalKPlex: enumeration === "all-maximal" };
  if (task === "motifCount") return { partitionedCount: enumeration === "complete-disjoint-partition-sum" };
  if (allOptimaTasks.has(task)) return { enumerateAllOptima: enumeration.startsWith("all-") || enumeration === "all-optima" };
  return {};
}

function collectVisibleMessages() {
  const messages = [
    ...Object.values(GRAPH_CAPABILITY_LABELS),
    ...Object.entries(GRAPH_TASK_CONTRACTS).flatMap(([task, contract]) =>
      contract.supportedEnumeration.map((enumeration) =>
        getTaskEnumerationDescription(task, getEnumerationContext(task, enumeration)))) ,
    ...["all", "maximum", "maximal"].flatMap((mode) => [getCliqueTaskLabel(mode), getCliqueTaskQuestion(mode)]),
    ...["all", "maximum", "maximal"].map((mode) => buildGraph2DCliqueResultLabel({
      mode,
      highlightedNodeCount: 3,
      resultCount: 2,
      group: "researchers"
    }) ?? ""),
    ...graphTasks.map((task) => getStructuralTaskQuestion({
      task,
      parameter: 2,
      directedGraph: true,
      kCoreMode: "in",
      pathTemporalSemantics: "orderedByStart",
      strictTemporalOrder: true
    })),
    ...graphTasks.map((task) => buildGraph2DStructuralResultLabel({
      task,
      parameter: 2,
      highlightedNodeCount: 3,
      highlightedEdgeCount: 2,
      group: "researchers",
      targetGroup: "participants",
      minimumCutCost: 2,
      minimumNodeRemovalCost: 2,
      hasKCoreProfile: false,
      communityCount: 2,
      communityPartitionIndex: 0,
      communityIndex: 0,
      modularity: 0.42,
      modularityResolution: "1",
      weightedModularity: true
    }) ?? ""),
    ...graphTasks.map((task) => buildGraph2DStructuralCompletionLabel({
      task,
      resultStatus: ["components", "weakComponents", "strongComponents", "path", "typedPath", "maximalKPlex"].includes(task)
        ? "SATISFIABLE"
        : "OPTIMUM FOUND",
      completeModelEnumeration: true,
      maximumKPlexSearchComplete: task === "kPlex",
      hasSolution: true,
      enumerateAllOptima: true,
      enumerateAllMaximalKPlex: task === "maximalKPlex"
    })),
    describeCliqueAnalysisMenuBlocker({ workerStatus: "initializing", dataAvailable: false, dataReasons: [] }),
    describeDirectedKCoreModeBlocker({ directed: true, mode: "" }),
    describeNeighborhoodRadiusBlocker({ radius: 0, maximum: 8 }),
    ...["kPlex", "maximalKPlex", "kCore", "path"].map((task) =>
      describeStructuralParameterBlocker({ task, parameter: -1 })),
    describeCommunityCountBlocker({ minimum: 4, maximum: 2 }),
    ...["path", "typedPath", "minimumNodeSeparator", "minimumCostNodeSeparator", "minimumEdgeSeparator", "minimumCostEdgeSeparator"].map((task) =>
      describeStructuralEndpointBlocker({ task, startNodeId: "", goalNodeId: "" })),
    describeTypedPathStepAdditionBlocker({ availableTypeCount: 0, stepCount: 0 }),
    describeCommunityPairActionBlocker({ analysisAvailable: false, action: "membership", leftNodeId: "", rightNodeId: "" }),
    ...describeMissingRepairAttributeMappings({ nodeAttributes: ["specialty"], edgeAttributes: ["relation"] }),
    formatGraphDiagnostic({ code: "edge-missing", severity: "error", message: "The relation type is missing.", recordIndex: 0 }),
    formatGraphDiagnostic({ code: "node-missing", severity: "error", message: "Invalid name.", recordIndex: 1 }),
    formatGraphDiagnostic({ code: "dataset-missing", severity: "error", message: "Check the file." , recordIndex: 2 }),
    formatGraphDisplayLinkTooltip({
      source: "alice",
      target: "bruno",
      visualRecordCount: 2,
      visualSourceIds: ["e-1", "e-2"],
      visualSourceEdgeIdentities: ["e-1", "e-2"]
    }),
    formatGraphDisplayLinkTooltip({
      source: "alice", target: "bruno", visualRecordCount: 1,
      visualSourceIds: ["e-1"], visualSourceEdgeIdentities: ["e-1"]
    }),
    formatGraphDisplayLinkTooltip({
      source: "alice", target: "bruno", visualRecordCount: 2,
      visualSourceIds: [], visualSourceEdgeIdentities: []
    }),
    getGraphSearchSuggestionLabel({ id: "node-1", label: "Alice" }),
    getGraphSearchSuggestionLabel({ id: "Alice", label: "Alice" }),
    getGraphSearchSuggestionLabel({ id: "node-2", label: "" }),
    buildGraphWitnessStatus(3, 2),
    buildGraphWitnessStatus(1, 0),
    buildGraphWitnessStatus(0, 0),
    ...integrityViolationKinds.map((kind) => getIntegrityViolationLabel(kind)),
    describeKPlexMissingTieAllowance(1),
    describeKPlexMissingTieAllowance(2),
    describeNonAdjacencyScope(),
    describeGraph2DLabelOverlaps(2),
    describeActiveGraph2DLabelOverlaps(1),
    buildGraph2DAnalysisSummary({
      analysisLabel: "Motif",
      resultSummary: "2 instances",
      completionLabel: "Complete count",
      kind: "aggregate"
    }).resultLabel,
    buildGraph2DAnalysisSummary({
      analysisLabel: "Dense group",
      resultSummary: "3 results",
      completionLabel: "Complete enumeration",
      kind: "collection"
    }).resultLabel,
    buildIntegrityViolationVisualization({
      kind: "cardinality_min",
      subjectId: "",
      nodeIds: [],
      edgeIds: []
    }, [{ id: "node-1" }], []).resultLabel,
    describeTypedPathCounterfactualBlocker({ enabled: true, requirementReasons: [], startNodeId: "", goalNodeId: "", edgeTypeSequence: [] }),
    describeStructuralCounterfactualBlocker({
      invalidTarget: true,
      minimumTarget: 1,
      cohortNodeCount: 0,
      targetNodeSelection: true,
      targetNodeCount: 0,
      targetNodeSelected: false
    }),
    ...[
      "Timeout: compute limit reached",
      "Computation cancelled",
      "The Clingo worker is not available",
      "The mapping of the required attribute is missing",
      "Internal solver error",
      "graphMapping.edge.validity.numericUnit is not configured",
      "graphMapping.node.attributes requires a field",
      "graphMapping.edge.direction is not valid",
      "graphMapping.edge.type is missing",
      "TypeError: source is undefined",
      "Coverage is impossible, but the target diagnosis was not verified",
      "The path is impossible, but the diagnosis was not verified"
    ].map((message) => presentAnalysisError(message).message),
    new GraphJsonTextParseError("dataset", new SyntaxError("Unexpected token")).message,
    ...[
      buildGraph2DIncompleteAnalysisSummary("Timeout: solver did not complete")?.completionLabel,
      buildGraph2DIncompleteAnalysisSummary("Execution error")?.completionLabel,
      buildGraph2DInfeasibleAnalysisSummary("Path", "no feasible path").completionLabel,
      buildGraph2DTemporalNoRouteDiagnosticSummary(true).completionLabel,
      buildGraph2DTemporalNoRouteDiagnosticSummary(false).completionLabel,
      buildGraph2DOptimizationCompletionLabel({
        optimizationProven: true,
        hasSolution: true,
        enumerateAllOptima: true,
        allOptimaEnumerationComplete: true
      }),
      buildGraph2DStructuralCompletionLabel({
        task: "minimumNodeSeparator",
        resultStatus: "OPTIMUM FOUND",
        completeModelEnumeration: true,
        hasSolution: true,
        enumerateAllOptima: false
      }),
      buildGraph2DScenarioComparisonCompletionLabel({ analysisLabel: "triads", scenarioCount: 2 })
    ]
  ];
  return messages.filter((message) => typeof message === "string" && message.trim());
}

test("shared analysis helpers return English, graph-readable dynamic interface copy", () => {
  const messages = collectVisibleMessages();
  const italianHits = messages.filter((message) => italianCopy.test(message));
  assert.deepEqual(italianHits, [], `Italian dynamic copy still present:\n${italianHits.join("\n")}`);
  const jargonHits = messages.filter((message) => asprJargon.test(message));
  assert.deepEqual(jargonHits, [], `ASP jargon in dynamic copy:\n${jargonHits.join("\n")}`);
});
