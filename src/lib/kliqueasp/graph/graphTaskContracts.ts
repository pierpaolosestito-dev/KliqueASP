import type { parseWitnessCliqueResults } from "./graphModel.ts";
import type { parseCommunityConstraintDiagnosisResult } from "./communityConstraintDiagnosis.ts";
import type { CliqueMaximumMembershipDiagnosis } from "./cliqueMembershipDiagnosis.ts";
import type { KPlexMaximumMembershipDiagnosis } from "./kplexMembershipDiagnosis.ts";
import type { CommunityPairOptimumMembership } from "./communityOptimumStability.ts";
import type { parseCommunityEditSelectionWitnesses } from "./communityTopologyCounterfactual.ts";
import type { parseIntegrityRepairProposal, parseIntegrityViolations } from "./integrityTask.ts";
import type {
  parseTypedMotifCount,
  parseTypedMotifCompletionCounterfactuals,
  parseTypedMotifMatches,
  parseTypedMotifNearMatches
} from "./motifTask.ts";
import type { parseSignedTriadResults } from "./signedTriadTask.ts";
import type { ContextualCliqueResult } from "./contextualCliqueTask.ts";
import type {
  parseBoundedPathNoRouteCertificate,
  parseWitnessDominatingSetExplanations,
  parseWitnessKCoreExplanations,
  parseWitnessKPlexExplanations,
  parseWitnessMaximalKPlexExplanations,
  parseWitnessMinimumHopPathWitness,
  parseWitnessModularityPartitions,
  parseWitnessRemovedEdgeSetExplanations,
  parseWitnessRemovedNodeSetExplanations,
  parseWitnessComponents,
  parseWitnessStrongComponents,
  StructuralTask,
  parseWitnessTemporalTypedPath,
  parseWitnessTypedPath,
  TypedPathTemporalSemantics,
  parseWitnessWeakComponents,
  KCoreCompletionWhyNot,
  KCoreMembershipCompletionProposal,
  KCoreMembershipCompletionWhyNot,
  KPlexCompletionProposal,
  TypedPathCounterfactualProposal,
  TypedPathStaticCounterfactualWhyNot,
  TypedPathTemporalNoRouteCertificate,
  TypedPathTemporalCounterfactualWhyNot
} from "./structuralTasks.ts";

export type GraphTaskContractId = StructuralTask |
  "clique" | "contextualClique" | "connectedComponents" | "boundedPath" | "typedMotif" | "temporalMotif" | "motifCount" |
  "typedMotifNearMatch" | "motifCompletionCounterfactual" | "graphIntegrity" | "minimumIntegrityRepair" | "signedTriads";

export type GraphCliqueMode = "maximal" | "all" | "maximum";
export const GRAPH_CAPABILITY_IDS = [
  "undirectedAdjacency", "directedEdges", "nodeTypes", "nodeRoles", "nodeGroups",
  "nodeAttributes", "nodeRemovalCosts", "edgeTypes", "edgeAttributes", "edgeIntervals",
  "edgeWeights", "modularityWeights", "edgeRemovalCosts", "edgeConfidence",
  "edgeProvenance", "edgeIdentity"
] as const;
export type GraphCapabilityId = (typeof GRAPH_CAPABILITY_IDS)[number];
export const GRAPH_CAPABILITY_LABELS: Readonly<Record<GraphCapabilityId, string>> = Object.freeze({
  undirectedAdjacency: "Undirected projection",
  directedEdges: "Edge direction",
  nodeTypes: "Node types",
  nodeRoles: "Node roles",
  nodeGroups: "Groups",
  nodeAttributes: "Node attributes",
  nodeRemovalCosts: "Node removal costs",
  edgeTypes: "Edge types",
  edgeAttributes: "Edge attributes",
  edgeIntervals: "Edge time intervals",
  edgeWeights: "Edge weights",
  modularityWeights: "Weights valid for modularity",
  edgeRemovalCosts: "Edge removal costs",
  edgeConfidence: "Edge confidence",
  edgeProvenance: "Edge provenance",
  edgeIdentity: "Persistent edge identity"
});
export type GraphTaskEnumerationId =
  | GraphCliqueMode
  | "one-maximum" | "all-maximum" | "certified-one-maximal" | "all-maximal"
  | "unique-core" | "complete-deterministic-partition"
  | "one-shortest-path" | "one-complete-no-route-certificate" | "one-route-witness"
  | "one-complete-blocker-certificate"
  | "one-complete-peeling-certificate"
  | "one-proven-temporal-prefix-optimum"
  | "all-distinct-role-assignments" | "one-proven-lexicographic-optimum"
  | "one-proven-minimum-cost-completion" | "single-query-aggregate"
  | "complete-disjoint-partition-sum" | "all-violations-complete"
  | "one-proven-minimum-cost-proposal" | "all-complete-signed-triads"
  | "one-minimum" | "all-minimum" | "one-minimum-cost" | "all-minimum-cost"
  | "one-optimum" | "all-optima";

export type GraphTaskResultKind =
  | "nodeSet"
  | "componentPartition"
  | "nodeSequence"
  | "certificate"
  | "roleAssignments"
  | "exactCount"
  | "violationList"
  | "integrityRepair"
  | "triadClassification"
  | "nearMatch"
  | "counterfactual"
  | "membershipDiagnosis"
  | "optimumMembership"
  | "constraintDiagnosis"
  | "separator"
  | "communityPartition";

export type GraphTaskSupportingQueryId =
  | "cliqueMaximumMembershipDiagnosis"
  | "kPlexMaximumMembershipDiagnosis"
  | "kPlexMaximumMembershipCounterfactual"
  | "communityPairOptimalMembership"
  | "communityTopologyEditSelection"
  | "kPlexCompletionCounterfactual"
  | "kPlexCompletionWhyNot"
  | "kCoreCompletionCounterfactual"
  | "kCoreMembershipCompletionCounterfactual"
  | "kCoreCompletionWhyNot"
  | "kCoreMembershipCompletionWhyNot"
  | "typedPathCompletionCounterfactual"
  | "typedPathCompletionWhyNot"
  | "typedPathTemporalNoRoute"
  | "typedPathTemporalCompletionWhyNot"
  | "communityConstraintDiagnosis";

type ParsedCommunityConstraintDiagnoses = ReturnType<typeof parseCommunityConstraintDiagnosisResult>;
type GraphTaskSupportingQueryResultFieldsById = {
  cliqueMaximumMembershipDiagnosis: keyof CliqueMaximumMembershipDiagnosis;
  kPlexMaximumMembershipDiagnosis: Exclude<keyof KPlexMaximumMembershipDiagnosis, "optimalMembershipSummary">;
  kPlexMaximumMembershipCounterfactual: keyof import("./kplexMembershipCounterfactual.ts").KPlexMaximumMembershipCounterfactualResult;
  communityPairOptimalMembership: keyof CommunityPairOptimumMembership;
  communityTopologyEditSelection: keyof ReturnType<typeof parseCommunityEditSelectionWitnesses>;
  kPlexCompletionCounterfactual: keyof import("./structuralTasks.ts").KPlexCompletionProposal;
  kPlexCompletionWhyNot: keyof import("./structuralTasks.ts").KPlexCompletionWhyNot;
  kCoreCompletionCounterfactual: keyof KPlexCompletionProposal;
  kCoreMembershipCompletionCounterfactual: keyof KCoreMembershipCompletionProposal;
  kCoreCompletionWhyNot: keyof KCoreCompletionWhyNot;
  kCoreMembershipCompletionWhyNot: keyof KCoreMembershipCompletionWhyNot;
  typedPathCompletionCounterfactual: keyof TypedPathCounterfactualProposal;
  typedPathCompletionWhyNot: keyof TypedPathStaticCounterfactualWhyNot;
  typedPathTemporalNoRoute: keyof TypedPathTemporalNoRouteCertificate;
  typedPathTemporalCompletionWhyNot: keyof TypedPathTemporalCounterfactualWhyNot;
  communityConstraintDiagnosis: ParsedObjectFields<ParsedCommunityConstraintDiagnoses>;
};

export interface GraphTaskSupportingQueryContract {
  id: GraphTaskSupportingQueryId;
  aspEncoding: string;
  encodingVersion: number;
  querySemantics: string;
  parameters: readonly string[];
  /** Input facts consumed by this additional query, including task-local facts. */
  inputPredicates: readonly string[];
  resultKind: GraphTaskResultKind;
  parser: string;
  /** Predicates exposed by #show and interpreted by the supporting query parser. */
  witnessPredicates: readonly string[];
  resultFields: readonly GraphTaskSupportingQueryResultFieldsById[GraphTaskSupportingQueryId][];
  supportedEnumeration: readonly GraphTaskEnumerationId[];
  visualization: string;
  requiredCapabilities: readonly GraphCapabilityId[];
}

export interface GraphTaskContractContext {
  direction?: "directed" | "undirected";
  temporalSemantics?: "static" | TypedPathTemporalSemantics;
  useEdgeWeights?: boolean;
}

export interface GraphTaskEnumerationContext {
  cliqueMode?: GraphCliqueMode;
  minimumCliqueSize?: number;
  enumerateAllOptima?: boolean;
  enumerateAllMaximalKPlex?: boolean;
  partitionedCount?: boolean;
}

