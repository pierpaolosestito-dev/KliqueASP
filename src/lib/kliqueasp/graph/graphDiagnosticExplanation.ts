import type { GraphDiagnostic } from "./graphModel.ts";
import {
  GRAPH_CAPABILITY_LABELS,
  GRAPH_TASK_CONTRACTS,
  type GraphCapabilityId
} from "./graphTaskContracts.ts";

/** A diagnostic of the graph check, with a short technical explanation for the panel. */
export interface ExplainedGraphDiagnostic {
  severity: GraphDiagnostic["severity"];
  /** One-line statement of what was found. */
  summary: string;
  /** Technical explanation: which check found it, what it means for the ASP facts and tasks. */
  explanation: string;
  /** What the user can do, if anything is needed. */
  action?: string;
}

/** The ASP facts that carry each capability (Table 1 of the paper). */
const CAPABILITY_FACTS: Readonly<Record<GraphCapabilityId, string>> = Object.freeze({
  undirectedAdjacency: "edge/2 in both directions",
  directedEdges: "edge_direction/2",
  nodeTypes: "node_type/2",
  nodeRoles: "node_role/2",
  nodeGroups: "group/2 and node_group/2",
  nodeAttributes: "node_attribute/3",
  nodeRemovalCosts: "node_removal_cost/2",
  edgeTypes: "edge_type/2",
  edgeAttributes: "edge_attribute/3",
  edgeIntervals: "edge_valid_from/2 and edge_valid_to/2",
  edgeWeights: "edge_weight/2",
  modularityWeights: "the weights of the modularity facts",
  edgeRemovalCosts: "edge_removal_cost/2",
  edgeConfidence: "edge_confidence/2",
  edgeProvenance: "no ASP predicate (provenance is metadata used to select views)",
  edgeIdentity: "edge_id/2"
});

/** What a missing value means for the analyses that read the capability's facts. */
const MISSING_VALUE_EFFECT: Readonly<Partial<Record<GraphCapabilityId, string>>> = Object.freeze({
  nodeTypes: "type filters and typed tasks (contextual cliques, motif roles) do not match those nodes",
  nodeRoles: "role-based filters do not match those nodes",
  nodeGroups: "an analysis restricted to a group (its candidate domain) never selects those nodes, while unrestricted analyses use them as usual",
  nodeRemovalCosts: "minimum-cost node separators cannot remove those nodes",
  edgeTypes: "typed paths, motifs and contextual cliques cannot use those records",
  edgeIntervals: "time windows and temporal semantics cannot place those records in time",
  edgeWeights: "weighted analyses cannot use those records",
  edgeProvenance: "scenario views by source cannot attribute those records"
});

/** Capabilities that some tasks require only under a parameter (direction, temporal semantics, weights). */
const CONDITIONAL_REQUIREMENTS: Readonly<Partial<Record<GraphCapabilityId, string>>> = Object.freeze({
  directedEdges: "paths, separators, motifs and k-cores when they read edges as directed",
  edgeIntervals: "typed paths and motifs under a temporal semantics (coValid, orderedByStart)",
  modularityWeights: "communities by modularity when edge weights are used"
});

const NODE_CAPABILITIES: ReadonlySet<string> = new Set(["nodeTypes", "nodeRoles", "nodeGroups", "nodeRemovalCosts"]);

function isCapability(value: string | undefined): value is GraphCapabilityId {
  return value !== undefined && Object.prototype.hasOwnProperty.call(GRAPH_CAPABILITY_LABELS, value);
}

function readableTaskName(id: string): string {
  return id
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\bk Core\b/i, "k-core")
    .replace(/\bk Plex\b/i, "k-plex")
    .toLowerCase();
}

/** Tasks (and supporting queries) whose contract always requires the capability. */
export function getTasksRequiringCapability(capability: GraphCapabilityId): string[] {
  const names = new Set<string>();
  for (const contract of Object.values(GRAPH_TASK_CONTRACTS)) {
    if (contract.requiredCapabilities.includes(capability)) names.add(readableTaskName(contract.id));
  }
  return [...names].sort();
}

