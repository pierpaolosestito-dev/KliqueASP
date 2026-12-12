<script lang="ts">
  import type { GraphViewFilterSnapshot } from "../graph/graphViewFilters.ts";
  import { createEventDispatcher } from "svelte";
  import { downloadCsvText } from "../csvExport";
  import AnalysisErrorMessage from "./AnalysisErrorMessage.svelte";
  import AnalysisCompletionStatus from "./AnalysisCompletionStatus.svelte";
  import StructuralCompletionCounterfactualPanel from "./StructuralCompletionCounterfactualPanel.svelte";
  import TypedPathCounterfactualPanel from "./TypedPathCounterfactualPanel.svelte";
  import { buildKCoreWitnessCsv } from "../graph/structuralCsvExport.ts";
  import {
    buildCommunitiesCsv,
    buildStructuralResultSetsCsv,
    buildTypedPathCsv
  } from "../graph/structuralResultCsv.ts";
  import { createStructuralEdgeEvidence } from "../graph/structuralEdgeEvidence.ts";
  import { STRUCTURAL_TASK_CATALOG, getStructuralTaskEntry, getStructuralTaskFamily } from "../graph/structuralTaskCatalog.ts";
  import {
    describeCommunityCountBlocker,
    describeDirectedKCoreModeBlocker,
    describeStructuralEndpointBlocker,
    describeStructuralParameterBlocker,
    describeTypedPathStepAdditionBlocker
  } from "../graph/analysisReadiness.ts";
  import type { CommunityConstraintDiagnosis } from "../graph/communityConstraintDiagnosis.ts";
  import type { CommunityPairOptimumMembership } from "../graph/communityOptimumStability.ts";
  import type { CommunityTopologyCounterfactualResult, CommunityTopologyEdgeEdit } from "../graph/communityTopologyCounterfactual.ts";
  import type { KPlexMaximumMembershipDiagnosis } from "../graph/kplexMembershipDiagnosis.ts";
  import { describeKPlexMissingTieAllowance } from "../graph/kplexMissingTieSummary.ts";
  import { describeNonAdjacencyScope } from "../graph/nonAdjacencyScope.ts";
  import type { KPlexMaximumMembershipCounterfactualSearchOutcome } from "../graph/kplexMembershipCounterfactual.ts";
  import SolverDiagnosticsDetails from "./SolverDiagnosticsDetails.svelte";
  import ProgressiveList from "./ProgressiveList.svelte";
  import SearchableNodeSelect from "./SearchableNodeSelect.svelte";
  import AnalysisProjectionScopeSummary from "./AnalysisProjectionScopeSummary.svelte";
  import PanelHeaderActions from "./analysis/PanelHeaderActions.svelte";
  import ResultStatus from "./analysis/ResultStatus.svelte";
  import MethodDetails from "./analysis/MethodDetails.svelte";
  import KPlexResult from "./structural/KPlexResult.svelte";
  import KPlexMembershipAnalysis from "./structural/KPlexMembershipAnalysis.svelte";
  import KCoreResult from "./structural/KCoreResult.svelte";
  import ComponentResult from "./structural/ComponentResult.svelte";
  import PathResult from "./structural/PathResult.svelte";
  import SeparatorResult from "./structural/SeparatorResult.svelte";
  import DominatingResult from "./structural/DominatingResult.svelte";
  import CommunityResult from "./structural/CommunityResult.svelte";
  import CommunityGoFurther from "./structural/CommunityGoFurther.svelte";
  import ScenarioComparisonResult from "./structural/ScenarioComparisonResult.svelte";
  import { DEFAULT_ANALYSIS_PROJECTION_SCOPE, type AnalysisProjectionScope } from "../graph/analysisProjectionScope.ts";
  import { getGraphTaskContract, getTaskEnumerationDescription } from "../graph/graphTaskContracts";
  import { getStructuralTaskQuestion } from "../graph/structuralTaskQuestion.ts";
  import type {
    ProvenanceScenarioComponentComparison,
    ProvenanceScenarioDominatingSetComparison,
    ProvenanceScenarioKCoreComparison,
    ProvenanceScenarioKPlexComparison
  } from "../graph/provenanceScenarioAnalysis";
  import type { ClingoInvocationStats, ClingoInvocationTiming, WorkerWasmMemoryStats } from "../workerDiagnostics";
  import type { BoundedPathNoRouteCertificate, DirectedKCoreMode, DominatingSetCoverageWitness, KPlexCompletionProposal, KPlexCompletionWhyNot, KCoreCompletionWhyNot, KCoreMembershipCompletionWhyNot, KCoreMembershipCompletionProposal, KCorePeelingCertificate, KCoreSupportingPair, MinimumHopPathMinimalityCertificate, ModularityPartition, StructuralTask, TypedPathNoRouteCertificate, TypedPathTemporalNoRouteCertificate, TypedPathCounterfactualProposal, TypedPathCounterfactualWhyNot, TypedPathTemporalSemantics } from "../graph/structuralTasks";
  import type { MaximalKPlexWitnessExplanation } from "../graph/structuralTasks";

  export let open = false;
  export let compactModal = false;
  export let running = false;
  export let analysisScope: AnalysisProjectionScope = DEFAULT_ANALYSIS_PROJECTION_SCOPE;
  export let error = "";
  export let outcomeMessage = "";
  export let completionLabel = "";
  export let task: StructuralTask = "kPlex";
  export let directedGraph = false;
  export let kCoreMode: DirectedKCoreMode | "" = "";
  export let weakComponentsAvailable = false;
  export let strongComponentsAvailable = false;
  export let weakComponentsRequirementReasons: string[] = [];
  export let strongComponentsRequirementReasons: string[] = [];
  export let taskRequirementsAvailable = true;
  export let taskRequirementReasons: string[] = [];
  export let parameter = 2;
  export let enumerateAllOptima = false;
  export let enumerateAllMaximalKPlex = false;
  export let includeKCoreNumbers = false;
  export let explainKCoreExclusions = false;
  export let kCoreNumbers: Record<string, number> | null = null;
  export let kCoreProfileTimeMs: number | undefined;
  export let explainCommunityContributions = false;
  export let explainCommunityInfeasibility = false;
  export let explainPathMinimality = false;
  export let explainTypedPathNoRoute = false;
  export let minimumCommunityCount = 0;
  export let maximumCommunityCount = 0;
  export let communityPartitions: ModularityPartition[] = [];
  export let communityPairMembershipEnabled = false;
  export let communityPairMembershipResult: CommunityPairOptimumMembership | null = null;
  export let communityPairMembershipError = "";
  export let communityPairMembershipRunning = false;
  export let communityPairMembershipTimeMs: number | undefined;
  export let communityTopologyCounterfactualEnabled = false;
  export let communityTopologyEdgeEdits: CommunityTopologyEdgeEdit[] = [];
  export let communityTopologyCounterfactualResult: CommunityTopologyCounterfactualResult | null = null;
  export let communityTopologyCounterfactualError = "";
  export let communityTopologyCounterfactualRunning = false;
  export let communityTopologyCounterfactualTimeMs: number | undefined;
  export let communityConstraintDiagnoses: CommunityConstraintDiagnosis[] = [];
  export let communityConstraintDiagnosisError = "";
  export let communityConstraintDiagnosesAllEnumerated = false;
  export let modularity: number | undefined;
  export let communityScaledTotalWeight: number | undefined;
  export let communityDisplayTotalWeight: string | undefined;
  export let communityWeightScaleFactor = 1;
  export let communityUsesEdgeWeights = false;
  export let communityResolution: number | string = 1;
  export let communityResolutionNumerator = 1;
  export let communityResolutionDenominator = 1;
  export let configuredCommunityPairCount = 0;
  export let configuredCommunityAttributeBoundCount = 0;
  export let communityConfigurationError = "";
  export let pathEdgeTypeSequence: string[] = [];
  export let pathTemporalSemantics: "static" | TypedPathTemporalSemantics = "static";
  export let pathStrictTemporalOrder = false;
  export let availableEdgeTypes: string[] = [];
  export let typedPathRequirementsAvailable = false;
  export let typedPathTemporalRequirementsAvailable = false;
  export let typedPathTemporalRequirementReasons: string[] = [];
  export let costEdgeSeparatorRequirementsAvailable = false;
  export let costNodeSeparatorRequirementsAvailable = false;
  export let pathEdgeIdsByStep: string[][] = [];
  export let pathCommonTimeValue: number | undefined;
  export let pathStartTimeValuesByStep: number[] = [];
  export let pathMinimality: MinimumHopPathMinimalityCertificate | undefined;
  export let pathNoRouteCertificate: BoundedPathNoRouteCertificate | undefined;
  export let typedPathNoRouteCertificate: TypedPathNoRouteCertificate | TypedPathTemporalNoRouteCertificate | undefined;
  export let typedPathCounterfactualEnabled = false;
  export let typedPathCounterfactualRequirementReasons: string[] = [];
  export let typedPathCounterfactualCandidateCount = 0;
  export let typedPathCounterfactualExcludedCandidateCount = 0;
  export let typedPathCounterfactualProposals: TypedPathCounterfactualProposal[] = [];
  export let typedPathCounterfactualHasRun = false;
  export let typedPathCounterfactualError = "";
  export let typedPathCounterfactualTimeMs: number | undefined;
  export let typedPathCounterfactualWhyNot: TypedPathCounterfactualWhyNot | undefined;
  export let typedPathCounterfactualWhyNotError = "";
  export let selectedGroup = "";
  export let selectedTargetGroup = "";
  export let availableGroups: string[] = [];
  export let availableNodes: Array<{ id: string; label: string }> = [];
  export let nodeLabelById: Record<string, string> = {};
  export let sourceIdByNodeId: Record<string, string> = {};
  export let sourceIdByEdgeId: Record<string, string> = {};
  export let edgeSourceIdentityById: Record<string, { sourceId?: string; generatedRecordKey?: string; legacyEndpointPair?: [string, string] }> = {};
  export let edgeProvenanceById: Record<string, string> = {};
  export let edgeProvenanceReferencesBySourceId: Record<string, string[]> = {};
  export let startNodeId = "";
  export let goalNodeId = "";
  export let resultSets: string[][] = [];
  export let highlightedNodeIds: string[] = [];
  export let kPlexMembershipNodes: Array<{ id: string; label: string }> = [];
  export let kPlexMembershipTargetNodeId = "";
  export let kPlexMembershipDiagnosis: KPlexMaximumMembershipDiagnosis | null = null;
  export let kPlexMembershipDiagnosisRunning = false;
  export let kPlexMembershipDiagnosisError = "";
  export let kPlexMembershipDiagnosisTimeMs: number | undefined;
  export let kPlexMembershipCounterfactualEnabled = false;
  export let kPlexMembershipCounterfactualConfiguredCount = 0;
  export let kPlexMembershipCounterfactualCandidateCount = 0;
  export let kPlexMembershipCounterfactual: KPlexMaximumMembershipCounterfactualSearchOutcome | null = null;
  export let kPlexMembershipCounterfactualRunning = false;
  export let kPlexMembershipCounterfactualError = "";
  export let kPlexMembershipCounterfactualTimeMs: number | undefined;
  export let kPlexMissingPairsBySet: Record<string, Array<[string, string]>> = {};
  export let kPlexMaximalityBySet: Record<string, MaximalKPlexWitnessExplanation> = {};
  export let kPlexCounterfactualEnabled = false;
  export let kPlexCounterfactualCandidateCount = 0;
  export let kPlexCounterfactualProposals: KPlexCompletionProposal[] = [];
  export let kPlexCounterfactualWhyNot: KPlexCompletionWhyNot | null = null;
  export let kPlexCounterfactualWhyNotMessage = "";
  export let kPlexCounterfactualHasRun = false;
  export let kPlexCounterfactualError = "";
  export let kPlexCounterfactualTimeMs: number | undefined;
  export let kPlexCounterfactualExcludedCandidateCount = 0;
  export let kCoreCounterfactualEnabled = false;
  export let kCoreCounterfactualUnavailableReason = "";
  export let kCoreCounterfactualCandidateCount = 0;
  export let kCoreCounterfactualProposals: KPlexCompletionProposal[] = [];
  export let kCoreCounterfactualWhyNot: KCoreCompletionWhyNot | null = null;
  export let kCoreCounterfactualWhyNotMessage = "";
  export let kCoreCounterfactualHasRun = false;
  export let kCoreCounterfactualError = "";
  export let kCoreCounterfactualTimeMs: number | undefined;
  export let kCoreCounterfactualExcludedCandidateCount = 0;
  export let kCoreMembershipCandidateNodeIds: string[] = [];
  export let kCoreMembershipCounterfactualProposals: KCoreMembershipCompletionProposal[] = [];
  export let kCoreMembershipCounterfactualWhyNot: KCoreMembershipCompletionWhyNot | null = null;
  export let kCoreMembershipCounterfactualWhyNotMessage = "";
  export let kCoreMembershipCounterfactualHasRun = false;
  export let kCoreMembershipCounterfactualError = "";
  export let kCoreMembershipCounterfactualTimeMs: number | undefined;
  export let kCoreMembershipCounterfactualExcludedCandidateCount = 0;
  export let kCoreSupportBySet: Record<string, KCoreSupportingPair[]> = {};
  export let kCorePeelingBySet: Record<string, KCorePeelingCertificate[]> = {};
  export let dominatingSetSupportBySet: Record<string, DominatingSetCoverageWitness[]> = {};
  export let dominatingSetUncoverableTargetNodeIds: string[] = [];
  export let separatorReachableBySet: Record<string, string[]> = {};
  /** Optional removal cost of each node or edge record (cost separators); enables the cost chart. */
  export let separatorRemovalCostById: Record<string, number> = {};
  export let timeMs: number | undefined;
  export let graphNodesCount: number | undefined;
  export let graphLinksCount: number | undefined;
  export let selectedGroupNodeCount: number | undefined;
  export let coverageTargetCount: number | undefined;
  export let minimumCutCost: number | undefined;
  export let minimumNodeRemovalCost: number | undefined;
  export let workerWasmMemoryStats: WorkerWasmMemoryStats | null = null;
  export let clingoTiming: ClingoInvocationTiming | null = null;
  export let showClingoTiming: boolean = false;
  export let clingoStats: ClingoInvocationStats | null = null;
  export let showClingoStats: boolean = false;
  export let provenanceScenarioCount = 0;
  export let provenanceKCoreComparison: ProvenanceScenarioKCoreComparison | null = null;
  export let provenanceKCoreComparisonRunning = false;
  export let provenanceKCoreComparisonProgress = "";
  export let provenanceKCoreComparisonError = "";
  export let provenanceKCoreSelectedGroup = "";
  export let provenanceKCoreConfidenceThreshold: number | null = null;
  export let provenanceKCoreTimelineWindow = "";
  export let provenanceKCoreViewFilters: GraphViewFilterSnapshot = { types: [], groups: [] };
  export let provenanceKPlexComparison: ProvenanceScenarioKPlexComparison | null = null;
  export let provenanceKPlexComparisonRunning = false;
  export let provenanceKPlexComparisonProgress = "";
  export let provenanceKPlexComparisonError = "";
  export let provenanceKPlexSelectedGroup = "";
  export let provenanceKPlexConfidenceThreshold: number | null = null;
  export let provenanceKPlexTimelineWindow = "";
  export let provenanceKPlexViewFilters: GraphViewFilterSnapshot = { types: [], groups: [] };
  export let componentScenarioNodes: Array<{ id: string; label: string }> = [];
  export let componentScenarioTargetNodeId = "";
  export let connectedComponentsAvailable = false;
  export let provenanceComponentComparison: ProvenanceScenarioComponentComparison | null = null;
  export let provenanceComponentComparisonRunning = false;
  export let provenanceComponentComparisonProgress = "";
  export let provenanceComponentComparisonError = "";
  export let provenanceComponentSelectedGroup = "";
  export let provenanceComponentConfidenceThreshold: number | null = null;
  export let provenanceComponentTimelineWindow = "";
  export let provenanceComponentViewFilters: GraphViewFilterSnapshot = { types: [], groups: [] };
  export let provenanceDominatingSetComparison: ProvenanceScenarioDominatingSetComparison | null = null;
  export let provenanceDominatingSetComparisonRunning = false;
  export let provenanceDominatingSetComparisonProgress = "";
  export let provenanceDominatingSetComparisonError = "";
  export let provenanceDominatingSetCandidateGroup = "";
  export let provenanceDominatingSetTargetGroup = "";
  export let provenanceDominatingSetConfidenceThreshold: number | null = null;
  export let provenanceDominatingSetTimelineWindow = "";
  export let provenanceDominatingSetViewFilters: GraphViewFilterSnapshot = { types: [], groups: [] };
  export let provenanceDominatingSetScenarioWhyNot: {
    scenarioId: string;
    scenarioLabel: string;
    scenarioSources: string[];
    uncoverableTargetNodeIds: string[];
    candidateGroup: string;
    targetGroup: string;
    confidenceThreshold: number | null;
    timelineWindow: string;
    viewFilters: GraphViewFilterSnapshot;
  } | null = null;

  const dispatch = createEventDispatcher();
  /** Widens the panel to 720px (GraphApp styles `.analysis-panel-expanded`). */
  let expanded = false;
  /** True from a Run click until the run ends: other analyses share `running`. */
  let mainRunPending = false;
  /** Selected k-core result, bound from KCoreResult for the legacy certificate export. */
  let selectedKcoreSignature = "";
  let kCoreMembershipCompletionTarget = Number(parameter);
  let kCoreMembershipTargetNodeId = "";
  let previousKCoreMembershipSourceParameter = Number(parameter);
  let previousKCoreMembershipCandidateDomain = "";

  $: if (!running && mainRunPending) mainRunPending = false;
  $: mainRunning = running && mainRunPending;
  $: kCoreMembershipNodeOptions = availableNodes.filter((node) =>
    kCoreMembershipCandidateNodeIds.includes(String(node.id))
  );
  $: if (task === "kCore" && kCoreMembershipNodeOptions.length > 0 &&
    !kCoreMembershipNodeOptions.some((node) => node.id === kCoreMembershipTargetNodeId)) {
    kCoreMembershipTargetNodeId = kCoreMembershipNodeOptions[0].id;
    dispatch("kCoreMembershipCriteriaChange");
  }
  $: kCoreMembershipCandidateDomain = kCoreMembershipCandidateNodeIds.map(String).sort().join("\u0000");
  $: if (task === "kCore" && kCoreMembershipCandidateDomain !== previousKCoreMembershipCandidateDomain) {
    previousKCoreMembershipCandidateDomain = kCoreMembershipCandidateDomain;
    dispatch("kCoreMembershipCriteriaChange");
  }
  $: if (task === "kCore" && Number.isSafeInteger(Number(parameter)) &&
    Number(parameter) !== previousKCoreMembershipSourceParameter) {
    previousKCoreMembershipSourceParameter = Number(parameter);
    kCoreMembershipCompletionTarget = Number(parameter);
    dispatch("kCoreMembershipCriteriaChange");
  }

  $: selectedGroupAppliesToTask = task !== "minimumEdgeSeparator" && task !== "minimumCostEdgeSeparator";
  $: effectiveGroup = selectedGroupAppliesToTask ? selectedGroup : "";
  $: evidence = createStructuralEdgeEvidence({
    sourceIdByNodeId,
    sourceIdByEdgeId,
    edgeSourceIdentityById,
    edgeProvenanceById,
    edgeProvenanceReferencesBySourceId
  });

  let previousQuerySignature = "";
  $: {
    const querySignature = JSON.stringify([
      task,
      parameter,
      kCoreMode,
      includeKCoreNumbers,
      enumerateAllOptima,
      enumerateAllMaximalKPlex,
      explainKCoreExclusions,
      explainCommunityContributions,
      explainCommunityInfeasibility,
      explainPathMinimality,
      explainTypedPathNoRoute,
      pathTemporalSemantics,
      pathStrictTemporalOrder,
      selectedGroup,
      selectedTargetGroup,
      startNodeId,
      goalNodeId,
      pathEdgeTypeSequence,
      minimumCommunityCount,
      maximumCommunityCount,
      communityUsesEdgeWeights,
      communityResolution,
      componentScenarioTargetNodeId
    ]);
    if (previousQuerySignature && querySignature !== previousQuerySignature) {
      dispatch("criteriaChange");
    }
    previousQuerySignature = querySignature;
  }

  $: taskEntry = getStructuralTaskEntry(task);
  $: taskFamily = getStructuralTaskFamily(task);
  $: taskLabel = task === "kPlex"
    ? "maximum-cardinality s-plex"
    : task === "maximalKPlex"
      ? "inclusion-maximal s-plexes"
      : task === "kCore"
        ? "k-core"
        : task === "components"
          ? "connected components"
          : task === "weakComponents"
            ? "weakly connected components"
            : task === "strongComponents"
              ? "strongly connected components"
              : task === "dominatingSet"
                ? "minimum dominating set"
                : task === "minimumNodeSeparator"
                  ? "minimum node separator"
                  : task === "minimumCostNodeSeparator"
                    ? "minimum-cost node separator"
                    : task === "minimumEdgeSeparator"
                      ? "minimum edge cut"
                      : task === "minimumCostEdgeSeparator"
                        ? "minimum-cost edge cut"
                        : task === "communities"
                          ? "communities by modularity"
                          : task === "typedPath"
                            ? "path with an edge-type sequence"
                            : "constrained shortest path";
  $: taskQuestion = getStructuralTaskQuestion({
    task,
    parameter,
    directedGraph,
    kCoreMode,
    pathTemporalSemantics,
    strictTemporalOrder: pathStrictTemporalOrder
  });
  $: taskContract = getGraphTaskContract(task, {
    direction: directedGraph ? "directed" : "undirected",
    temporalSemantics: pathTemporalSemantics,
    useEdgeWeights: task === "communities" && communityUsesEdgeWeights
  });
  $: taskEnumerationDescription = getTaskEnumerationDescription(task, {
    enumerateAllOptima,
    enumerateAllMaximalKPlex
  });
  $: parameterLabel = task === "kPlex" || task === "maximalKPlex" ? "s" : task === "kCore" ? "k" : "max edges";
  $: kCoreNeighborLabel = !directedGraph
    ? "neighbors"
    : kCoreMode === "in" ? "predecessors" : kCoreMode === "out" ? "successors" : kCoreMode === "mutual" ? "mutual neighbors" : "neighbors";
  $: parameterizedTask = task === "kPlex" || task === "maximalKPlex" || task === "kCore" || task === "path";
  $: endpointTask = task === "path" || task === "typedPath" || task === "minimumNodeSeparator" ||
    task === "minimumCostNodeSeparator" || task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator";
  $: distinctEndpointTask = endpointTask && task !== "path";
  $: parameterBlocker = describeStructuralParameterBlocker({ task, parameter });
  $: invalidParameter = Boolean(parameterBlocker);
  $: kCoreModeBlocker = task === "kCore"
    ? describeDirectedKCoreModeBlocker({ directed: directedGraph, mode: kCoreMode })
    : "";
  $: invalidKCoreMode = Boolean(kCoreModeBlocker);
  $: communityCountBlocker = task === "communities"
    ? describeCommunityCountBlocker({ minimum: minimumCommunityCount, maximum: maximumCommunityCount })
    : "";
  $: invalidCommunityCounts = Boolean(communityCountBlocker);
  $: invalidTypedPath = task === "typedPath" && (
    !typedPathRequirementsAvailable ||
    (pathTemporalSemantics !== "static" && !typedPathTemporalRequirementsAvailable) ||
    pathEdgeTypeSequence.length === 0 ||
    pathEdgeTypeSequence.some((edgeType) => !availableEdgeTypes.includes(edgeType))
  );
  $: structuralEndpointBlocker = describeStructuralEndpointBlocker({ task, startNodeId, goalNodeId });
  $: typedPathStepAdditionBlocker = describeTypedPathStepAdditionBlocker({
    availableTypeCount: availableEdgeTypes.length,
    stepCount: pathEdgeTypeSequence.length
  });
  $: runBlocked = isRunBlocked(
    task, running, taskRequirementsAvailable, invalidParameter, invalidKCoreMode, invalidCommunityCounts, invalidTypedPath,
    costNodeSeparatorRequirementsAvailable, costEdgeSeparatorRequirementsAvailable, communityConfigurationError,
    startNodeId, goalNodeId
  );
  $: structuralTaskSelectionDescriptionIds = [
    "structural-task-description",
    directedGraph && !weakComponentsAvailable ? "weak-component-scenario-readiness" : "",
    directedGraph && !strongComponentsAvailable ? "strong-component-scenario-readiness" : ""
  ].filter(Boolean).join(" ") || undefined;
  $: structuralRunDescriptionIds = [
    running ? "analysis-in-progress-status" : "",
    !taskRequirementsAvailable ? "structural-task-readiness" : "",
    structuralEndpointBlocker && !running && taskRequirementsAvailable ? "structural-endpoint-blocker" : "",
    parameterBlocker && !running ? "structural-parameter-blocker" : "",
    kCoreModeBlocker && !running ? "k-core-mode-blocker" : "",
    communityCountBlocker && !running ? "community-count-blocker" : ""
  ].filter(Boolean).join(" ") || undefined;
  $: structuralScenarioComparisonDescriptionIds = [
    running ? "analysis-in-progress-status" : "",
    !taskRequirementsAvailable ? "structural-task-readiness" : "",
    parameterBlocker && !running ? "structural-parameter-blocker" : "",
    kCoreModeBlocker && !running ? "k-core-mode-blocker" : "",
    task === "kPlex" && !enumerateAllOptima ? "kplex-scenario-optima-readiness" : "",
    task === "dominatingSet" && !enumerateAllOptima ? "dominating-set-scenario-optima-readiness" : "",
    (task === "components" || task === "weakComponents" || task === "strongComponents") && !componentScenarioTargetNodeId
      ? "component-scenario-reference-readiness"
      : "",
    task === "weakComponents" && !weakComponentsAvailable ? "weak-component-scenario-readiness" : "",
    task === "strongComponents" && !strongComponentsAvailable ? "strong-component-scenario-readiness" : ""
  ].filter(Boolean).join(" ") || undefined;
  $: if (task === "typedPath" && pathEdgeTypeSequence.length === 0) {
    pathEdgeTypeSequence = [""];
  }
  $: hasResults = resultSets.length > 0 || (task === "communities" && communityPartitions.length > 0);
  $: scenarioComparisonTask = ["kCore", "kPlex", "components", "weakComponents", "strongComponents", "dominatingSet"].includes(task);
  $: hasGoFurther = scenarioComparisonTask || task === "kCore" || task === "typedPath" ||
    (task === "kPlex" && resultSets.length > 0) || (task === "communities" && communityPartitions.length > 0);
  $: enumerationOptionAvailable = task === "kPlex" || task === "dominatingSet" || task === "minimumNodeSeparator" ||
    task === "minimumCostNodeSeparator" || task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator" || task === "communities";
  $: moreOptionsActiveCount = [
    enumerationOptionAvailable && enumerateAllOptima,
    task === "maximalKPlex" && enumerateAllMaximalKPlex,
    task === "path" && explainPathMinimality,
    task === "typedPath" && explainTypedPathNoRoute,
    task === "kCore" && includeKCoreNumbers,
    task === "kCore" && explainKCoreExclusions,
    task === "communities" && explainCommunityContributions,
    task === "communities" && explainCommunityInfeasibility
  ].filter(Boolean).length;
  $: hasMoreOptions = enumerationOptionAvailable || task === "maximalKPlex" || task === "path" || task === "typedPath" || task === "kCore";
  $: availableNodeSearchOptions = availableNodes.map((node) => ({ value: node.id, label: node.label }));
  $: availableGroupSearchOptions = availableGroups.map((group) => ({ value: group, label: group }));
  $: availableEdgeTypeSearchOptions = availableEdgeTypes.map((edgeType) => ({ value: edgeType, label: edgeType }));
  $: kPlexMethodNote = (task === "kPlex" || task === "maximalKPlex") && !invalidParameter
    ? safeMissingTieAllowance(Number(parameter))
    : "";
  $: communityMeasure = communityScaledTotalWeight ?? graphLinksCount;

  /** Run stays disabled until the task, its parameters and its endpoints are valid. */
  function isRunBlocked(
    currentTask: StructuralTask,
    isRunning: boolean,
    requirementsAvailable: boolean,
    parameterInvalid: boolean,
    kCoreModeInvalid: boolean,
    communityCountsInvalid: boolean,
    typedPathInvalid: boolean,
    costNodeReady: boolean,
    costEdgeReady: boolean,
    communityError: string,
    start: string,
    goal: string
  ): boolean {
    if (isRunning || !requirementsAvailable || parameterInvalid || kCoreModeInvalid || communityCountsInvalid || typedPathInvalid) return true;
    if (currentTask === "minimumCostNodeSeparator" && !costNodeReady) return true;
    if (currentTask === "minimumCostEdgeSeparator" && !costEdgeReady) return true;
    if (currentTask === "communities" && Boolean(communityError)) return true;
    const needsEndpoints = currentTask === "path" || currentTask === "typedPath" || currentTask === "minimumNodeSeparator" ||
      currentTask === "minimumCostNodeSeparator" || currentTask === "minimumEdgeSeparator" || currentTask === "minimumCostEdgeSeparator";
    if (needsEndpoints && (!start || !goal)) return true;
    if (needsEndpoints && currentTask !== "path" && start === goal) return true;
    return false;
  }

  function safeMissingTieAllowance(s: number): string {
    try {
      return describeKPlexMissingTieAllowance(s);
    } catch {
      return "";
    }
  }

  function requestRun() {
    mainRunPending = true;
    // A new run invalidates the k-core selected in the previous result (legacy CSV in Method).
    selectedKcoreSignature = "";
    dispatch("run", {
      task,
      parameter: Number(parameter),
      kCoreMode,
      includeKCoreNumbers,
      group: effectiveGroup,
      targetGroup: selectedTargetGroup,
      enumerateAllOptima,
      enumerateAllMaximalKPlex,
      explainKCoreExclusions,
      explainCommunityContributions,
      explainCommunityInfeasibility,
      explainPathMinimality,
      explainTypedPathNoRoute,
      startNodeId,
      goalNodeId,
      pathEdgeTypeSequence: [...pathEdgeTypeSequence],
      pathTemporalSemantics,
      strictTemporalOrder: pathStrictTemporalOrder,
      minimumCommunityCount: Number(minimumCommunityCount),
      maximumCommunityCount: Number(maximumCommunityCount)
    });
  }

  /** CSV of every result of the current task (one file per task family). */
  function exportResults() {
    if (task === "typedPath") {
      const file = buildTypedPathCsv({
        path: resultSets[0] ?? [],
        edgeTypeSequence: pathEdgeTypeSequence,
        edgeIdsByStep: pathEdgeIdsByStep,
        temporalSemantics: pathTemporalSemantics,
        commonTimeValue: pathCommonTimeValue,
        startTimeValuesByStep: pathStartTimeValuesByStep,
        sourceIdByNodeId,
        evidence
      });
      if (file) downloadCsvText(file.filename, file.csv);
      return;
    }
    if (task === "communities") {
      const file = buildCommunitiesCsv({
        partitions: communityPartitions,
        modularity,
        resolution: communityResolution,
        resolutionNumerator: communityResolutionNumerator,
        resolutionDenominator: communityResolutionDenominator,
        sourceIdByNodeId
      });
      if (file) downloadCsvText(file.filename, file.csv);
      return;
    }
    const file = buildStructuralResultSetsCsv({
      task,
      parameter,
      resultSets,
      selectedGroup,
      selectedTargetGroup,
      directedGraph,
      kCoreMode,
      minimumCutCost,
      minimumNodeRemovalCost,
      sourceIdByNodeId,
      sourceIdByEdgeId,
      evidence
    });
    if (file) downloadCsvText(file.filename, file.csv);
  }

  /** Legacy (v1) k-core certificate: one row per supporting pair. Kept in Method details. */
  function exportKcoreExplanation() {
    if (!selectedKcoreSignature) return;
    const nodes = selectedKcoreSignature.split("\u0000");
    const supportPairs = kCoreSupportBySet[selectedKcoreSignature] ?? [];
    const csv = buildKCoreWitnessCsv({
      nodeIds: nodes,
      supportPairs,
      directedGraph,
      kCoreMode,
      requiredK: parameter,
      sourceIdByNodeId,
      edgeProvenanceSummary: evidence.provenanceSummary,
      structuredEdgeEvidence: evidence.structuredEvidence
    });
    downloadCsvText("k_core_witnesses.csv", csv);
  }

  function addPathTypeStep() {
    if (pathEdgeTypeSequence.length >= 100) return;
    pathEdgeTypeSequence = [...pathEdgeTypeSequence, ""];
  }

  function updatePathTypeStep(index: number, value: string) {
    pathEdgeTypeSequence = pathEdgeTypeSequence.map((edgeType, step) => step === index ? value : edgeType);
  }

  function removePathTypeStep(index: number) {
    if (pathEdgeTypeSequence.length <= 1) return;
    pathEdgeTypeSequence = pathEdgeTypeSequence.filter((_, step) => step !== index);
  }

  function forwardExport2D(event: CustomEvent<{ format: "svg" | "png" | "customize" }>) {
    dispatch("export2D", event.detail);
  }