export interface GraphTaskContract {
  id: GraphTaskContractId;
  aspEncoding: string;
  encodingVersion: number;
  querySemantics: string;
  parameters: readonly string[];
  /** Input facts read by the encoding, including task-local facts and conditional modes. */
  inputPredicates: readonly string[];
  resultKind: GraphTaskResultKind;
  parser: string;
  /** Predicates exposed through #show and interpreted by the parser. */
  witnessPredicates: readonly string[];
  /** Stable semantic fields exposed by witness parsing; array/scalar results may use a named semantic container field. */
  resultFields: readonly string[];
  /** Fields copied from task configuration into parser results as contextual metadata, not ASP semantics. */
  resultContextFields?: readonly string[];
  /** Stable fields derived by application algorithms outside the ASP witness. */
  applicationDerivedFields?: readonly string[];
  /** Separate ASP queries that explain, diagnose, or extend this task's primary result. */
  supportingQueries?: readonly GraphTaskSupportingQueryContract[];
  supportedEnumeration: readonly GraphTaskEnumerationId[];
  visualization: string;
  requiredCapabilities: readonly GraphCapabilityId[];
}

type ComponentPartitionView = { components: ReturnType<typeof parseWitnessComponents> };
type WeakComponentPartitionView = { components: ReturnType<typeof parseWitnessWeakComponents> };
type StrongComponentPartitionView = { components: ReturnType<typeof parseWitnessStrongComponents> };
type MotifCountView = { count: NonNullable<ReturnType<typeof parseTypedMotifCount>> };
type ParsedTypedMotifMatch = NonNullable<ReturnType<typeof parseTypedMotifMatches>>[number];
type TypedMotifSemanticView = Pick<ParsedTypedMotifMatch,
  "roles" | "nodeIds" | "timeValue" | "supportingEdges" | "absenceConditions" | "inducedEdgeTypes">;
type TemporalMotifSemanticView = Pick<ParsedTypedMotifMatch,
  "roles" | "nodeIds" | "timeValue" | "maximumSpan" | "supportingEdges">;
type ParsedTypedMotifNearMatch = NonNullable<ReturnType<typeof parseTypedMotifNearMatches>>[number];
type TypedMotifNearMatchSemanticView = Pick<ParsedTypedMotifNearMatch,
  "roles" | "missingRoles" | "missingPatterns" | "unresolvedPatterns" | "violatedAbsencePatterns" |
  "unresolvedAbsencePatterns" | "supportingEdges" | "temporalEvidence">;
type ParsedMotifCompletionCounterfactual = NonNullable<ReturnType<typeof parseTypedMotifCompletionCounterfactuals>>[number];
type MotifCompletionCounterfactualSemanticView = Pick<ParsedMotifCompletionCounterfactual,
  "totalCost" | "match" | "addedEdges">;

type ParsedObjectFields<Result> = Result extends null | undefined ? never
  : Result extends readonly (infer Item)[]
    ? Item extends readonly unknown[] ? never : Item extends object ? keyof Item : never
    : Result extends object ? keyof Result : never;

type GraphTaskResultKindById = {
  clique: "nodeSet";
  kPlex: "nodeSet";
  maximalKPlex: "nodeSet";
  kCore: "nodeSet";
  components: "componentPartition";
  connectedComponents: "componentPartition";
  weakComponents: "componentPartition";
  strongComponents: "componentPartition";
  path: "nodeSequence";
  boundedPath: "certificate";
  typedPath: "nodeSequence";
  typedMotif: "roleAssignments";
  temporalMotif: "roleAssignments";
  typedMotifNearMatch: "nearMatch";
  motifCompletionCounterfactual: "counterfactual";
  motifCount: "exactCount";
  graphIntegrity: "violationList";
  minimumIntegrityRepair: "integrityRepair";
  signedTriads: "triadClassification";
  contextualClique: "nodeSet";
  dominatingSet: "nodeSet";
  minimumNodeSeparator: "separator";
  minimumCostNodeSeparator: "separator";
  minimumEdgeSeparator: "separator";
  minimumCostEdgeSeparator: "separator";
  communities: "communityPartition";
};

type GraphTaskResultFieldsById = {
  clique: ParsedObjectFields<ReturnType<typeof parseWitnessCliqueResults>>;
  kPlex: ParsedObjectFields<ReturnType<typeof parseWitnessKPlexExplanations>>;
  maximalKPlex: ParsedObjectFields<ReturnType<typeof parseWitnessMaximalKPlexExplanations>>;
  kCore: ParsedObjectFields<ReturnType<typeof parseWitnessKCoreExplanations>>;
  components: keyof ComponentPartitionView;
  connectedComponents: keyof ComponentPartitionView;
  weakComponents: keyof WeakComponentPartitionView;
  strongComponents: keyof StrongComponentPartitionView;
  path: ParsedObjectFields<ReturnType<typeof parseWitnessMinimumHopPathWitness>>;
  boundedPath: ParsedObjectFields<ReturnType<typeof parseBoundedPathNoRouteCertificate>>;
  typedPath: ParsedObjectFields<ReturnType<typeof parseWitnessTypedPath>>
    | ParsedObjectFields<ReturnType<typeof parseWitnessTemporalTypedPath>>;
  typedMotif: keyof TypedMotifSemanticView;
  temporalMotif: keyof TemporalMotifSemanticView;
  typedMotifNearMatch: keyof TypedMotifNearMatchSemanticView;
  motifCompletionCounterfactual: keyof MotifCompletionCounterfactualSemanticView;
  motifCount: keyof MotifCountView;
  graphIntegrity: ParsedObjectFields<ReturnType<typeof parseIntegrityViolations>>;
  minimumIntegrityRepair: ParsedObjectFields<ReturnType<typeof parseIntegrityRepairProposal>>;
  signedTriads: ParsedObjectFields<ReturnType<typeof parseSignedTriadResults>>;
  contextualClique: keyof ContextualCliqueResult;
  dominatingSet: ParsedObjectFields<ReturnType<typeof parseWitnessDominatingSetExplanations>>;
  minimumNodeSeparator: ParsedObjectFields<ReturnType<typeof parseWitnessRemovedNodeSetExplanations>>;
  minimumCostNodeSeparator: ParsedObjectFields<ReturnType<typeof parseWitnessRemovedNodeSetExplanations>>;
  minimumEdgeSeparator: ParsedObjectFields<ReturnType<typeof parseWitnessRemovedEdgeSetExplanations>>;
  minimumCostEdgeSeparator: ParsedObjectFields<ReturnType<typeof parseWitnessRemovedEdgeSetExplanations>>;
  communities: ParsedObjectFields<ReturnType<typeof parseWitnessModularityPartitions>>;
};

type GraphTaskApplicationFieldsById = {
  [Task in GraphTaskContractId]: Task extends "kCore" ? "coreNumbers"
    : Task extends "motifCount" ? "partitionCount"
      : Task extends "minimumCostNodeSeparator" ? "minimumNodeRemovalCost"
        : Task extends "minimumCostEdgeSeparator" ? "minimumCutCost"
          : Task extends "communities" ? "attributeBoundCounts"
            : never;
};

type GraphTaskResultContextFieldsById = {
  [Task in GraphTaskContractId]: Task extends
    "typedMotif" | "temporalMotif" | "typedMotifNearMatch" | "motifCompletionCounterfactual"
      ? "templateId" | "label"
      : never;
};

type GraphTaskContractDefinition<Id extends GraphTaskContractId> = Omit<
  GraphTaskContract,
  "id" | "resultKind" | "resultFields" | "resultContextFields" | "applicationDerivedFields" | "requiredCapabilities"
> & {
  id: Id;
  resultKind: GraphTaskResultKindById[Id];
  resultFields: readonly GraphTaskResultFieldsById[Id][];
  resultContextFields?: readonly GraphTaskResultContextFieldsById[Id][];
  applicationDerivedFields?: readonly GraphTaskApplicationFieldsById[Id][];
  requiredCapabilities: readonly GraphCapabilityId[];
};

type GraphTaskContractRegistry = {
  [Id in GraphTaskContractId]: GraphTaskContractDefinition<Id>;
};

/**
 * Source of truth for implemented ASP task contracts. inputPredicates is the
 * union of graph and data-projection facts consumed across supported modes;
 * some entries are conditional (for example group filters or temporal modes).
 * Bump encodingVersion when answer-set meaning or witness vocabulary changes.
 */