function listElements(ids: string[], count: number): string {
  const shown = ids.slice(0, 8).join(", ");
  return count > 8 ? `${shown} and ${count - 8} more` : shown;
}

function explainIncompleteCapability(diagnostic: GraphDiagnostic): ExplainedGraphDiagnostic | null {
  if (!isCapability(diagnostic.capability)) return null;
  const capability = diagnostic.capability;
  const label = GRAPH_CAPABILITY_LABELS[capability];
  const kind = NODE_CAPABILITIES.has(capability) ? "node" : "edge";
  const count = diagnostic.incompleteCount;
  const total = diagnostic.elementCount;
  const elements = diagnostic.incompleteElements ?? [];

  const summary = count !== undefined && total !== undefined
    ? `${label} are mapped, but ${count} of ${total} ${kind}s have no valid value${elements.length ? `: ${listElements(elements, count)}` : ""}.`
    : `${label} are mapped, but not every ${kind} has a valid value.`;

  const tasks = getTasksRequiringCapability(capability);
  const conditional = CONDITIONAL_REQUIREMENTS[capability];
  const consequence = tasks.length === 0 && !conditional
    ? `No analysis requires this capability, so nothing is disabled.`
    : `Analyses that require it stay disabled until every ${kind} has a value: ${[
      ...(tasks.length ? [tasks.join(", ")] : []),
      ...(conditional ? [conditional] : [])
    ].join("; ")}.`;

  const explanation = [
    `This warning comes from the capability check that runs when the graph is loaded, before any ASP facts or programs are generated.`,
    `A capability is "complete" only if every ${kind} has a valid value for the mapped field; here the field is mapped but some ${kind}s lack it.`,
    `Missing values are not an error: they simply produce no ${CAPABILITY_FACTS[capability]} fact for those ${kind}s (absence is a missing fact, never a null)${MISSING_VALUE_EFFECT[capability] ? `, so ${MISSING_VALUE_EFFECT[capability]}` : ""}.`,
    consequence
  ].join(" ");

  return {
    severity: diagnostic.severity,
    summary,
    explanation,
    action: tasks.length === 0 && !conditional
      ? undefined
      : `To enable those analyses, add the missing values in the data or change the mapping in Data and configuration. ${diagnostic.message}`
  };
}

const GENERIC_EXPLANATIONS: Readonly<Record<string, string>> = Object.freeze({
  "generated-edge-id":
    "The mapping declares no edge identifier for this record, so the graph check assigned a local one. Answer sets still decode to the record, but its ID will not match the source data in exports.",
  "generated-edge-id-collision":
    "A generated local identifier would have collided with an identifier mapped from the data, so a suffix was added. Identifiers must be unique because every answer-set atom decodes to exactly one record.",
  "collapsed-distinct-edge-identities":
    "With identity 'simple' the graph keeps one record per pair of endpoints, so records with different IDs on the same pair were merged into one edge/2 adjacency. Use identity 'multigraph' to keep them as distinct edge_record/1 facts."
});

/** Builds the text shown for one diagnostic in the graph-check panel. */
export function explainGraphDiagnostic(diagnostic: GraphDiagnostic): ExplainedGraphDiagnostic {
  if (diagnostic.code.startsWith("incomplete-capability-")) {
    const explained = explainIncompleteCapability(diagnostic);
    if (explained) return explained;
  }
  const specific = GENERIC_EXPLANATIONS[diagnostic.code];
  const stage = diagnostic.severity === "error"
    ? "Errors stop the translation of the graph into ASP facts, so no analysis can run until the data or the mapping is fixed."
    : "Warnings do not stop the translation into ASP facts; they describe how the data were read.";
  return {
    severity: diagnostic.severity,
    summary: diagnostic.message,
    explanation: `${specific ? `${specific} ` : ""}Reported by the graph check that normalises the JSON data before any ASP program is generated. ${stage}`
  };
}