</script>

{#if open}
  <section
    class="structural-panel"
    class:analysis-panel-expanded={expanded}
    role={compactModal ? "dialog" : undefined}
    aria-modal={compactModal ? "true" : undefined}
    aria-labelledby="structural-panel-title"
    tabindex="-1"
  >
    <header>
      <div>
        <h3 id="structural-panel-title">Structural analysis</h3>
        <p class="panel-description">{taskQuestion}</p>
        {#if graphNodesCount !== undefined && graphLinksCount !== undefined}
          <div class="panel-context">
            <span>{graphNodesCount} {graphNodesCount === 1 ? "node" : "nodes"} · {graphLinksCount} {graphLinksCount === 1 ? "edge" : "edges"} in the filtered graph</span>
            {#if selectedGroup && selectedGroupAppliesToTask}<span>Group: {selectedGroup}{selectedGroupNodeCount !== undefined ? ` · ${selectedGroupNodeCount} ${selectedGroupNodeCount === 1 ? "node" : "nodes"}` : ""}</span>{/if}
            {#if task === "dominatingSet" && selectedTargetGroup}<span>Target nodes: {selectedTargetGroup}</span>{/if}
          </div>
        {/if}
      </div>
      <PanelHeaderActions title="structural analysis" bind:expanded on:close={() => dispatch("close")} />
    </header>

    <AnalysisProjectionScopeSummary scope={analysisScope} />

    <section class="analysis-section" aria-labelledby="structural-configure-title">
      <h4 id="structural-configure-title" class="section-title">Configure</h4>
      <fieldset class="task-controls" aria-describedby={running ? "analysis-in-progress-status" : undefined} disabled={running}>
        <label class="analysis-task-label">
          Analysis
          <select bind:value={task} aria-describedby={structuralTaskSelectionDescriptionIds}>
            <optgroup label="Dense groups">
              <option value="kPlex">Maximum-cardinality s-plex</option>
              <option value="maximalKPlex">Inclusion-maximal s-plexes</option>
              <option value="kCore">k-core</option>
            </optgroup>
            <optgroup label="Connectivity and paths">
              <option value="components">Connected components</option>
              {#if directedGraph}
                <option value="weakComponents" disabled={!weakComponentsAvailable}>Weakly connected components</option>
                <option value="strongComponents" disabled={!strongComponentsAvailable}>Strongly connected components</option>
              {/if}
              <option value="path">Constrained shortest path</option>
              <option value="typedPath">Path with an edge-type sequence</option>
              <option value="minimumNodeSeparator">Minimum node separator</option>
              <option value="minimumCostNodeSeparator">Minimum-cost node separator</option>
              <option value="minimumEdgeSeparator">Minimum edge cut</option>
              <option value="minimumCostEdgeSeparator">Minimum-cost edge cut</option>
            </optgroup>
            <optgroup label="Coverage">
              <option value="dominatingSet">Minimum dominating set</option>
            </optgroup>
            <optgroup label="Communities">
              <option value="communities">Communities by modularity</option>
            </optgroup>
          </select>
        </label>
        <small id="structural-task-description" class="task-description">{taskEntry.description}</small>
        {#if !taskRequirementsAvailable}
          <div id="structural-task-readiness" class="task-readiness-card" role="status" aria-live="polite">
            <strong>This analysis requires other fields</strong>
            <div class="task-requirement-reasons">
              <ProgressiveList items={taskRequirementReasons} label="missing requirements for this analysis" let:item>
                <div>{item}</div>
              </ProgressiveList>
            </div>
            <button type="button" on:click={() => dispatch("openData")}>Open Data and configuration</button>
          </div>
        {/if}
        {#if directedGraph && (!weakComponentsAvailable || !strongComponentsAvailable)}
          <div class="task-readiness-card" role="status">
            <strong>Directed components</strong>
            {#if !weakComponentsAvailable}
              <p id="weak-component-scenario-readiness"><b>Weakly connected:</b> {weakComponentsRequirementReasons.join(" ")}</p>
            {/if}
            {#if !strongComponentsAvailable}
              <p id="strong-component-scenario-readiness"><b>Strongly connected:</b> {strongComponentsRequirementReasons.join(" ")}</p>
            {/if}
            <button type="button" on:click={() => dispatch("openData")}>Open Data and configuration</button>
          </div>
        {/if}
        {#if parameterizedTask}
          <label>
            {parameterLabel}
            <input
              type="number"
              bind:value={parameter}
              min={task === "kPlex" || task === "maximalKPlex" ? 1 : 0}
              max={task === "path" ? 100 : undefined}
              step="1"
              required
              aria-invalid={parameterBlocker ? "true" : undefined}
              aria-describedby={parameterBlocker && !running ? "structural-parameter-blocker" : undefined}
            />
          </label>
          {#if parameterBlocker && !running}
            <small id="structural-parameter-blocker" class="field-note field-error" role="status" aria-live="polite">{parameterBlocker}</small>
          {/if}
        {/if}
        {#if endpointTask}
          <label>
            From
            <SearchableNodeSelect
              id="structural-start-node"
              bind:value={startNodeId}
              options={availableNodeSearchOptions}
              ariaLabel="Search for the start node"
              placeholder="Search for the start node…"
              required
            />
          </label>
          <label>
            To
            <SearchableNodeSelect
              id="structural-goal-node"
              bind:value={goalNodeId}
              options={availableNodeSearchOptions}
              ariaLabel="Search for the end node"
              placeholder="Search for the end node…"
              required
            />
          </label>
        {/if}
        {#if structuralEndpointBlocker && !running && taskRequirementsAvailable}
          <small id="structural-endpoint-blocker" class="field-note" role="status" aria-live="polite">{structuralEndpointBlocker}</small>
        {/if}
        {#if task === "typedPath"}
          <div class="path-type-sequence">
            <strong>Ordered sequence of edge types</strong>
            {#each pathEdgeTypeSequence as edgeType, index}
              <div class="path-type-step">
                <label>
                  Step {index + 1}
                  <SearchableNodeSelect
                    id={`typed-path-edge-type-${index}`}
                    value={edgeType}
                    options={availableEdgeTypeSearchOptions}
                    ariaLabel={`Search for the edge type for step ${index + 1}`}
                    placeholder="Choose or search for an edge type..."
                    includeEmptyOption
                    emptyOptionLabel="Choose a type"
                    emptyMessage="No edge types available."
                    noResultsMessage="No edge types match the search."
                    singularResultLabel="edge type found"
                    pluralResultLabel="edge types found"
                    on:change={(event) => updatePathTypeStep(index, event.detail.value)}
                  />
                </label>
                {#if pathEdgeTypeSequence.length > 1}
                  <button type="button" aria-label={`Remove step ${index + 1}`} title={`Remove step ${index + 1}`} on:click={() => removePathTypeStep(index)}>Remove step</button>
                {/if}
              </div>
            {/each}
            <button type="button" on:click={addPathTypeStep} aria-describedby={typedPathStepAdditionBlocker ? "typed-path-add-step-blocker" : undefined} disabled={Boolean(typedPathStepAdditionBlocker)}>Add step</button>
            {#if typedPathStepAdditionBlocker}
              <small id="typed-path-add-step-blocker" class="field-note scenario-readiness-note" role="status" aria-live="polite">{typedPathStepAdditionBlocker}</small>
            {/if}
            <label>
              Temporal semantics
              <select bind:value={pathTemporalSemantics}>
                <option value="static">Static (default)</option>
                <option value="coValid">All edges valid at the same instant</option>
                <option value="orderedByStart">Validity start times in order</option>
              </select>
            </label>
            {#if pathTemporalSemantics === "coValid"}
              <small>Intervals are closed: the path must exist together at a common instant.</small>
            {:else if pathTemporalSemantics === "orderedByStart"}
              <small>The validity start times of the chosen records are non-decreasing along the path; intervals may overlap.</small>
              <label class="checkbox-label">
                <span>Strict order</span>
                <span><input type="checkbox" bind:checked={pathStrictTemporalOrder} /> Require strictly increasing start times</span>
              </label>
            {/if}
          </div>
        {/if}
        {#if selectedGroupAppliesToTask}
          <label>
            {task === "dominatingSet" ? "Candidate group" : task === "minimumNodeSeparator" || task === "minimumCostNodeSeparator" ? "Removable group" : "Group"}
            <SearchableNodeSelect
              id="structural-analysis-group"
              bind:value={selectedGroup}
              options={availableGroupSearchOptions}
              ariaLabel="Search for the group to analyze"
              placeholder="All nodes"
            />
          </label>
        {/if}
        {#if task === "dominatingSet"}
          <label>
            Target nodes
            <SearchableNodeSelect
              id="dominating-target-group"
              bind:value={selectedTargetGroup}
              options={availableGroupSearchOptions}
              ariaLabel="Search for the target node group"
              placeholder="All visible nodes"
            />
          </label>
        {/if}
        {#if task === "minimumNodeSeparator"}
          <small class="field-note">The group limits the removable nodes; the two terminals stay protected.</small>
        {:else if task === "minimumCostNodeSeparator"}
          <small class="field-note">In Data → Advanced mapping, assign a positive integer cost to each removable node; the terminals stay protected.</small>
        {:else if task === "minimumCostEdgeSeparator"}
          <small class="field-note">Minimizes the sum of the edge removal costs. In Data, open Advanced mapping and map "Edge removal cost" to a field with a positive integer for each edge.</small>
        {/if}
        {#if task === "communities"}
          <label class="community-count-field">
            Minimum number of communities
            <input type="number" min="0" step="1" bind:value={minimumCommunityCount}
              aria-invalid={communityCountBlocker ? "true" : undefined}
              aria-describedby={communityCountBlocker && !running ? "community-count-blocker" : undefined} />
          </label>
          <label class="community-count-field">
            Maximum number of communities
            <input type="number" min="0" step="1" bind:value={maximumCommunityCount}
              aria-invalid={communityCountBlocker ? "true" : undefined}
              aria-describedby={communityCountBlocker && !running ? "community-count-blocker" : undefined} />
          </label>
          {#if communityCountBlocker && !running}
            <small id="community-count-blocker" class="field-note field-error" role="status" aria-live="polite">{communityCountBlocker}</small>
          {/if}
          <small class="field-note">0 means no limit. Configured pair constraints (together or separate): {configuredCommunityPairCount}{configuredCommunityAttributeBoundCount > 0 ? ` · composition limits per attribute: ${configuredCommunityAttributeBoundCount}` : ""} · {communityUsesEdgeWeights ? "weighted modularity" : "unweighted modularity"}.</small>
        {/if}
        {#if task === "kCore" && directedGraph}
          <label>
            Directed k-core semantics
            <select bind:value={kCoreMode} required
              aria-invalid={kCoreModeBlocker ? "true" : undefined}
              aria-describedby={kCoreModeBlocker && !running ? "k-core-mode-blocker" : undefined}>
              <option value="" disabled>Choose the semantics</option>
              <option value="in">In-degree</option>
              <option value="out">Out-degree</option>
              <option value="mutual">Mutual neighbors</option>
            </select>
          </label>
          {#if kCoreModeBlocker && !running}
            <small id="k-core-mode-blocker" class="field-note field-error" role="status" aria-live="polite">{kCoreModeBlocker}</small>
          {/if}
        {/if}
        {#if hasMoreOptions}
          <details class="optional-task-options">
            <summary>More options{#if moreOptionsActiveCount > 0} · {moreOptionsActiveCount} on{/if}</summary>
            {#if enumerationOptionAvailable}
              <label class="checkbox-label">
                <span>Results</span>
                <span><input type="checkbox" bind:checked={enumerateAllOptima} />All optima (may take a long time)</span>
              </label>
            {/if}
            {#if task === "maximalKPlex"}
              <label class="checkbox-label">
                <span>Results</span>
                <span><input type="checkbox" bind:checked={enumerateAllMaximalKPlex} />All maximal s-plexes (may take a long time)</span>
              </label>
            {/if}
            {#if task === "path"}
              <label class="checkbox-label">
                <span>Certificate</span>
                <span><input type="checkbox" bind:checked={explainPathMinimality} />Certify minimality and absence within the limit</span>
              </label>
              {#if explainPathMinimality}
                <small class="field-note">The extra reachability check may increase time and memory.</small>
              {/if}
            {/if}
            {#if task === "typedPath"}
              <label class="checkbox-label">
                <span>Diagnosis</span>
                <span><input type="checkbox" bind:checked={explainTypedPathNoRoute} />Show why there is no typed path</span>
              </label>
            {/if}
            {#if task === "kCore"}
              <label class="checkbox-label">
                <span>Profile</span>
                <span><input type="checkbox" bind:checked={includeKCoreNumbers} />Core number per node</span>
              </label>
              <label class="checkbox-label">
                <span>Explanations</span>
                <span><input type="checkbox" bind:checked={explainKCoreExclusions} />Show why nodes are removed</span>
              </label>
            {/if}
            {#if task === "communities"}
              <label class="checkbox-label">
                <span>Explanations</span>
                <span><input type="checkbox" bind:checked={explainCommunityContributions} />Break down the contribution of each community</span>
              </label>
              <label class="checkbox-label">
                <span>Infeasibility</span>
                <span><input type="checkbox" bind:checked={explainCommunityInfeasibility} />Minimal constraint diagnosis</span>
              </label>
              {#if explainCommunityInfeasibility}
                <small class="field-note">Runs only when the constraints admit no partition; “All optima” also shows equivalent diagnoses.</small>
              {/if}
            {/if}
          </details>
        {/if}
        {#if task === "communities" && communityConfigurationError}
          <AnalysisErrorMessage message={communityConfigurationError} />
        {/if}
        <button type="button" class="run" on:click={requestRun} aria-describedby={structuralRunDescriptionIds} disabled={runBlocked}>
          {running ? "Computing…" : `Run ${taskLabel}`}
        </button>
      </fieldset>
    </section>

    <section class="analysis-section" aria-labelledby="structural-result-title">
      <h4 id="structural-result-title" class="section-title">Result</h4>
      {#if mainRunning}
        <ResultStatus state="running" message={`Computing the ${taskLabel}…`} />
      {:else if error}
        {#if outcomeMessage}
          <div class="analysis-outcome" role="status" aria-live="polite"><p>{outcomeMessage}</p></div>
        {/if}
        <AnalysisErrorMessage message={error} />
      {:else}
        {#if !hasResults}
          <ResultStatus
            state={outcomeMessage ? "empty" : "idle"}
            message={outcomeMessage || "Not run yet. Set the parameters above and run the analysis."}
          />
        {:else}
          {#if outcomeMessage}
            <div class="analysis-outcome" role="status" aria-live="polite"><p>{outcomeMessage}</p></div>
          {/if}
          <AnalysisCompletionStatus label={completionLabel} />
        {/if}
        {#if task === "kPlex" || task === "maximalKPlex"}
          <KPlexResult
            {task}
            {parameter}
            {resultSets}
            {highlightedNodeIds}
            {enumerateAllOptima}
            {enumerateAllMaximalKPlex}
            {timeMs}
            {running}
            {directedGraph}
            {nodeLabelById}
            {sourceIdByNodeId}
            {kPlexMissingPairsBySet}
            {kPlexMaximalityBySet}
            {kPlexCounterfactualEnabled}
            {kPlexCounterfactualCandidateCount}
            {kPlexCounterfactualProposals}
            {kPlexCounterfactualWhyNot}
            {kPlexCounterfactualWhyNotMessage}
            {kPlexCounterfactualHasRun}
            {kPlexCounterfactualError}
            {kPlexCounterfactualTimeMs}
            {kPlexCounterfactualExcludedCandidateCount}
            {exportResults}
            on:highlightKPlexWitness
            on:kPlexCohortChange
            on:kPlexCompletion
            on:highlight
            on:highlightCounterfactual
            on:openData
            on:export2D={forwardExport2D}
          />
        {:else if task === "kCore"}
          <KCoreResult
            {parameter}
            {resultSets}
            {highlightedNodeIds}
            {directedGraph}
            {kCoreMode}
            {includeKCoreNumbers}
            {kCoreNumbers}
            {kCoreProfileTimeMs}
            {explainKCoreExclusions}
            {kCoreSupportBySet}
            {kCorePeelingBySet}
            {timeMs}
            {running}
            {selectedGroup}
            {nodeLabelById}
            {sourceIdByNodeId}
            {evidence}
            {kCoreCounterfactualEnabled}
            {kCoreCounterfactualUnavailableReason}
            {kCoreCounterfactualCandidateCount}
            {kCoreCounterfactualProposals}
            {kCoreCounterfactualWhyNot}
            {kCoreCounterfactualWhyNotMessage}
            {kCoreCounterfactualHasRun}
            {kCoreCounterfactualError}
            {kCoreCounterfactualTimeMs}
            {kCoreCounterfactualExcludedCandidateCount}
            bind:selectedKcoreSignature
            {exportResults}
            on:highlightKCore
            on:kCoreCohortChange
            on:highlightKCoreProfile
            on:highlightKCorePeeling
            on:kCoreCompletion
            on:highlight
            on:highlightCounterfactual
            on:openData
            on:export2D={forwardExport2D}
          />
        {:else if task === "components" || task === "weakComponents" || task === "strongComponents"}
          <ComponentResult
            {task}
            {resultSets}
            {highlightedNodeIds}
            {timeMs}
            {nodeLabelById}
            {sourceIdByNodeId}
            {exportResults}
            on:highlight
            on:export2D={forwardExport2D}
          />
        {:else if task === "path" || task === "typedPath"}
          <PathResult
            {task}
            {parameter}
            {resultSets}
            {highlightedNodeIds}
            {directedGraph}
            {completionLabel}
            {timeMs}
            {pathEdgeIdsByStep}
            {pathEdgeTypeSequence}
            {pathTemporalSemantics}
            {pathStrictTemporalOrder}
            {pathCommonTimeValue}
            {pathStartTimeValuesByStep}
            {pathMinimality}
            {pathNoRouteCertificate}
            {typedPathNoRouteCertificate}
            {startNodeId}
            {goalNodeId}
            {selectedGroup}
            {nodeLabelById}
            {sourceIdByNodeId}
            {sourceIdByEdgeId}
            {evidence}
            {exportResults}
            on:highlightTypedPath
            on:highlight
            on:export2D={forwardExport2D}
          />
        {:else if task === "minimumNodeSeparator" || task === "minimumCostNodeSeparator" || task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator"}
          <SeparatorResult
            {task}
            {resultSets}
            {highlightedNodeIds}
            {enumerateAllOptima}
            {minimumCutCost}
            {minimumNodeRemovalCost}
            {separatorReachableBySet}
            {separatorRemovalCostById}
            {startNodeId}
            {goalNodeId}
            {timeMs}
            {nodeLabelById}
            {sourceIdByNodeId}
            {sourceIdByEdgeId}
            {evidence}
            {exportResults}
            on:highlight
            on:highlightEdges
            on:highlightSeparatorSide
            on:export2D={forwardExport2D}
          />
        {:else if task === "dominatingSet"}
          <DominatingResult
            {resultSets}
            {highlightedNodeIds}
            {enumerateAllOptima}
            {coverageTargetCount}
            {dominatingSetSupportBySet}
            {dominatingSetUncoverableTargetNodeIds}
            {selectedGroup}
            {selectedTargetGroup}
            {timeMs}
            {nodeLabelById}
            {sourceIdByNodeId}
            {evidence}
            {exportResults}
            on:highlightDominatingSet
            on:highlight
            on:openData
            on:export2D={forwardExport2D}
          />
        {:else if task === "communities"}
          <CommunityResult
            {communityPartitions}
            {modularity}
            {timeMs}
            {enumerateAllOptima}
            {explainCommunityContributions}
            {graphLinksCount}
            {communityScaledTotalWeight}
            {communityDisplayTotalWeight}
            {communityWeightScaleFactor}
            {communityUsesEdgeWeights}
            {communityResolution}
            {communityResolutionNumerator}
            {communityResolutionDenominator}
            {communityConstraintDiagnoses}
            {communityConstraintDiagnosisError}
            {communityConstraintDiagnosesAllEnumerated}
            {highlightedNodeIds}
            {selectedGroup}
            {nodeLabelById}
            {sourceIdByNodeId}
            {sourceIdByEdgeId}
            {evidence}
            {exportResults}
            on:highlightCommunity
            on:highlight
            on:export2D={forwardExport2D}
          />
        {/if}
      {/if}
    </section>

    {#if hasGoFurther}
      <section class="analysis-section go-further" aria-labelledby="structural-go-further-title">
        <h4 id="structural-go-further-title" class="section-title">Go further</h4>
        {#if task === "kPlex" && resultSets.length > 0}
          <KPlexMembershipAnalysis
            {running}
            {parameter}
            {resultSets}
            {enumerateAllOptima}
            {selectedGroup}
            {nodeLabelById}
            {sourceIdByNodeId}
            {kPlexMembershipNodes}
            bind:kPlexMembershipTargetNodeId
            {kPlexMembershipDiagnosis}
            {kPlexMembershipDiagnosisRunning}
            {kPlexMembershipDiagnosisError}
            {kPlexMembershipDiagnosisTimeMs}
            {kPlexMembershipCounterfactualEnabled}
            {kPlexMembershipCounterfactualConfiguredCount}
            {kPlexMembershipCounterfactualCandidateCount}
            {kPlexMembershipCounterfactual}
            {kPlexMembershipCounterfactualRunning}
            {kPlexMembershipCounterfactualError}
            {kPlexMembershipCounterfactualTimeMs}
            on:diagnoseKPlexMaximumMembership
            on:searchKPlexMaximumMembershipCounterfactual
            on:clearKPlexMembershipDiagnosis
            on:highlight
            on:highlightCounterfactual
            on:openData
            on:export2D={forwardExport2D}
          />
        {/if}
        {#if task === "kCore"}
          <StructuralCompletionCounterfactualPanel
            title="Counterfactual membership in a k-core"
            bind:target={kCoreMembershipCompletionTarget}
            bind:targetNodeId={kCoreMembershipTargetNodeId}
            targetNodeSelection={true}
            targetNodeFieldLabel="Target node"
            targetNodeOptions={kCoreMembershipNodeOptions}
            running={running}
            contextText="Finds the minimum cost of hypothetical edges that makes this node part of a k-core in the current candidate domain."
            targetLabel="Threshold k"
            minimumTarget={Number(parameter)}
            maximumTarget={undefined}
            targetHelp={`Each node of the group needs at least k distinct ${kCoreNeighborLabel}; k starts at the analysis threshold. Only configured candidate edges with both endpoints in the group are added.`}
            unavailableReason={kCoreCounterfactualUnavailableReason}
            candidateEnabled={kCoreCounterfactualEnabled && !directedGraph}
            candidateCount={kCoreCounterfactualCandidateCount}
            proposals={kCoreMembershipCounterfactualProposals}
            kCoreMembershipWhyNot={kCoreMembershipCounterfactualWhyNot}
            kCoreMembershipWhyNotMessage={kCoreMembershipCounterfactualWhyNotMessage}
            hasRun={kCoreMembershipCounterfactualHasRun}
            error={kCoreMembershipCounterfactualError}
            timeMs={kCoreMembershipCounterfactualTimeMs}
            excludedCandidateCount={kCoreMembershipCounterfactualExcludedCandidateCount}
            cohortNodeIds={kCoreMembershipCandidateNodeIds}
            sourceIdByNodeId={sourceIdByNodeId}
            nodeLabelById={nodeLabelById}
            showEnumeration={true}
            on:criteriaChange={() => dispatch("kCoreMembershipCriteriaChange")}
            on:openData
            on:run={(event) => dispatch("kCoreMembershipCompletion", {
              targetK: event.detail.target,
              targetNodeId: event.detail.targetNodeId,
              candidateNodeIds: event.detail.cohortNodeIds,
              enumerateAllOptima: event.detail.enumerateAllOptima
            })}
            on:highlight
            on:highlightCounterfactual
            on:export2D={forwardExport2D}
          />
        {/if}
        {#if task === "typedPath"}
          <TypedPathCounterfactualPanel
            running={running}
            enabled={typedPathCounterfactualEnabled}
            requirementReasons={pathTemporalSemantics !== "static" && !typedPathTemporalRequirementsAvailable
              ? typedPathTemporalRequirementReasons
              : typedPathCounterfactualRequirementReasons}
            temporalSemantics={pathTemporalSemantics}
            strictTemporalOrder={pathStrictTemporalOrder}
            candidateCount={typedPathCounterfactualCandidateCount}
            excludedCandidateCount={typedPathCounterfactualExcludedCandidateCount}
            proposals={typedPathCounterfactualProposals}
            hasRun={typedPathCounterfactualHasRun}
            error={typedPathCounterfactualError}
            timeMs={typedPathCounterfactualTimeMs}
            whyNot={pathTemporalSemantics === "static" ? typedPathCounterfactualWhyNot : undefined}
            whyNotError={pathTemporalSemantics === "static" ? typedPathCounterfactualWhyNotError : ""}
            edgeTypeSequence={pathEdgeTypeSequence}
            {startNodeId}
            {goalNodeId}
            selectedGroup={selectedGroup}
            {sourceIdByNodeId}
            {sourceIdByEdgeId}
            {nodeLabelById}
            on:run={(event) => dispatch("typedPathCompletion", event.detail)}
            on:criteriaChange={() => dispatch("typedPathCompletionCriteriaChange")}
            on:openData
            on:highlight
            on:highlightCounterfactual
            on:export2D={forwardExport2D}
          />
        {/if}
        {#if task === "communities" && communityPartitions.length > 0}
          <CommunityGoFurther
            {running}
            {communityPartitions}
            {enumerateAllOptima}
            {graphLinksCount}
            {communityScaledTotalWeight}
            {communityUsesEdgeWeights}
            {communityResolution}
            {communityResolutionNumerator}
            {communityResolutionDenominator}
            {selectedGroup}
            {nodeLabelById}
            {sourceIdByNodeId}
            {communityPairMembershipEnabled}
            {communityPairMembershipResult}
            {communityPairMembershipError}
            {communityPairMembershipRunning}
            {communityPairMembershipTimeMs}
            {communityTopologyCounterfactualEnabled}
            {communityTopologyEdgeEdits}
            {communityTopologyCounterfactualResult}
            {communityTopologyCounterfactualError}
            {communityTopologyCounterfactualRunning}
            {communityTopologyCounterfactualTimeMs}
            on:probeCommunityPairMembership
            on:clearCommunityPairMembership
            on:searchCommunityTopologyCounterfactual
            on:highlightCommunityTopologyCounterfactual
            on:highlight
            on:openData
            on:export2D={forwardExport2D}
          />
        {/if}
        {#if scenarioComparisonTask}
          <ScenarioComparisonResult
            {task}
            {running}
            {parameter}
            {directedGraph}
            {kCoreMode}
            group={effectiveGroup}
            {selectedTargetGroup}
            {enumerateAllOptima}
            {taskRequirementsAvailable}
            {invalidParameter}
            {invalidKCoreMode}
            {connectedComponentsAvailable}
            {weakComponentsAvailable}
            {strongComponentsAvailable}
            descriptionIds={structuralScenarioComparisonDescriptionIds}
            {nodeLabelById}
            {sourceIdByNodeId}
            {provenanceScenarioCount}
            {componentScenarioNodes}
            bind:componentScenarioTargetNodeId
            {provenanceKCoreComparison}
            {provenanceKCoreComparisonRunning}
            {provenanceKCoreComparisonProgress}
            {provenanceKCoreComparisonError}
            {provenanceKCoreSelectedGroup}
            {provenanceKCoreConfidenceThreshold}
            {provenanceKCoreTimelineWindow}
            {provenanceKCoreViewFilters}
            {provenanceKPlexComparison}
            {provenanceKPlexComparisonRunning}
            {provenanceKPlexComparisonProgress}
            {provenanceKPlexComparisonError}
            {provenanceKPlexSelectedGroup}
            {provenanceKPlexConfidenceThreshold}
            {provenanceKPlexTimelineWindow}
            {provenanceKPlexViewFilters}
            {provenanceComponentComparison}
            {provenanceComponentComparisonRunning}
            {provenanceComponentComparisonProgress}
            {provenanceComponentComparisonError}
            {provenanceComponentSelectedGroup}
            {provenanceComponentConfidenceThreshold}
            {provenanceComponentTimelineWindow}
            {provenanceComponentViewFilters}
            {provenanceDominatingSetComparison}
            {provenanceDominatingSetComparisonRunning}
            {provenanceDominatingSetComparisonProgress}
            {provenanceDominatingSetComparisonError}
            {provenanceDominatingSetCandidateGroup}
            {provenanceDominatingSetTargetGroup}
            {provenanceDominatingSetConfidenceThreshold}
            {provenanceDominatingSetTimelineWindow}
            {provenanceDominatingSetViewFilters}
            {provenanceDominatingSetScenarioWhyNot}
            on:compareScenarios
            on:compareKPlexScenarios
            on:compareComponentScenarios
            on:compareDominatingSetScenarios
            on:highlightScenarioMembership
            on:highlight
            on:openData
          />
        {/if}
      </section>
    {/if}

    <MethodDetails>
      <p><strong>How to read.</strong> Results describe the filtered graph and group shown above; focusing on a node changes the view, not the analyzed set. They are structural facts: not causal explanations, not probabilities, and they never modify the graph. Counterfactuals are hypotheses built only from the configured candidate edges and costs.</p>
      {#if taskFamily === "kPlex"}
        <p>{kPlexMethodNote} Non-adjacencies hold for the current filtered graph. {describeNonAdjacencyScope()}</p>
        {#if task === "maximalKPlex"}
          <p>Each s-plex satisfies the constraint and cannot be extended by adding another candidate node. Cardinality is not maximized.{#if !enumerateAllMaximalKPlex} Without “All maximal s-plexes”, the result comes from a deterministic greedy construction, then verified for validity and maximality; the order of the nodes may influence the choice.{/if}</p>
        {:else}
          <p>The membership diagnosis compares the best s-plex containing a node with the maximum, with the same parameters, filters and group; with “All optima” membership is checked against the complete list. Membership additions hold only for the declared candidates, this filtered graph, s and group.</p>
        {/if}
      {:else if taskFamily === "kCore"}
        <p>Each member has at least k internal {kCoreNeighborLabel}; the k-core is the maximal induced subgraph that satisfies the constraint. On directed graphs, in-degree counts predecessors, out-degree successors, and mutual counts a neighbor only if both edges exist. The core number of a node is the largest k whose k-core contains it, on the same filtered graph and group. The degree certificate checks one node; the removal rounds explain the excluded nodes. Completions add only configured candidate edges with both endpoints in the group, ignoring type and validity intervals.</p>
      {:else if taskFamily === "components"}
        <p>{task === "components"
          ? "Partition of the induced undirected graph; each component contains the nodes reachable from one another."
          : task === "weakComponents"
            ? "Partition of the directed graph obtained by ignoring edge direction; each component is connected on the underlying graph."
            : "Partition by mutual reachability in the induced directed graph; within each component every node reaches all the others following the declared edges."}</p>
      {:else if task === "path"}
        <p>A simple path of minimum length between the chosen nodes within the limit of {parameter} edges; with ties one is shown. The certificate lists the nodes reachable within each number of steps: the destination appears only at the returned length. Reachability respects the declared direction, the allowed nodes and the limit.</p>
      {:else if task === "typedPath"}
        <p>Each step uses exactly the chosen type in the given order. The path is simple and limited to 100 edges; on directed graphs the direction is respected. The diagnosis allows repetitions only to check whether simplicity is the only obstacle. The temporal diagnosis considers only observed edges; the temporal counterfactual separately uses the intervals and costs declared for candidate edges. Intervals do not necessarily represent event dates.</p>
      {:else if taskFamily === "separator"}
        <p>The two terminals stay protected. {task === "minimumNodeSeparator" || task === "minimumCostNodeSeparator" ? "Only nodes of the removable group can be removed." : "Edge records are removed: parallel edges count as distinct records and the weight is not interpreted as a removal cost."} {task === "minimumNodeSeparator" || task === "minimumCostNodeSeparator" ? (directedGraph ? "Paths follow edges in the declared direction." : "Ties are undirected.") : (directedGraph ? "Paths follow the declared direction." : "Each undirected record can be traversed in both directions.")}</p>
        {#if task === "minimumCostNodeSeparator"}
          <p class="separator-configuration-details">Cost details: the result minimizes the sum of the costs, within the safe numeric limit. The cost does not replace descriptive attributes.</p>
        {:else if task === "minimumCostEdgeSeparator"}
          <p class="separator-configuration-details">Cost details: the result minimizes the sum of the edge removal costs, within the safe numeric limit. The cost remains distinct from the relationship weight.</p>
        {/if}
        <p class="separator-certificate-details">How the separation is verified: the certificate verifies that the removals separate the terminals and respect the selected minimum objective. The reachable side is recomputed on the graph after the removals. In an edge cut, every record crossing the two sides must be removed; in a node separator, every crossing edge must touch a removed node. The selected objective minimizes the number or cost of the removals.</p>
      {:else if taskFamily === "dominatingSet"}
        <p>A target is covered when it is selected or adjacent to a selected candidate in the undirected filtered graph. The coverage detail explains why each target is covered. An impossible covering reflects a structural limit of the selected groups and edges; no change to the data is suggested.</p>
      {:else if taskFamily === "communities"}
        <p>Exact modularity maximization with γ = {communityResolution} ({communityResolutionNumerator}/{communityResolutionDenominator}), {communityUsesEdgeWeights ? "weighted with the values mapped onto edges" : "unweighted"}; edges must be undirected and many partitions may share the same modularity. Counts across optima are not probabilities. Pair losses are exact differences of the objective: they measure sensitivity, not intervention costs. Topology changes return one solution among any minimum-cost ties. The constraint diagnosis does not assess whether the constraints are right and is not a recommendation.</p>
        <p>For each community C, the integer contribution is 4·M·q·{communityUsesEdgeWeights ? "Lw(C)" : "L(C)"} − p·{communityUsesEdgeWeights ? "Dw(C)" : "D(C)"}², with γ = p/q = {communityResolutionNumerator}/{communityResolutionDenominator} and {communityUsesEdgeWeights ? `M_s = ${communityScaledTotalWeight ?? 0} in units of 1/${communityWeightScaleFactor} (real total M = ${communityDisplayTotalWeight ?? communityScaledTotalWeight ?? 0})` : `M = ${communityMeasure ?? 0}`}. Qγ is the sum divided by 4·M²·q; the panel shows these values as decimals and the CSV keeps the exact integers.</p>
      {/if}
      {#if scenarioComparisonTask}
        <div class="scenario-comparison-details">
          <p><strong>Scenario comparisons.</strong> {task === "dominatingSet"
            ? "Uses the same candidate and target groups, filters, time range, and confidence threshold. If a scenario has no covering or the search is incomplete, it shows no partial comparisons. An empty target group has a minimum covering of size zero."
            : "Uses the same k, group, direction, filters, time range, and confidence threshold. The computation limit is shared and the comparison may take time."}</p>
          {#if task === "kCore"}
            <p>{provenanceKCoreComparison?.worldAssumption === "finite-exhaustive-worlds"
              ? "The k-core is unique per scenario. “Present in at least one” means the node appears in a k-core; “present in all” requires it to appear in every listed scenario. Candidates never present remain visible; nodes outside all candidate domains are not part of the comparison. The outcome presupposes that the listed scenarios are exhaustive and assigns no probability or reliability to the sources."
              : "The k-core is unique for each filtered graph. “Present in all” indicates the intersection of the k-cores of the configured scenarios; “never selected” identifies candidates absent from all cores. “In the domain” indicates that the node is a candidate; “present whenever eligible” indicates that it belongs to the core in all scenarios in which it can participate. This is a deterministic comparison, not a probability or an epistemic conclusion."}</p>
          {:else if task === "kPlex"}
            <p>{provenanceKPlexComparison?.worldAssumption === "finite-exhaustive-worlds"
              ? "For each scenario, all maximum-cardinality s-plexes are compared, including tied ones. “Present in all” requires the node to appear in every maximum of every scenario; “never present” indicates candidates that appear in none. The result presupposes that the listed scenarios are exhaustive and assigns no probability or reliability to the sources. If the search is not complete, the comparison is not shown."
              : "For each scenario, all maximum-cardinality s-plexes are compared. “Present in all” requires presence in every maximum; “never selected” indicates candidates absent from all. The number of maxima is not a probability. If the search does not finish or is not complete, the comparison shows no partial results."}</p>
          {:else if task === "dominatingSet"}
            <p>{provenanceDominatingSetComparison?.worldAssumption === "finite-exhaustive-worlds"
              ? "The comparison includes all minimum coverings of every scenario. “Selected in at least one” means the node appears in at least one solution; “in all” requires presence in every minimum covering of every scenario. Nodes outside the candidate domains are not part of the comparison. The outcome presupposes that the list is exhaustive and assigns no probability to the sources. If a feasible covering is missing or the search is incomplete, no result is shown."
              : "“In every scenario” requires the node to be a candidate in all scenarios and to belong to every minimum covering. “When a candidate” excludes cases in which the group or the filtered graph do not make it selectable. The counts describe the structure of the solutions, not probability, importance, or recommendations. Each solution is verified against the candidates, the target nodes, and the edges of the scenario; if a computation is incomplete, the comparison is discarded."}</p>
          {:else}
            <p>{provenanceComponentComparison?.worldAssumption === "finite-exhaustive-worlds"
              ? "“In the same component in at least one scenario” requires both nodes to be candidates and to share the component in one case. “In all” requires the same relationship in every scenario. If the reference is not eligible in a scenario, the relationship is undefined and is not equivalent to being in different components. The outcome presupposes that the list is exhaustive and assigns no probability to the sources."
              : "The comparison requires a component computed for each scenario. A case is comparable only if both nodes are candidates; a node that is absent, excluded by the filters, or outside the group is not counted as separate. “In all” requires joint eligibility in every scenario. The counts are deterministic, not probabilities or reliability of the sources."}</p>
          {/if}
        </div>
      {/if}
      {#if taskContract}
        <div class="task-contract">
          <p><strong>Semantics and result contract.</strong> {taskContract.querySemantics}</p>
          <p><strong>Enumeration:</strong> {taskEnumerationDescription}.</p>
          <p><strong>ASP input predicates:</strong> {taskContract.inputPredicates.join(", ")} (union of the modes; some are conditional).</p>
          <p><strong>ASP witness atoms:</strong> {taskContract.witnessPredicates.join(", ")}.</p>
          <p><strong>Interpreted fields:</strong> {taskContract.resultFields.join(", ")}.</p>
          <small>Encoding ASP `{taskContract.aspEncoding}` v{taskContract.encodingVersion}; parser `{taskContract.parser}`.</small>
          {#each taskContract.supportingQueries ?? [] as supportingQuery}
            <hr />
            <p><strong>Auxiliary ASP query: {supportingQuery.id}</strong></p>
            <p>{supportingQuery.querySemantics}</p>
            <p><strong>Enumeration:</strong> {supportingQuery.supportedEnumeration.join(" / ")}.</p>
            <p><strong>Input data:</strong> {supportingQuery.inputPredicates.join(", ")}.</p>
            <p><strong>Witness:</strong> {supportingQuery.witnessPredicates.join(", ")}.</p>
            <p><strong>Interpreted fields:</strong> {supportingQuery.resultFields.join(", ")}.</p>
            <small>Encoding ASP `{supportingQuery.aspEncoding}` v{supportingQuery.encodingVersion}; parser `{supportingQuery.parser}`. {supportingQuery.visualization}</small>
          {/each}
        </div>
      {/if}
      {#if task === "kCore"}
        <p>The k-core certificate CSV records core membership once per node (format v2). The legacy format, one row per supporting pair, is still available for the selected k-core.</p>
        <button
          type="button"
          class="csv-button"
          aria-label="Download the k-core certificate in the legacy CSV format"
          aria-describedby={selectedKcoreSignature ? undefined : "kcore-legacy-export-blocker"}
          disabled={!selectedKcoreSignature}
          on:click={exportKcoreExplanation}
        >Legacy CSV</button>
        {#if !selectedKcoreSignature}
          <small id="kcore-legacy-export-blocker" class="field-note">Select the k-core in the result list first.</small>
        {/if}
      {/if}
      <SolverDiagnosticsDetails
        {workerWasmMemoryStats}
        {clingoTiming}
        {showClingoTiming}
        {clingoStats}
        {showClingoStats}
      />
    </MethodDetails>
  </section>
{/if}

<style>
  .structural-panel {
    position: absolute;
    top: var(--solver-top);
    right: var(--solver-right);
    z-index: var(--solver-z);
    display: flex;
    flex-direction: column;
    gap: var(--kq-space-3);
    width: var(--solver-width);
    max-height: var(--solver-max-height);
    overflow: auto;
    box-sizing: border-box;
    padding: var(--solver-padding);
    border-radius: var(--solver-radius);
    background: var(--solver-bg);
    box-shadow: var(--solver-shadow);
    color: var(--kq-ink);
    font: var(--kq-text-md)/1.45 var(--kq-font);
  }

  .structural-panel > * {
    flex-shrink: 0;
  }

  header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--kq-space-2);
  }

  h3 {
    margin: 0;
  }

  .panel-description {
    margin: 5px 0 0;
    color: var(--kq-ink-muted);
    font-size: var(--kq-text-sm);
    line-height: 1.4;
  }

  .panel-context {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    margin-top: var(--kq-space-2);
  }

  .panel-context span {
    padding: 3px 7px;
    border: 1px solid var(--kq-border);
    border-radius: 999px;
    background: var(--kq-surface-sunken);
    color: var(--kq-ink-muted);
    font-size: var(--kq-text-xs);
    line-height: 1.2;
  }

  .analysis-section {
    display: grid;
    gap: var(--kq-space-2);
    min-width: 0;
  }

  .section-title {
    margin: 0;
    padding-top: var(--kq-space-2);
    border-top: 1px solid var(--kq-border);
    color: var(--kq-ink-subtle);
    font: 700 var(--kq-text-xs)/1.2 var(--kq-font);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .task-controls {
    display: grid;
    gap: var(--kq-space-2);
    min-inline-size: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  .task-description {
    margin-top: -2px;
    color: var(--kq-ink-muted);
  }

  .optional-task-options {
    display: grid;
    gap: var(--kq-space-2);
    padding: var(--kq-space-2);
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface-sunken);
  }

  .optional-task-options summary {
    color: var(--kq-ink);
    cursor: pointer;
    font-weight: 600;
  }

  .optional-task-options .field-note {
    margin: 0;
  }

  .task-readiness-card {
    display: grid;
    gap: 7px;
    padding: 9px 10px;
    border: 1px solid var(--kq-status-warning);
    border-radius: var(--kq-radius-md);
    background: var(--kq-status-warning-bg);
    color: var(--kq-ink);
    font-size: var(--kq-text-sm);
  }

  .task-readiness-card p {
    margin: 0;
  }

  .task-requirement-reasons {
    display: grid;
    gap: 3px;
    max-height: 150px;
    overflow: auto;
    overflow-wrap: anywhere;
  }

  .task-readiness-card button {
    justify-self: start;
  }

  .community-count-field {
    grid-template-columns: minmax(120px, 132px) 1fr;
  }

  .path-type-sequence {
    display: grid;
    gap: 7px;
    padding: var(--kq-space-2);
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface-sunken);
  }

  .path-type-step {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 7px;
  }

  .path-type-sequence small {
    color: var(--kq-ink-muted);
  }

  .task-contract {
    display: grid;
    gap: 4px;
    overflow-wrap: anywhere;
  }

  .task-contract p {
    margin: 0;
  }

  .go-further {
    gap: var(--kq-space-3);
  }

  /* Shared by the result components in ./structural/ (they carry no styles of their own). */
  .structural-panel :global(label) {
    display: grid;
    grid-template-columns: 90px 1fr;
    align-items: center;
    gap: var(--kq-space-2);
  }

  .structural-panel :global(.checkbox-label) {
    grid-template-columns: 90px 1fr;
  }

  .structural-panel :global(input),
  .structural-panel :global(select),
  .structural-panel :global(button) {
    font: inherit;
  }

  .structural-panel :global(input),
  .structural-panel :global(select) {
    box-sizing: border-box;
    min-width: 0;
    padding: 5px 7px;
    border: 1px solid var(--kq-border-strong);
    border-radius: var(--kq-radius-md);
    background: var(--kq-surface);
    color: var(--kq-ink);
  }

  .structural-panel :global(input:not([type="checkbox"])),
  .structural-panel :global(select) {
    min-height: 34px;
    padding: 6px 9px;
  }

  .structural-panel :global(input[type="checkbox"]) {
    width: 16px;
    height: 16px;
    margin: 0;
    accent-color: var(--kq-accent);
    vertical-align: middle;
  }

  .structural-panel :global(button) {
    min-height: 28px;
    padding: 4px 9px;
    border: 1px solid var(--kq-border-strong);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: var(--kq-ink);
    cursor: pointer;
  }

  .structural-panel :global(button:hover:not(:disabled)) {
    border-color: var(--kq-accent);
  }

  .structural-panel :global(button:focus-visible),
  .structural-panel :global(summary:focus-visible) {
    outline: 2px solid var(--kq-focus);
    outline-offset: 2px;
  }

  .structural-panel :global(button:disabled) {
    cursor: not-allowed;
    opacity: 0.6;
  }

  .structural-panel :global(.run) {
    min-height: 36px;
    padding: 8px 11px;
    border-color: var(--kq-accent);
    background: var(--kq-accent);
    color: var(--kq-accent-ink);
    font-weight: 650;
  }

  .structural-panel :global(.run:hover:not(:disabled)) {
    border-color: var(--kq-accent-hover);
    background: var(--kq-accent-hover);
  }

  .structural-panel :global(.secondary-run),
  .structural-panel :global(.scenario-run) {
    justify-self: start;
    border-color: var(--kq-accent);
    background: var(--kq-surface);
    color: var(--kq-accent-hover);
  }

  .structural-panel :global(.secondary-run:hover:not(:disabled)),
  .structural-panel :global(.scenario-run:hover:not(:disabled)) {
    background: var(--kq-accent-soft);
  }

  .structural-panel :global(.scenario-run.running:disabled) {
    background: var(--kq-accent-soft);
    opacity: 1;
  }

  .structural-panel :global(.csv-button),
  .structural-panel :global(.readiness-action) {
    justify-self: start;
    color: var(--kq-accent);
    font-weight: 600;
  }

  .structural-panel :global(.field-note) {
    color: var(--kq-ink-muted);
  }

  .structural-panel :global(.field-error) {
    color: var(--kq-status-error);
    font-weight: 600;
  }

  .structural-panel :global(.scenario-readiness-note) {
    display: block;
    margin: 0;
    padding: 6px 8px;
    border-radius: var(--kq-radius-sm);
    background: var(--kq-status-warning-bg);
    color: var(--kq-ink);
  }

  .structural-panel :global(.error) {
    padding: var(--kq-space-2);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-status-error-bg);
    color: var(--kq-status-error);
  }

  .structural-panel :global(.analysis-outcome) {
    padding: var(--kq-space-2);
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-status-info-bg);
  }

  .structural-panel :global(.analysis-outcome p) {
    margin: 0;
  }

  .structural-panel :global(.go-further-item),
  .structural-panel :global(.scenario-comparison),
  .structural-panel :global(.community-constraint-diagnosis),
  .structural-panel :global(.path-minimality-explanation),
  .structural-panel :global(.dominating-explanation),
  .structural-panel :global(.kcore-peeling),
  .structural-panel :global(.chart-block) {
    display: grid;
    gap: 6px;
    min-width: 0;
    padding: var(--kq-space-2);
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    overflow-wrap: anywhere;
  }

  .structural-panel :global(.go-further-item h5),
  .structural-panel :global(.community-constraint-diagnosis h5) {
    margin: 0;
    font-size: var(--kq-text-md);
  }

  .structural-panel :global(.go-further-item p),
  .structural-panel :global(.path-minimality-explanation p),
  .structural-panel :global(.dominating-explanation p),
  .structural-panel :global(.kcore-peeling p),
  .structural-panel :global(.result-expansion p),
  .structural-panel :global(.community-constraint-diagnosis p) {
    margin: 0;
  }

  .structural-panel :global(.chart-title) {
    font-size: var(--kq-text-sm);
  }

  .structural-panel :global(.results) {
    display: grid;
    gap: 6px;
  }

  .structural-panel :global(.results-heading),
  .structural-panel :global(.scenario-membership-heading) {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--kq-space-2);
  }

  .structural-panel :global(.results-heading strong) {
    margin-right: auto;
  }

  .structural-panel :global(.result-list) {
    display: grid;
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .structural-panel :global(.result-item) {
    display: grid;
    gap: 4px;
    min-width: 0;
  }

  .structural-panel :global(.result-item.selected) {
    padding: 4px;
    border: 1px solid var(--kq-selected-border);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-selected-bg);
  }

  .structural-panel :global(.result) {
    display: flex;
    justify-content: space-between;
    gap: var(--kq-space-2);
    width: 100%;
    padding: 7px;
    border: 1px solid transparent;
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface-sunken);
    color: inherit;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .structural-panel :global(.result:hover:not(:disabled)) {
    border-color: var(--kq-border-strong);
  }

  .structural-panel :global(.result[aria-pressed="true"]) {
    border-color: var(--kq-selected-border);
    background: var(--kq-selected-bg);
  }

  .structural-panel :global(.size) {
    flex: none;
    font-weight: 650;
  }

  .structural-panel :global(.result-expansion) {
    display: grid;
    gap: 6px;
    min-width: 0;
    padding: 4px 4px 2px;
    overflow-wrap: anywhere;
  }

  .structural-panel :global(.result-expansion ul),
  .structural-panel :global(.dominating-explanation ul),
  .structural-panel :global(.membership-diagnosis-result ul),
  .structural-panel :global(.separator-side ul),
  .structural-panel :global(.community-constraint-diagnosis ul),
  .structural-panel :global(.community-constraint-diagnosis ol) {
    max-height: 160px;
    margin: 0;
    overflow: auto;
    padding-left: 22px;
  }

  .structural-panel :global(.path-minimality-explanation ol),
  .structural-panel :global(.kcore-peeling ol),
  .structural-panel :global(.path-edge-witnesses) {
    max-height: 220px;
    margin: 0;
    overflow: auto;
    padding-left: 24px;
    overflow-wrap: anywhere;
  }

  .structural-panel :global(.path-edge-witnesses) {
    color: var(--kq-ink-muted);
  }

  .structural-panel :global(.separator-side),
  .structural-panel :global(.membership-diagnosis-result),
  .structural-panel :global(.community-topology-result),
  .structural-panel :global(.community-constraint-diagnosis-item) {
    display: grid;
    gap: 6px;
    min-width: 0;
  }

  .structural-panel :global(.separator-side p) {
    margin: 0;
  }

  /* Each suspended rule is a bordered button: a bullet beside the card only adds noise. */
  .structural-panel :global(.community-constraint-diagnosis-item > ul) {
    display: grid;
    gap: 6px;
    padding-left: 0;
    list-style: none;
  }

  .structural-panel :global(.community-constraint-diagnosis-item) {
    padding: var(--kq-space-2);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface-sunken);
  }

  .structural-panel :global(.result-expansion button),
  .structural-panel :global(.go-further-item button),
  .structural-panel :global(.dominating-explanation button),
  .structural-panel :global(.path-minimality-explanation button),
  .structural-panel :global(.kcore-peeling button),
  .structural-panel :global(.community-constraint-diagnosis button) {
    justify-self: start;
    max-width: 100%;
    text-align: left;
  }

  .structural-panel :global(.kcore-peeling li > button[aria-pressed="true"]),
  .structural-panel :global(.go-further-item button[aria-pressed="true"]),
  .structural-panel :global(.result-expansion button[aria-pressed="true"]) {
    border-color: var(--kq-selected-border);
    background: var(--kq-selected-bg);
  }

  .structural-panel :global(.selected-edit-list) {
    display: grid;
    gap: 4px;
    max-height: 180px;
    overflow: auto;
    overflow-wrap: anywhere;
  }

  .structural-panel :global(.kcore-supporting-pair-list) {
    display: grid;
    gap: 4px;
    max-height: 180px;
    overflow: auto;
    overflow-wrap: anywhere;
  }

  .structural-panel :global(.community-attribute-bounds) {
    display: grid;
    gap: 3px;
    max-height: 150px;
    overflow: auto;
    overflow-wrap: anywhere;
  }

  .structural-panel :global(.selected-edit-item),
  .structural-panel :global(.kcore-supporting-pair) {
    min-width: 0;
    padding: 2px 0;
  }

  .structural-panel :global(.community-pair-controls) {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
    align-items: end;
    gap: var(--kq-space-2);
    min-width: 0;
  }

  .structural-panel :global(.community-pair-controls label),
  .structural-panel :global(.community-stability-node) {
    display: grid;
    grid-template-columns: 1fr;
    gap: 4px;
    min-width: 0;
  }

  .structural-panel :global(.community-partition) {
    display: grid;
    gap: 6px;
    padding: var(--kq-space-2);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface-sunken);
  }

  .structural-panel :global(.community-node-list) {
    display: grid;
    gap: 3px;
    margin-top: 5px;
    overflow-wrap: anywhere;
  }

  .structural-panel :global(.scenario-status),
  .structural-panel :global(.scenario-summary) {
    display: block;
    padding: 6px 8px;
    border-radius: var(--kq-radius-sm);
    background: var(--kq-status-info-bg);
  }

  .structural-panel :global(.scenario-list),
  .structural-panel :global(.scenario-memberships) {
    display: grid;
    gap: 5px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .structural-panel :global(.scenario-row),
  .structural-panel :global(.scenario-memberships button) {
    display: grid;
    gap: 2px;
    width: 100%;
    box-sizing: border-box;
    padding: 6px;
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: inherit;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .structural-panel :global(.scenario-memberships button.stable) {
    border-color: var(--kq-status-success);
    background: var(--kq-status-success-bg);
  }

  .structural-panel :global(.scenario-semantics) {
    color: var(--kq-ink-muted);
    overflow-wrap: anywhere;
  }

  .structural-panel :global(.result-evidence),
  .structural-panel :global(.membership-witness),
  .structural-panel :global(.scenario-membership-evidence),
  .structural-panel :global(.scenario-source-evidence) {
    min-width: 0;
    color: var(--kq-ink-muted);
    font-size: var(--kq-text-sm);
  }

  .structural-panel :global(.result-evidence summary),
  .structural-panel :global(.membership-witness summary),
  .structural-panel :global(.scenario-membership-evidence summary),
  .structural-panel :global(.scenario-source-evidence summary),
  .structural-panel :global(.community-pair-score-details summary),
  .structural-panel :global(.community-topology-result details summary),
  .structural-panel :global(.path-minimality-explanation details summary),
  .structural-panel :global(.community-constraint-diagnosis details summary) {
    width: fit-content;
    cursor: pointer;
    font-weight: 600;
  }

  .structural-panel :global(.community-pair-score-details p),
  .structural-panel :global(.community-topology-result details p) {
    margin: 4px 0 0;
  }

  .structural-panel :global(.empty) {
    margin: 0;
    color: var(--kq-ink-muted);
  }

  .structural-panel :global(.empty-next-step) {
    display: block;
    color: var(--kq-ink);
    line-height: 1.4;
  }

  @media (max-width: 1280px) {
    .structural-panel {
      right: 12px;
      width: min(var(--solver-width), calc(100vw - 24px));
      top: calc(var(--toolbar-top) + var(--toolbar-height, 180px) + 10px);
      max-height: calc(100vh - var(--toolbar-height, 180px) - var(--toolbar-top) - 20px - var(--mobile-status-reserve, 48px));
    }
  }

  @media (max-width: 360px) {
    .analysis-task-label {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