export const GRAPH_TASK_CONTRACTS: Readonly<GraphTaskContractRegistry> = Object.freeze({
  contextualClique: {
    id: "contextualClique",
    aspEncoding: "maximum-pairwise-context-supported-group",
    encodingVersion: 1,
    querySemantics: "Maximizes the number of typed focal nodes, requiring every pair to share at least one context node through a configured edge type. Different pairs may use different contexts; a single institution common to the whole group is not required.",
    parameters: ["focusNodeTypes", "contextNodeTypes", "edgeTypes", "minimumSize", "group", "enumerateAllOptima"],
    inputPredicates: ["node_type/2", "contextual_focus_type/1", "contextual_context_type/1", "contextual_edge_type/1", "contextual_selected_group/1", "group/2", "edge_record/1", "edge_source/2", "edge_target/2", "edge_type/2"],
    resultKind: "nodeSet",
    parser: "parseContextualCliqueResults",
    witnessPredicates: ["in/1", "contextual_pair_context/3"],
    resultFields: ["nodeIds", "sourceNodeIds", "pairWitnesses"],
    supportedEnumeration: ["one-maximum", "all-maximum"],
    visualization: "Highlights the members, the contexts chosen for each pair and the records that support the incidences.",
    requiredCapabilities: ["undirectedAdjacency", "nodeTypes", "edgeTypes"]
  },
  clique: {
    id: "clique",
    aspEncoding: "clique-selection",
    encodingVersion: 1,
    querySemantics: "Selects pairwise adjacent nodes and, depending on the mode, enumerates maximal cliques, all cliques above a minimum threshold or all maximum-cardinality cliques.",
    parameters: ["mode", "minimumSize", "group"],
    inputPredicates: ["node/1", "edge/2", "group/2", "edge_record/1", "edge_source/2", "edge_target/2"],
    resultKind: "nodeSet",
    parser: "parseWitnessCliques / parseWitnessCliqueResults",
    witnessPredicates: ["in/1", "clique_edge_support/2", "clique_edge_support/3"],
    resultFields: ["nodeIds", "supportingEdges"],
    supportedEnumeration: ["maximal", "all", "maximum"],
    visualization: "Highlights the members and the edge records that support the pairs.",
    requiredCapabilities: ["undirectedAdjacency"],
    supportingQueries: [{
      id: "cliqueMaximumMembershipDiagnosis",
      aspEncoding: "maximum-clique-with-required-node",
      encodingVersion: 1,
      querySemantics: "Maximizes the clique while forcing the membership of a chosen node; comparison with the global maximum size establishes whether the node can belong to an optimum.",
      parameters: ["group", "targetNode", "globalMaximumSize"],
      inputPredicates: ["node/1", "edge/2", "group/2"],
      resultKind: "membershipDiagnosis",
      parser: "parseCliqueMaximumMembershipDiagnosis",
      witnessPredicates: ["in/1"],
      resultFields: ["targetNodeId", "globalMaximumSize", "maximumContainingSize", "sizeGap", "outcome", "witnessNodeIds", "supportingEdges"],
      supportedEnumeration: ["one-optimum"],
      visualization: "Highlights the largest optimal clique that contains the requested node and its supporting edges.",
      requiredCapabilities: ["undirectedAdjacency"]
    }]
  },
  kPlex: {
    id: "kPlex",
    aspEncoding: "maximum-s-plex-search",
    encodingVersion: 1,
    querySemantics: "Maximizes the cardinality of an s-plex: each member has at most s−1 distinct non-neighbors in the group.",
    parameters: ["s", "group", "enumerateAllOptima"],
    inputPredicates: ["node/1", "edge/2", "group/2"],
    resultKind: "nodeSet",
    parser: "parseWitnessKPlexExplanations",
    witnessPredicates: ["in/1", "missing_tie/2"],
    resultFields: ["nodeIds", "missingTiePairs"],
    supportedEnumeration: ["one-maximum", "all-maximum"],
    visualization: "Highlights members, allowed missing pairs and supporting records.",
    requiredCapabilities: ["undirectedAdjacency"],
    supportingQueries: [{
      id: "kPlexMaximumMembershipDiagnosis",
      aspEncoding: "maximum-s-plex-with-required-node",
      encodingVersion: 1,
      querySemantics: "Maximizes an s-plex while forcing the membership of the chosen node; comparison with the global maximum size measures the membership gap.",
      parameters: ["s", "group", "targetNode", "globalMaximumSize"],
      inputPredicates: ["node/1", "edge/2", "group/2"],
      resultKind: "membershipDiagnosis",
      parser: "parseKPlexMaximumMembershipDiagnosis",
      witnessPredicates: ["in/1", "missing_tie/2"],
      resultFields: ["targetNodeId", "s", "globalMaximumSize", "maximumContainingSize", "sizeGap", "outcome", "witnessNodeIds", "missingPairs"],
      supportedEnumeration: ["one-maximum"],
      visualization: "Highlights the maximum-size k-plex that contains the node, including the allowed missing pairs.",
      requiredCapabilities: ["undirectedAdjacency"]
    }, {
      id: "kPlexMaximumMembershipCounterfactual",
      aspEncoding: "minimum-cost-s-plex-maximum-membership-counterfactual",
      encodingVersion: 1,
      querySemantics: "Orders the subsets of the explicitly declared additional edges by non-decreasing cost. For each hypothetical graph it requires a proof of the global s-plex optimum and one of the optimum with the target forced; it accepts the first subset for which the two cardinalities coincide. The search is limited to eight eligible candidates and does not modify the observed data.",
      parameters: ["s", "group", "targetNode", "edgeAdditions", "candidateLimit"],
      inputPredicates: ["node/1", "edge/2", "group/2", "cf_kpmc_candidate/1", "cf_kpmc_candidate_cost/2"],
      resultKind: "counterfactual",
      parser: "searchMinimumCostKPlexMaximumMembershipCounterfactual (paired parseKPlex maximum queries)",
      witnessPredicates: ["cf_kpmc_add_edge/1", "in/1", "missing_tie/2"],
      resultFields: ["targetNodeId", "s", "globalMaximumSize", "maximumContainingSize", "sizeGap", "outcome", "witnessNodeIds", "missingPairs", "selectedEdges", "candidateCount", "totalCost", "testedCandidateSets"],
      supportedEnumeration: ["one-proven-minimum-cost-proposal"],
      visualization: "Shows the maximum k-plex with the target on the hypothetical graph and only the selected candidate additions; observed data and unselected edges remain unchanged.",
      requiredCapabilities: ["undirectedAdjacency"]
    }, {
      id: "kPlexCompletionCounterfactual",
      aspEncoding: "minimum-cost-s-plex-edge-completion",
      encodingVersion: 1,
      querySemantics: "Keeps the chosen cohort fixed and selects only explicitly candidate edge additions, minimizing their cost until every node has at most s−1 non-neighbors in the cohort. The additions are hypothetical and do not change the observed graph; the edge type is edit metadata, not an ASP eligibility condition.",
      parameters: ["s", "cohort", "edgeAdditions", "enumerateAllOptima"],
      inputPredicates: ["edge/2", "cf_plex_cohort/1", "cf_plex_candidate/5"],
      resultKind: "counterfactual",
      parser: "parseKPlexCompletionCounterfactuals",
      witnessPredicates: ["cf_add_edge/1"],
      resultFields: ["totalCost", "addedEdges"],
      supportedEnumeration: ["one-proven-minimum-cost-proposal", "all-minimum-cost"],
      visualization: "Shows only the selected candidate additions and the total cost of the minimum completion.",
      requiredCapabilities: ["undirectedAdjacency"]
    }, {
      id: "kPlexCompletionWhyNot",
      aspEncoding: "s-plex-candidate-capacity-certificate",
      encodingVersion: 1,
      querySemantics: "For a fixed cohort, classifies the missing pairs covered neither by the observed edges nor by any candidate; flags the nodes with at least s missing neighbors that cannot be completed. It is an explanation relative to the entire declared candidate set, not a search for a new cohort nor a probabilistic evaluation.",
      parameters: ["s", "cohort", "edgeAdditions"],
      inputPredicates: ["edge/2", "cf_plex_diag_cohort/1", "cf_plex_diag_candidate/3"],
      resultKind: "certificate",
      parser: "parseKPlexCompletionWhyNot",
      witnessPredicates: ["cf_plex_diag_unfillable_pair/2", "cf_plex_diag_blocker/1"],
      resultFields: ["targetS", "cohortNodeIds", "candidateEdgeIds", "unfillableMissingPairs", "blockers"],
      supportedEnumeration: ["one-complete-blocker-certificate"],
      visualization: "Highlights pairs that no candidate can fill and nodes that exceed the allowed non-neighbor threshold.",
      requiredCapabilities: ["undirectedAdjacency"]
    }]
  },
  maximalKPlex: {
    id: "maximalKPlex",
    aspEncoding: "maximal-s-plex-certificate",
    encodingVersion: 1,
    querySemantics: "Returns an inclusion-maximal s-plex; maximal does not mean maximum cardinality.",
    parameters: ["s", "group", "enumerateAllMaximalKPlex"],
    inputPredicates: ["node/1", "edge/2", "group/2"],
    resultKind: "nodeSet",
    parser: "parseWitnessMaximalKPlexExplanations",
    witnessPredicates: ["in/1", "missing_tie/2", "maximal_candidate/1", "maximal_blocked_by_degree/2", "maximal_blocked_by_member/3"],
    resultFields: ["nodeIds", "missingTiePairs", "candidateNodeIds", "blockers"],
    supportedEnumeration: ["certified-one-maximal", "all-maximal"],
    visualization: "Highlights members, missing ties and the certificate that prevents any extension.",
    requiredCapabilities: ["undirectedAdjacency"]
  },
  kCore: {
    id: "kCore",
    aspEncoding: "k-core-membership-and-peeling",
    encodingVersion: 1,
    querySemantics: "Computes the maximal induced k-core at threshold k according to the undirected degree or the declared incoming, outgoing or mutual mode. The optional full core-number profile is computed by the application with bucket peeling and is not an ASP output.",
    parameters: ["k", "directionMode", "group", "includeKCoreNumbers", "explainKCoreExclusions"],
    inputPredicates: ["node/1", "edge/2", "group/2"],
    resultKind: "nodeSet",
    parser: "parseWitnessKCoreExplanations / parseWitnessKCorePeelingRound",
    witnessPredicates: ["in/1", "core_support/2", "peeled_at/2", "peel_support/3", "peeled/1", "peel_support/2"],
    resultFields: ["nodeIds", "supportPairs", "peeling"],
    applicationDerivedFields: ["coreNumbers"],
    supportedEnumeration: ["unique-core"],
    visualization: "Highlights the core, the neighbors that attest the threshold and, on request, the peeling rounds.",
    requiredCapabilities: [],
    supportingQueries: [{
      id: "kCoreCompletionCounterfactual",
      aspEncoding: "minimum-cost-fixed-cohort-k-core-completion",
      encodingVersion: 1,
      querySemantics: "Keeps the cohort fixed and minimizes the cost of only the candidate additions needed for every node of the cohort to have internal degree at least k. It is a degree completion of the cohort, not a membership query that chooses a k-core subset.",
      parameters: ["k", "cohort", "edgeAdditions", "enumerateAllOptima"],
      inputPredicates: ["edge/2", "cf_core_cohort/1", "cf_core_candidate/5"],
      resultKind: "counterfactual",
      parser: "parseKCoreCompletionCounterfactuals",
      witnessPredicates: ["cf_core_add_edge/1"],
      resultFields: ["totalCost", "addedEdges"],
      supportedEnumeration: ["one-proven-minimum-cost-proposal", "all-minimum-cost"],
      visualization: "Highlights the minimum hypothetical additions that bring every node of the cohort to threshold k.",
      requiredCapabilities: ["undirectedAdjacency"]
    }, {
      id: "kCoreMembershipCompletionCounterfactual",
      aspEncoding: "minimum-cost-target-k-core-membership-completion",
      encodingVersion: 1,
      querySemantics: "Chooses a subset of the candidate domain that contains the target and minimizes the candidate additions needed for that subset to have internal degree at least k; the witness includes the subset that certifies membership. Enumeration projects onto the added edge sets only, so as not to duplicate the same completion with different core witnesses.",
      parameters: ["k", "targetNode", "candidateNodes", "edgeAdditions", "enumerateAllOptima"],
      inputPredicates: ["edge/2", "cf_core_pool/1", "cf_core_membership_candidate/4"],
      resultKind: "counterfactual",
      parser: "parseKCoreMembershipCompletionCounterfactuals",
      witnessPredicates: ["cf_core_membership_add_edge/1", "cf_core_member/1"],
      resultFields: ["totalCost", "addedEdges", "coreWitnessNodeIds"],
      supportedEnumeration: ["one-proven-minimum-cost-proposal", "all-minimum-cost"],
      visualization: "Shows the added edges and a verified k-core subset that contains the target.",
      requiredCapabilities: ["undirectedAdjacency"]
    }, {
      id: "kCoreCompletionWhyNot",
      aspEncoding: "fixed-cohort-k-core-capacity-certificate",
      encodingVersion: 1,
      querySemantics: "Compares, for every node of the cohort, the observed degree with the maximum degree attainable using all the declared candidates; a blocker has a maximum degree below k. The certificate concerns this cohort and this closed universe of additions.",
      parameters: ["k", "cohort", "edgeAdditions"],
      inputPredicates: ["edge/2", "cf_core_diag_cohort/1", "cf_core_diag_candidate/3"],
      resultKind: "certificate",
      parser: "parseKCoreCompletionWhyNot",
      witnessPredicates: ["cf_core_diag_current_degree/2", "cf_core_diag_maximum_degree/2", "cf_core_diag_blocker/1"],
      resultFields: ["targetK", "cohortNodeIds", "candidateEdgeIds", "blockers"],
      supportedEnumeration: ["one-complete-blocker-certificate"],
      visualization: "Shows current degrees, maximum reachable degrees and the nodes that prevent completion of the cohort.",
      requiredCapabilities: ["undirectedAdjacency"]
    }, {
      id: "kCoreMembershipCompletionWhyNot",
      aspEncoding: "target-k-core-membership-peeling-certificate",
      encodingVersion: 1,
      querySemantics: "Adds all the declared candidates to the graph and certifies the exclusion of the target through synchronous peeling of the candidate domain. It can return the full peeling or the exact prefix up to the removal of the target; on large domains the runtime splits the rounds into ASP batches.",
      parameters: ["k", "targetNode", "candidateNodes", "edgeAdditions", "stopAfterTargetRemoval"],
      inputPredicates: ["edge/2", "cf_kcm_diag_node/1", "cf_kcm_diag_target/1", "cf_kcm_diag_candidate/3"],
      resultKind: "certificate",
      parser: "parseKCoreMembershipCompletionWhyNot",
      witnessPredicates: ["cf_kcm_diag_peeled_at/2", "cf_kcm_diag_peel_support/3"],
      resultFields: ["targetK", "targetNodeId", "candidateNodeIds", "candidateEdgeIds", "peelingScope", "peeling"],
      supportedEnumeration: ["one-complete-peeling-certificate"],
      visualization: "Shows the round in which the target is eliminated and the still-active neighbors that justify each step.",
      requiredCapabilities: ["undirectedAdjacency"]
    }]
  },
  components: {
    id: "components",
    aspEncoding: "connected-components",
    encodingVersion: 1,
    querySemantics: "Partitions all eligible nodes into the connected components of the undirected projection.",
    parameters: ["group"],
    inputPredicates: ["node/1", "edge/2", "group/2"],
    resultKind: "componentPartition",
    parser: "parseWitnessComponents",
    witnessPredicates: ["component/2"],
    resultFields: ["components"],
    supportedEnumeration: ["complete-deterministic-partition"],
    visualization: "Colors and highlights each component of the complete partition.",
    requiredCapabilities: ["undirectedAdjacency"]
  },
  connectedComponents: {
    id: "connectedComponents",
    aspEncoding: "connected-components",
    encodingVersion: 1,
    querySemantics: "Partitions all eligible nodes into the connected components of the undirected projection.",
    parameters: ["group"],
    inputPredicates: ["node/1", "edge/2", "group/2"],
    resultKind: "componentPartition",
    parser: "parseWitnessComponents",
    witnessPredicates: ["component/2"],
    resultFields: ["components"],
    supportedEnumeration: ["complete-deterministic-partition"],
    visualization: "Colors and highlights each component of the complete partition.",
    requiredCapabilities: ["undirectedAdjacency"]
  },
  weakComponents: {
    id: "weakComponents",
    aspEncoding: "weakly-connected-components",
    encodingVersion: 1,
    querySemantics: "Partitions the nodes into weak components, ignoring orientation for connectivity only.",
    parameters: ["group"],
    inputPredicates: ["node/1", "edge/2", "group/2"],
    resultKind: "componentPartition",
    parser: "parseWitnessWeakComponents",
    witnessPredicates: ["weak_component/2"],
    resultFields: ["components"],
    supportedEnumeration: ["complete-deterministic-partition"],
    visualization: "Highlights each weak component, preserving the original arrows.",
    requiredCapabilities: ["directedEdges"]
  },
  strongComponents: {
    id: "strongComponents",
    aspEncoding: "strongly-connected-components",
    encodingVersion: 1,
    querySemantics: "Partitions the nodes according to mutual reachability, respecting edge direction.",
    parameters: ["group"],
    inputPredicates: ["node/1", "edge/2", "group/2"],
    resultKind: "componentPartition",
    parser: "parseWitnessStrongComponents",
    witnessPredicates: ["strong_component/2"],
    resultFields: ["components"],
    supportedEnumeration: ["complete-deterministic-partition"],
    visualization: "Highlights each strong component, respecting the original arrows.",
    requiredCapabilities: ["directedEdges"]
  },
  path: {
    id: "path",
    aspEncoding: "minimum-hop-path-with-bound",
    encodingVersion: 1,
    querySemantics: "Finds a simple path with the minimum number of edges between two nodes within the configured limit.",
    parameters: ["startNodeId", "goalNodeId", "maximumHops", "group"],
    inputPredicates: ["node/1", "group/2", "path_edge_record/1", "path_edge_source/2", "path_edge_target/2"],
    resultKind: "nodeSequence",
    parser: "parseWitnessMinimumHopPathWitness",
    witnessPredicates: ["path_length/1", "at/2", "path_edge_support/2", "path_minimality_certificate/1", "path_shorter_reachable/2"],
    resultFields: ["nodeIds", "edgeIdsByStep", "minimalityCertificate"],
    supportedEnumeration: ["one-shortest-path"],
    visualization: "Highlights the ordered sequence and all the edge records that support it.",
    requiredCapabilities: []
  },
  boundedPath: {
    id: "boundedPath",
    aspEncoding: "bounded-path-no-route-certificate",
    encodingVersion: 1,
    querySemantics: "When no path exists within the requested limit, returns a reachability certificate by depth.",
    parameters: ["startNodeId", "goalNodeId", "maximumHops", "group"],
    inputPredicates: ["node/1", "group/2", "path_edge_record/1", "path_edge_source/2", "path_edge_target/2"],
    resultKind: "certificate",
    parser: "parseBoundedPathNoRouteCertificate",
    witnessPredicates: ["path_no_route_certificate/1", "path_no_route_reachable/2"],
    resultFields: ["maximumLength", "reachableByDepth"],
    supportedEnumeration: ["one-complete-no-route-certificate"],
    visualization: "Highlights the nodes reachable at each depth within the limit.",
    requiredCapabilities: []
  },
  typedPath: {
    id: "typedPath",
    aspEncoding: "typed-simple-path",
    encodingVersion: 1,
    querySemantics: "Finds a simple path that exactly follows the ordered sequence of types; the temporal mode is declared separately.",
    parameters: ["startNodeId", "goalNodeId", "edgeTypeSequence", "group", "temporalSemantics", "strictTemporalOrder"],
    inputPredicates: ["node/1", "group/2", "edge_record/1", "edge_source/2", "edge_target/2", "edge_type/2", "edge_valid_from/2", "edge_valid_to/2"],
    resultKind: "nodeSequence",
    parser: "parseWitnessTypedPath / parseWitnessTemporalTypedPath",
    witnessPredicates: ["typed_path_node/2", "typed_path_edge/2", "typed_path_time/1", "typed_path_ordered_support/3", "typed_path_edge_support/2"],
    resultFields: ["nodeIds", "edgeIdsByStep", "temporalSemantics", "commonTimeValue", "startTimeValuesByStep"],
    supportedEnumeration: ["one-route-witness"],
    visualization: "Highlights the path, the sequence of types, the source records and the temporal supports.",
    requiredCapabilities: ["edgeTypes"],
    supportingQueries: [{
      id: "typedPathCompletionCounterfactual",
      aspEncoding: "minimum-cost-typed-path-edge-completion",
      encodingVersion: 1,
      querySemantics: "Keeps endpoints, direction, domain and the exact type sequence fixed, minimizing the cost of only the declared additions. Supports static, co-validity and start-order modes; for the temporal variants every candidate must declare intervals compatible with the graph encoding.",
      parameters: ["startNode", "goalNode", "edgeTypeSequence", "group", "direction", "temporalSemantics", "strictTemporalOrder", "edgeAdditions", "enumerateAllOptima"],
      inputPredicates: ["node/1", "group/2", "edge_record/1", "edge_source/2", "edge_target/2", "edge_type/2", "edge_valid_from/2", "edge_valid_to/2", "cf_typed_path_candidate/5", "cf_typed_path_candidate/7"],
      resultKind: "counterfactual",
      parser: "parseTypedPathCompletionCounterfactuals",
      witnessPredicates: ["typed_path_node/2", "typed_path_edge/2", "typed_path_time/1", "typed_path_ordered_support/3", "typed_path_edge_support/2", "cf_typed_path_add_edge/1"],
      resultFields: ["totalCost", "path", "addedEdges"],
      supportedEnumeration: ["one-proven-minimum-cost-proposal", "all-minimum-cost"],
      visualization: "Highlights the verified path, the added candidate records and, when present, the temporal proof.",
      requiredCapabilities: ["edgeTypes"]
    }, {
      id: "typedPathCompletionWhyNot",
      aspEncoding: "typed-path-candidate-supergraph-reachability-certificate",
      encodingVersion: 1,
      querySemantics: "Builds the reachability closure by prefixes of the typed sequence in the supergraph that contains all the candidate additions; the certificate explains where the route breaks or whether the target is reachable only with a path that repeats nodes, not with a simple path.",
      parameters: ["startNode", "goalNode", "edgeTypeSequence", "group", "direction", "edgeAdditions"],
      inputPredicates: ["node/1", "group/2", "edge_record/1", "edge_source/2", "edge_target/2", "edge_type/2", "cf_typed_path_why_not_candidate/1"],
      resultKind: "certificate",
      parser: "parseTypedPathCompletionWhyNotCertificate",
      witnessPredicates: ["typed_path_no_route_step/1", "typed_path_no_route_node/2", "typed_path_no_route_goal_reachable/0", "cf_typed_path_why_not_candidate/1"],
      resultFields: ["edgeTypeSequence", "reachableByStep", "goalReachableAsWalk", "firstEmptyStep", "candidateEdgeIds"],
      supportedEnumeration: ["one-complete-no-route-certificate"],
      visualization: "Shows the reachable layers, the first empty prefix or the complete path with repeated nodes.",
      requiredCapabilities: ["edgeTypes"]
    }, {
      id: "typedPathTemporalNoRoute",
      aspEncoding: "maximum-temporal-typed-walk-prefix",
      encodingVersion: 1,
      querySemantics: "After proving that no simple temporal path exists, maximizes the prefix length of a typed path with possibly repeated nodes and checks whether it reaches the target; requires a single instant valid for all edges or the order of validity starts, depending on the chosen mode. A path that revisits nodes is not considered simple.",
      parameters: ["startNode", "goalNode", "edgeTypeSequence", "group", "direction", "temporalSemantics", "strictTemporalOrder"],
      inputPredicates: ["node/1", "group/2", "edge_record/1", "edge_source/2", "edge_target/2", "edge_type/2", "edge_valid_from/2", "edge_valid_to/2"],
      resultKind: "certificate",
      parser: "parseTypedPathTemporalNoRouteCertificate",
      witnessPredicates: ["temporal_typed_path_depth/1", "temporal_typed_path_node/2", "temporal_typed_path_edge/2", "temporal_typed_path_goal_reachable/0", "temporal_typed_path_common_start/1", "temporal_typed_path_ordered_start/3"],
      resultFields: ["edgeTypeSequence", "temporalSemantics", "walk", "maximumPrefixLength", "goalReachableAsWalk", "firstBlockedStep", "repeatedNodeIds", "commonTimeValue", "startTimeValuesByStep"],
      supportedEnumeration: ["one-proven-temporal-prefix-optimum"],
      visualization: "Highlights the longest observed temporal prefix and the constraint that prevents the next step or the completion of a simple path.",
      requiredCapabilities: ["edgeTypes", "edgeIntervals"]
    }, {
      id: "typedPathTemporalCompletionWhyNot",
      aspEncoding: "temporal-typed-path-candidate-supergraph-prefix-certificate",
      encodingVersion: 1,
      querySemantics: "Computes the longest temporal prefix in the supergraph formed by all observed edges and all declared candidates, using a common instant of validity or the order of starts. Reports any complete path with repeated nodes and independently verifies the records, the intervals and the domain; it does not consider it a simple path.",
      parameters: ["startNode", "goalNode", "edgeTypeSequence", "group", "direction", "temporalSemantics", "strictTemporalOrder", "edgeAdditions"],
      inputPredicates: ["node/1", "group/2", "edge_record/1", "edge_source/2", "edge_target/2", "edge_type/2", "edge_valid_from/2", "edge_valid_to/2", "cf_typed_path_temporal_why_not_candidate/1"],
      resultKind: "certificate",
      parser: "parseTypedPathTemporalCompletionWhyNotCertificate",
      witnessPredicates: ["temporal_typed_path_depth/1", "temporal_typed_path_node/2", "temporal_typed_path_edge/2", "temporal_typed_path_goal_reachable/0", "temporal_typed_path_common_start/1", "temporal_typed_path_ordered_start/3", "cf_typed_path_temporal_why_not_candidate/1"],
      resultFields: ["edgeTypeSequence", "temporalSemantics", "walk", "maximumPrefixLength", "goalReachableAsWalk", "firstBlockedStep", "repeatedNodeIds", "commonTimeValue", "startTimeValuesByStep", "candidateEdgeIds"],
      supportedEnumeration: ["one-proven-temporal-prefix-optimum"],
      visualization: "Highlights the maximum temporal prefix, the included candidates, the revisited nodes and the proof of co-validity or temporal order.",
      requiredCapabilities: ["edgeTypes", "edgeIntervals"]
    }]
  },
  typedMotif: {
    id: "typedMotif",
    aspEncoding: "configured-typed-motif",
    encodingVersion: 1,
    querySemantics: "Instantiates node roles and relations required by the configured template, preserving the declared direction.",
    parameters: ["template", "group", "roleFilters", "enumeration", "countPartitionSize"],
    inputPredicates: ["node/1", "group/2", "node_type/2", "node_attribute/3", "edge_source/2", "edge_target/2", "edge_type/2", "edge_attribute/3"],
    resultKind: "roleAssignments",
    parser: "parseTypedMotifMatches",
    witnessPredicates: ["motif_match/2", "motif_edge_support/2", "motif_ordered_support/3"],
    resultFields: ["roles", "nodeIds", "timeValue", "supportingEdges", "absenceConditions", "inducedEdgeTypes"],
    resultContextFields: ["templateId", "label"],
    supportedEnumeration: ["all-distinct-role-assignments"],
    visualization: "Highlights each role and the records that witness each requested pattern.",
    requiredCapabilities: ["nodeTypes", "edgeTypes"]
  },
  temporalMotif: {
    id: "temporalMotif",
    aspEncoding: "configured-temporal-motif",
    encodingVersion: 1,
    querySemantics: "Instantiates the typed template while respecting co-validity or temporal order on the intervals of the mapped edges.",
    parameters: ["template", "group", "roleFilters", "temporalSemantics", "maximumSpan", "countPartitionSize"],
    inputPredicates: ["node/1", "group/2", "node_type/2", "node_attribute/3", "edge_source/2", "edge_target/2", "edge_type/2", "edge_attribute/3", "edge_valid_from/2", "edge_valid_to/2"],
    resultKind: "roleAssignments",
    parser: "parseTypedMotifMatches",
    witnessPredicates: ["motif_match/2", "motif_time/1", "motif_edge_support/2", "motif_ordered_support/3"],
    resultFields: ["roles", "nodeIds", "timeValue", "maximumSpan", "supportingEdges"],
    resultContextFields: ["templateId", "label"],
    supportedEnumeration: ["all-distinct-role-assignments"],
    visualization: "Highlights the roles and the records/times that witness the temporal realization.",
    requiredCapabilities: ["nodeTypes", "edgeTypes", "edgeIntervals"]
  },
  typedMotifNearMatch: {
    id: "typedMotifNearMatch",
    aspEncoding: "lexicographic-typed-motif-near-match",
    encodingVersion: 1,
    querySemantics: "Finds an optimal partial assignment: first minimizes roles without a candidate, then missing required relations and present forbidden relations; in the temporal variant it also minimizes temporal impediments according to the priority declared in the encoding. Absent or invalid intervals are task diagnostics, not a condition that disables it; maximumSpan still requires a representable metric.",
    parameters: ["template", "group", "roleFilters", "temporalSemantics", "maximumSpan"],
    inputPredicates: [
      "node/1", "group/2", "node_type/2", "node_attribute/3", "edge_source/2", "edge_target/2",
      "edge_type/2", "edge_attribute/3", "edge_valid_from/2", "edge_valid_to/2", "asp_time_metric/3"
    ],
    resultKind: "nearMatch",
    parser: "parseTypedMotifNearMatches",
    witnessPredicates: [
      "motif_match/2", "motif_role_unassigned/1", "motif_edge_missing/1", "motif_edge_unresolved/1",
      "motif_absent_edge_violated/1", "motif_absent_edge_unresolved/1", "motif_absent_edge_violation_witness/2",
      "motif_edge_witness/2", "motif_diagnostic_time/1", "motif_diagnostic_active/2",
      "motif_temporal_unavailable/1", "motif_temporal_inactive/1", "motif_diagnostic_support/3",
      "motif_order_violation/2", "motif_temporal_span_violation/0"
    ],
    resultFields: [
      "roles", "missingRoles", "missingPatterns", "unresolvedPatterns", "violatedAbsencePatterns",
      "unresolvedAbsencePatterns", "supportingEdges", "temporalEvidence"
    ],
    resultContextFields: ["templateId", "label"],
    supportedEnumeration: ["one-proven-lexicographic-optimum"],
    visualization: "Highlights assigned roles, missing or forbidden relations and the available temporal witnesses.",
    requiredCapabilities: ["nodeTypes", "edgeTypes"]
  },
  motifCompletionCounterfactual: {
    id: "motifCompletionCounterfactual",
    aspEncoding: "authorized-motif-completion-additions",
    encodingVersion: 1,
    querySemantics: "Minimizes the cost of the hypothetical edges chosen from the configured edgeAdditions domain and requires the complete template to have a witness in the extended graph; roles, attributes, forbidden relations and temporal semantics remain ASP constraints. No hypothetical edge is inserted into the observed graph.",
    parameters: ["template", "group", "edgeAdditions", "candidateCosts", "temporalSemantics", "maximumSpan"],
    inputPredicates: [
      "node/1", "group/2", "node_type/2", "node_attribute/3", "edge_source/2", "edge_target/2",
      "edge_type/2", "edge_attribute/3", "edge_valid_from/2", "edge_valid_to/2", "asp_time_metric/3",
      "cf_candidate_edge/5", "cf_candidate_attribute/3", "cf_candidate_interval/3"
    ],
    resultKind: "counterfactual",
    parser: "parseTypedMotifCompletionCounterfactuals",
    witnessPredicates: ["cf_add_edge/1", "motif_match/2", "motif_edge_support/2", "motif_ordered_support/3", "motif_time/1"],
    resultFields: ["totalCost", "match", "addedEdges"],
    resultContextFields: ["templateId", "label"],
    supportedEnumeration: ["one-proven-minimum-cost-completion"],
    visualization: "Shows observed edges and candidate additions separately, with cost and supported patterns.",
    requiredCapabilities: ["nodeTypes", "edgeTypes"]
  },
  motifCount: {
    id: "motifCount",
    aspEncoding: "configured-motif-count",
    encodingVersion: 1,
    querySemantics: "Exactly counts the distinct role assignments in static/co-valid templates; with orderedByStart it counts distinct temporal sequences, including edge records and start instants. It does not emit an answer set per instance; it sums disjoint partitions only if all are complete.",
    parameters: ["template", "group", "temporalSemantics", "maximumSpan", "partitionSize", "maxDurationMs"],
    inputPredicates: ["node/1", "group/2", "node_type/2", "node_attribute/3", "edge_source/2", "edge_target/2", "edge_type/2", "edge_attribute/3", "edge_valid_from/2", "edge_valid_to/2", "asp_time_metric/3"],
    resultKind: "exactCount",
    parser: "parseTypedMotifCount",
    witnessPredicates: ["motif_count/1"],
    resultFields: ["count"],
    applicationDerivedFields: ["partitionCount"],
    supportedEnumeration: ["single-query-aggregate", "complete-disjoint-partition-sum"],
    visualization: "Shows the exact total and, for the partitioned plan, the number of completed partitions.",
    requiredCapabilities: ["nodeTypes", "edgeTypes"]
  },
  graphIntegrity: {
    id: "graphIntegrity",
    aspEncoding: "configured-graph-integrity-diagnosis",
    encodingVersion: 1,
    querySemantics: "Enumerates all violations of the declared constraints on the complete schema v2 graph, after the chosen provenance projection, if any; visual and temporal filters do not restrict the diagnosis.",
    parameters: ["schemaVersion", "direction", "graphIntegrity", "provenanceScenario"],
    inputPredicates: [
      "node/1", "edge_record/1", "edge_source/2", "edge_target/2", "node_type/2", "edge_type/2",
      "node_attribute/3", "edge_attribute/3", "edge_valid_from/2", "edge_valid_to/2",
      "edge_valid_from_invalid/1", "edge_valid_to_invalid/1", "edge_valid_from_raw/2", "edge_valid_to_raw/2",
      "require_node_types/0", "require_edge_types/0", "allowed_node_type/1", "allowed_edge_type/1",
      "enforce_node_type_domain/0", "enforce_edge_type_domain/0", "integrity_edge_type/1",
      "allowed_endpoint_type/3", "required_node_attribute/2", "required_edge_attribute/2",
      "node_attribute_domain/2", "allowed_node_attribute/3", "edge_attribute_domain/2",
      "allowed_edge_attribute/3", "required_edge_interval/1", "unique_node_attribute/2",
      "unique_edge_attribute/2", "min_cardinality/4", "max_cardinality/4"
    ],
    resultKind: "violationList",
    parser: "parseIntegrityViolations",
    witnessPredicates: ["violation/5"],
    resultFields: ["kind", "subjectId", "nodeIds", "edgeIds", "edgeType", "attribute", "value", "expected", "expectedDescription", "actual"],
    supportedEnumeration: ["all-violations-complete"],
    visualization: "Groups each violation by the source IDs of the nodes and edges involved, without modifying the data.",
    requiredCapabilities: []
  },
  minimumIntegrityRepair: {
    id: "minimumIntegrityRepair",
    aspEncoding: "authorized-minimum-cost-integrity-repair",
    encodingVersion: 1,
    querySemantics: "Minimizes the total cost among only the explicitly candidate repair actions and returns a proposal that eliminates all configured violations; the proposal is not applied to the data.",
    parameters: ["schemaVersion", "direction", "graphIntegrity", "repairSuggestions", "provenanceScenario"],
    inputPredicates: [
      "node/1", "edge_record/1", "edge_source/2", "edge_target/2", "node_type/2", "edge_type/2",
      "node_attribute/3", "edge_attribute/3", "edge_valid_from/2", "edge_valid_to/2",
      "edge_valid_from_invalid/1", "edge_valid_to_invalid/1", "edge_valid_from_raw/2", "edge_valid_to_raw/2",
      "edge_valid_from_raw_exact/2", "edge_valid_to_raw_exact/2",
      "require_node_types/0", "require_edge_types/0", "allowed_node_type/1", "allowed_edge_type/1",
      "enforce_node_type_domain/0", "enforce_edge_type_domain/0", "integrity_edge_type/1",
      "allowed_endpoint_type/3", "required_node_attribute/2", "required_edge_attribute/2",
      "node_attribute_domain/2", "allowed_node_attribute/3", "edge_attribute_domain/2",
      "allowed_edge_attribute/3", "required_edge_interval/1", "unique_node_attribute/2",
      "unique_edge_attribute/2", "min_cardinality/4", "max_cardinality/4",
      "repair_candidate/2", "repair_node_attribute/5", "repair_edge_attribute/5",
      "repair_node_attribute_replacement/6", "repair_edge_attribute_replacement/6",
      "repair_node_type_replacement/5", "repair_edge_type_replacement/5", "repair_edge_interval_replacement/5",
      "repair_edge_interval_expected_from_valid/2", "repair_edge_interval_expected_from_missing/1",
      "repair_edge_interval_expected_from_invalid/2", "repair_edge_interval_expected_to_valid/2",
      "repair_edge_interval_expected_to_missing/1", "repair_edge_interval_expected_to_invalid/2"
    ],
    resultKind: "integrityRepair",
    parser: "parseIntegrityRepairProposal",
    witnessPredicates: [
      "remove_edge/1", "fill_node_attribute/1", "fill_edge_attribute/1", "replace_node_attribute/1",
      "replace_edge_attribute/1", "replace_node_type/1", "replace_edge_type/1", "replace_edge_interval/1"
    ],
    resultFields: [
      "edgeIds", "edgeCosts", "nodeAttributes", "edgeAttributes", "nodeAttributeReplacements",
      "edgeAttributeReplacements", "nodeTypeReplacements", "edgeTypeReplacements", "edgeIntervalReplacements", "cost"
    ],
    supportedEnumeration: ["one-proven-minimum-cost-proposal"],
    visualization: "Shows candidate actions, expected and proposed values and cost; the original graph remains unchanged.",
    requiredCapabilities: []
  },
  signedTriads: {
    id: "signedTriads",
    aspEncoding: "structural-balance-signed-triads",
    encodingVersion: 1,
    querySemantics: "Classifies each complete triangle of the cohort as balanced if it has an even number of negative dyads; requires unambiguous polarities per dyad, a disjoint positive/negative configuration and an undirected schema v2 graph. An optional subset of edgeTypes limits the signed relation; if omitted, all edge types remain in the domain.",
    parameters: ["attribute", "positiveValues", "negativeValues", "edgeTypes", "group"],
    inputPredicates: ["signed_candidate/1", "signed_pair/4"],
    resultKind: "triadClassification",
    parser: "parseSignedTriadResults",
    witnessPredicates: ["signed_triad/7"],
    resultFields: ["nodeIds", "balanced", "negativeDyadCount", "dyads"],
    supportedEnumeration: ["all-complete-signed-triads"],
    visualization: "Highlights the three nodes and the source records that support each of the three dyads.",
    requiredCapabilities: []
  },
  dominatingSet: {
    id: "dominatingSet",
    aspEncoding: "minimum-dominating-set",
    encodingVersion: 1,
    querySemantics: "Chooses a minimum set from the candidate domain that covers every target node with itself or an adjacent edge.",
    parameters: ["candidateGroup", "targetGroup", "enumerateAllOptima"],
    inputPredicates: ["node/1", "group/2", "edge/2"],
    resultKind: "nodeSet",
    parser: "parseWitnessDominatingSetExplanations",
    witnessPredicates: ["in/1", "dominated_by/2"],
    resultFields: ["nodeIds", "coveragePairs"],
    supportedEnumeration: ["one-minimum", "all-minimum"],
    visualization: "Highlights the selected candidates, the covered nodes and their support.",
    requiredCapabilities: ["undirectedAdjacency"]
  },
  minimumNodeSeparator: {
    id: "minimumNodeSeparator",
    aspEncoding: "minimum-node-separator",
    encodingVersion: 1,
    querySemantics: "Removes the fewest allowed nodes, protecting the terminals and separating the source from the destination.",
    parameters: ["startNodeId", "goalNodeId", "removableGroup", "enumerateAllOptima"],
    inputPredicates: ["node/1", "group/2", "edge/2"],
    resultKind: "separator",
    parser: "parseWitnessRemovedNodeSetExplanations",
    witnessPredicates: ["removed/1", "reachable/1"],
    resultFields: ["removedIds", "reachableNodeIds"],
    supportedEnumeration: ["one-minimum", "all-minimum"],
    visualization: "Highlights removed nodes, the reachable side and the separation certificate.",
    requiredCapabilities: []
  },
  minimumCostNodeSeparator: {
    id: "minimumCostNodeSeparator",
    aspEncoding: "minimum-cost-node-separator",
    encodingVersion: 1,
    querySemantics: "Minimizes the configured positive integer cost of the removable nodes, protecting the terminals.",
    parameters: ["startNodeId", "goalNodeId", "removableGroup", "removalCost", "enumerateAllOptima"],
    inputPredicates: ["node/1", "group/2", "edge/2", "node_removal_cost/2"],
    resultKind: "separator",
    parser: "parseWitnessRemovedNodeSetExplanations",
    witnessPredicates: ["removed/1", "reachable/1"],
    resultFields: ["removedIds", "reachableNodeIds"],
    applicationDerivedFields: ["minimumNodeRemovalCost"],
    supportedEnumeration: ["one-minimum-cost", "all-minimum-cost"],
    visualization: "Highlights removed nodes, costs, total and the reachable side.",
    requiredCapabilities: ["nodeRemovalCosts"]
  },
  minimumEdgeSeparator: {
    id: "minimumEdgeSeparator",
    aspEncoding: "minimum-edge-separator",
    encodingVersion: 1,
    querySemantics: "Removes the fewest edge records, keeping parallel edges distinct, to separate two terminals.",
    parameters: ["startNodeId", "goalNodeId", "group", "enumerateAllOptima"],
    inputPredicates: ["cut_edge_record/1", "cut_edge_source/2", "cut_edge_target/2"],
    resultKind: "separator",
    parser: "parseWitnessRemovedEdgeSetExplanations",
    witnessPredicates: ["removed_edge/1", "reachable/1"],
    resultFields: ["removedIds", "reachableNodeIds"],
    supportedEnumeration: ["one-minimum", "all-minimum"],
    visualization: "Highlights the removed records and the source side after removal.",
    requiredCapabilities: []
  },
  minimumCostEdgeSeparator: {
    id: "minimumCostEdgeSeparator",
    aspEncoding: "minimum-cost-edge-separator",
    encodingVersion: 1,
    querySemantics: "Minimizes the configured positive integer cost of the edge records removed to separate two terminals.",
    parameters: ["startNodeId", "goalNodeId", "group", "removalCost", "enumerateAllOptima"],
    inputPredicates: ["cut_edge_record/1", "cut_edge_source/2", "cut_edge_target/2", "cut_edge_removal_cost/2"],
    resultKind: "separator",
    parser: "parseWitnessRemovedEdgeSetExplanations",
    witnessPredicates: ["removed_edge/1", "reachable/1"],
    resultFields: ["removedIds", "reachableNodeIds"],
    applicationDerivedFields: ["minimumCutCost"],
    supportedEnumeration: ["one-minimum-cost", "all-minimum-cost"],
    visualization: "Highlights the removed records, the costs, the total and the source side.",
    requiredCapabilities: ["edgeRemovalCosts"]
  },
  communities: {
    id: "communities",
    aspEncoding: "exact-modularity-partition",
    encodingVersion: 1,
    querySemantics: "Partitions the selected domain by maximizing exact modularity with the declared resolution and constraints.",
    parameters: ["group", "resolution", "communityConstraints", "useEdgeWeights", "enumerateAllOptima"],
    inputPredicates: ["modularity_candidate/1", "modularity_edge/3", "modularity_degree/2", "modularity_m/1", "modularity_resolution/2", "modularity_edge_weight/2", "must_link/2", "cannot_link/2", "minimum_community_count/1", "maximum_community_count/1", "community_attribute_min/2", "community_attribute_max/2", "community_attribute_member/2", "modularity_component/2", "modularity_pair_score/3", "modularity_pairwise_offset/1"],
    resultKind: "communityPartition",
    parser: "parseWitnessModularityPartitions",
    witnessPredicates: ["community/2", "internal_edge/2", "community_edge_count/2", "community_internal_weight/2", "community_volume/2", "community_score/2"],
    resultFields: ["communities", "scaledScore", "communityContributions"],
    applicationDerivedFields: ["attributeBoundCounts"],
    supportedEnumeration: ["one-optimum", "all-optima"],
    visualization: "Colors each community and highlights the supporting nodes and edges.",
    requiredCapabilities: ["undirectedAdjacency"],
    supportingQueries: [{
      id: "communityConstraintDiagnosis",
      aspEncoding: "minimum-community-constraint-relaxation",
      encodingVersion: 1,
      querySemantics: "Finds the minimum-cost subset of declared constraints to suspend so that a valid partition exists; graph facts and topology remain fixed.",
      parameters: ["communityConstraints", "relaxationCosts", "enumerateAllOptima"],
      inputPredicates: [
        "modularity_candidate/1", "community_constraint/1", "community_constraint_relaxation_cost/2",
        "community_constraint_min_count/2", "community_constraint_max_count/2",
        "community_constraint_must_link/3", "community_constraint_cannot_link/3",
        "community_constraint_attribute_bound/4", "community_attribute_member/2"
      ],
      resultKind: "constraintDiagnosis",
      parser: "parseCommunityConstraintDiagnosisResult",
      witnessPredicates: ["community/2", "relax_constraint/1", "relaxation_cost/1", "partition_score/1"],
      resultFields: ["relaxationCost", "relaxedConstraintCount", "relaxedConstraints", "partition"],
      supportedEnumeration: ["one-optimum", "all-optima"],
      visualization: "Shows the suspended constraints, their costs and a partition that satisfies the remaining constraints.",
      requiredCapabilities: ["undirectedAdjacency"]
    }, {
      id: "communityPairOptimalMembership",
      aspEncoding: "pairwise-constrained-modularity-optima",
      encodingVersion: 1,
      querySemantics: "Compares two ASP optima: one constrained to keep the pair together and one to separate it. The integer scores are compared with the already proven global optimum to classify the relation as always, sometimes or never without enumerating all ties.",
      parameters: ["nodePair", "globalOptimum", "resolution", "communityConstraints", "useEdgeWeights"],
      inputPredicates: [
        "modularity_candidate/1", "modularity_edge/3", "modularity_degree/2", "modularity_m/1",
        "modularity_resolution/2", "modularity_edge_weight/2", "must_link/2", "cannot_link/2",
        "minimum_community_count/1", "maximum_community_count/1", "community_attribute_min/2",
        "community_attribute_max/2", "community_attribute_member/2",
        "modularity_pair_score/3", "modularity_pairwise_offset/1"
      ],
      resultKind: "optimumMembership",
      parser: "parseWitnessModularityPartitions / classifyCommunityPairOptimumMembership",
      witnessPredicates: ["community/2"],
      resultFields: ["nodeIds", "relation", "globalScaledScore", "togetherScaledScore", "separateScaledScore"],
      supportedEnumeration: ["one-optimum"],
      visualization: "Classifies the optimal co-membership of the pair and allows both nodes to be highlighted in the current partition.",
      requiredCapabilities: ["undirectedAdjacency"]
    }, {
      id: "communityTopologyEditSelection",
      aspEncoding: "minimum-cost-community-topology-edit-selector",
      encodingVersion: 1,
      querySemantics: "Selects, in order of non-decreasing cost, a subset of only the declared topological edits, excluding those already verified. Each modified graph must then pass the separate ASP queries for the co-membership scores; the selector alone proves neither the community relation nor the causality of the edit.",
      parameters: ["edgeEdits", "excludedEditSets"],
      inputPredicates: ["community_edit_candidate/1", "community_edit_cost/2"],
      resultKind: "counterfactual",
      parser: "parseCommunityEditSelectionWitnesses",
      witnessPredicates: ["community_selected_edit/1"],
      resultFields: ["indexes", "totalCost"],
      supportedEnumeration: ["one-minimum-cost"],
      visualization: "The selected indices are mapped to the candidate edits; the overall result is accepted only after the modularity optima of the modified graph have been proven.",
      requiredCapabilities: ["undirectedAdjacency"]
    }]
  }
});

export interface GraphTaskContractRequestContext extends GraphTaskContractContext {
  direction?: "directed" | "undirected";
}

export function getGraphTaskContract(
  task: string,
  context: GraphTaskContractRequestContext = {}
): GraphTaskContract | null {
  if (!Object.prototype.hasOwnProperty.call(GRAPH_TASK_CONTRACTS, task)) return null;
  const definition = GRAPH_TASK_CONTRACTS[task as GraphTaskContractId];
  const requiredCapabilities = [...definition.requiredCapabilities];

  if (task === "kCore" && context.direction) {
    requiredCapabilities.push(context.direction === "directed" ? "directedEdges" : "undirectedAdjacency");
  }
  if ((task === "path" || task === "boundedPath" || task === "typedPath" ||
    task === "minimumNodeSeparator" || task === "minimumCostNodeSeparator" ||
    task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator" ||
    task === "typedMotif" || task === "temporalMotif" || task === "typedMotifNearMatch" ||
    task === "motifCompletionCounterfactual" || task === "motifCount") && context.direction === "directed") {
    requiredCapabilities.push("directedEdges");
  }
  if (task === "typedPath" && context.temporalSemantics && context.temporalSemantics !== "static") {
    requiredCapabilities.push("edgeIntervals");
  }
  if ((task === "motifCount" || task === "motifCompletionCounterfactual") &&
    context.temporalSemantics && context.temporalSemantics !== "static") {
    requiredCapabilities.push("edgeIntervals");
  }
  if (task === "communities" && context.useEdgeWeights) {
    requiredCapabilities.push("modularityWeights");
  }

  return {
    ...definition,
    requiredCapabilities: [...new Set(requiredCapabilities)]
  };
}

export function getGraphTaskRequirements(
  task: string,
  context: GraphTaskContractRequestContext = {}
): GraphCapabilityId[] | null {
  return getGraphTaskContract(task, context)?.requiredCapabilities.slice() ?? null;
}

const ENUMERATES_ALL_OPTIMA_TASKS: ReadonlySet<string> = new Set([
  "dominatingSet",
  "minimumNodeSeparator",
  "minimumCostNodeSeparator",
  "minimumEdgeSeparator",
  "minimumCostEdgeSeparator",
  "communities"
]);

/** Resolves the selected solver enumeration protocol and validates it against the task contract. */
export function resolveTaskEnumeration(
  task: string,
  context: GraphTaskEnumerationContext = {}
): GraphTaskEnumerationId | null {
  const contract = getGraphTaskContract(task);
  if (!contract) return null;

  let enumeration: GraphTaskEnumerationId | undefined;
  if (task === "clique") {
    enumeration = resolveCliqueMode(context.cliqueMode);
  } else if (task === "kPlex" || task === "contextualClique") {
    enumeration = context.enumerateAllOptima ? "all-maximum" : "one-maximum";
  } else if (task === "maximalKPlex") {
    enumeration = context.enumerateAllMaximalKPlex ? "all-maximal" : "certified-one-maximal";
  } else if (task === "kCore") {
    enumeration = "unique-core";
  } else if (task === "motifCount") {
    enumeration = context.partitionedCount ? "complete-disjoint-partition-sum" : "single-query-aggregate";
  } else if (ENUMERATES_ALL_OPTIMA_TASKS.has(task)) {
    enumeration = context.enumerateAllOptima
      ? task === "communities" ? "all-optima"
        : task === "minimumCostNodeSeparator" || task === "minimumCostEdgeSeparator" ? "all-minimum-cost"
          : "all-minimum"
      : task === "communities" ? "one-optimum"
        : task === "minimumCostNodeSeparator" || task === "minimumCostEdgeSeparator" ? "one-minimum-cost"
          : "one-minimum";
  } else if (contract.supportedEnumeration.length === 1) {
    enumeration = contract.supportedEnumeration[0];
  }

  return enumeration && contract.supportedEnumeration.includes(enumeration)
    ? enumeration
    : null;
}

export function getTaskEnumerationDescription(
  task: string,
  context: GraphTaskEnumerationContext = {}
): string {
  const enumeration = resolveTaskEnumeration(task, context);
  if (!enumeration) return "Calculation mode not declared for this analysis.";

  if (enumeration === "maximal") {
    const minimumSize = Number.isSafeInteger(context.minimumCliqueSize) && context.minimumCliqueSize! >= 0
      ? `of cardinality at least ${context.minimumCliqueSize}`
      : "respecting the selected minimum threshold";
    return `all inclusion-maximal cliques ${minimumSize}`;
  }
  if (enumeration === "all") {
    const minimumSize = Number.isSafeInteger(context.minimumCliqueSize) && context.minimumCliqueSize! >= 0
      ? `of cardinality at least ${context.minimumCliqueSize}`
      : "respecting the selected minimum threshold";
    return `all cliques ${minimumSize}, including sub-cliques`;
  }
  if (enumeration === "maximum") {
    const minimumSize = Number.isSafeInteger(context.minimumCliqueSize) && context.minimumCliqueSize! >= 0
      ? `of cardinality at least ${context.minimumCliqueSize}`
      : "respecting the selected minimum threshold";
    return `all maximum-cardinality cliques ${minimumSize}`;
  }

  const descriptions: Readonly<Record<Exclude<GraphTaskEnumerationId, GraphCliqueMode>, string>> = {
    "one-maximum": "a single optimum",
    "all-maximum": "enumeration of all optima",
    "certified-one-maximal": "a certified maximal k-plex",
    "all-maximal": "enumeration of all maximal k-plexes",
    "unique-core": "unique k-core at the chosen threshold",
    "complete-deterministic-partition": "complete deterministic partition",
    "one-shortest-path": "a simple path of minimum length within the configured limit",
    "one-complete-no-route-certificate": "a complete certificate of non-reachability within the limit",
    "one-complete-blocker-certificate": "a complete certificate with non-completable pairs and blocking nodes",
    "one-complete-peeling-certificate": "a complete certificate, or one limited to the peeling prefix up to the target node",
    "one-proven-temporal-prefix-optimum": "an optimal temporal prefix with a proven objective",
    "one-route-witness": "a witness path for the requested typed sequence",
    "all-distinct-role-assignments": "complete enumeration of the distinct template assignments",
    "one-proven-lexicographic-optimum": "an optimal partial result according to the declared priority order",
    "one-proven-minimum-cost-completion": "a minimum-cost proposal proven over the configured candidates",
    "single-query-aggregate": "exact aggregate count with complete computation",
    "complete-disjoint-partition-sum": "exact sum only after all disjoint partitions have completed",
    "all-violations-complete": "complete enumeration of all declared violations",
    "one-proven-minimum-cost-proposal": "a minimum proposal with proven optimality",
    "all-complete-signed-triads": "complete enumeration of the triangles with three consistent signed dyads",
    "one-minimum": "a single optimum",
    "all-minimum": "enumeration of all optima",
    "one-minimum-cost": "a single optimum",
    "all-minimum-cost": "enumeration of all optima",
    "one-optimum": "a single optimum",
    "all-optima": "enumeration of all optima"
  };
  return descriptions[enumeration];
}

/** Resolves the configured clique mode against the modes declared by its ASP contract. */
export function resolveCliqueMode(configuredMode: unknown): GraphCliqueMode {
  const supportedModes = GRAPH_TASK_CONTRACTS.clique.supportedEnumeration;
  const fallback: GraphCliqueMode = "maximal";
  if (!supportedModes.includes(fallback)) {
    throw new Error("The clique ASP contract must declare the maximal mode.");
  }
  return typeof configuredMode === "string" && (supportedModes as readonly string[]).includes(configuredMode)
    ? configuredMode as GraphCliqueMode
    : fallback;
}
