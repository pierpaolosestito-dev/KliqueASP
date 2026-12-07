<script lang="ts">
  import type { GraphViewFilterSnapshot } from "../graph/graphViewFilters.ts";
  import { createEventDispatcher } from "svelte";
  import { formatItalianNumber } from "../graph/formatItalianNumber.ts";
  import { displayNodeResultLabel } from "../graph/nodeResultLabel.ts";
  import { csvCell, downloadCsvText } from "../csvExport";
  import AnalysisErrorMessage from "./AnalysisErrorMessage.svelte";
  import AnalysisCompletionStatus from "./AnalysisCompletionStatus.svelte";
  import StructuralCompletionCounterfactualPanel from "./StructuralCompletionCounterfactualPanel.svelte";
  import CounterfactualConfigHint from "./CounterfactualConfigHint.svelte";
  import TypedPathCounterfactualPanel from "./TypedPathCounterfactualPanel.svelte";
  import { buildCompactKCoreWitnessCsv, buildDominatingSetInfeasibilityCsv, buildDominatingSetWitnessCsv, buildKCoreWitnessCsv, buildKPlexMaximumMembershipDiagnosisCsv, buildKPlexWitnessCsv, buildMinimumHopPathMinimalityCsv, buildModularityCertificateCsv, buildProvenanceScenarioDominatingSetInfeasibilityCsv, buildSeparatorCertificateCsv, buildTypedPathTemporalNoRouteCsv } from "../graph/structuralCsvExport.ts";
  import { buildCommunityCoassignmentCsv, buildCommunityPairMembershipCsv, getCommunityPairObjectiveLosses, summarizeCommunityCoassignment, type CommunityCoassignmentSummary, type CommunityPairOptimumMembership } from "../graph/communityOptimumStability.ts";
  import {
    describeCommunityPairActionBlocker,
    describeCommunityCountBlocker,
    describeDirectedKCoreModeBlocker,
    describeKPlexMembershipBlocker,
    describeStructuralEndpointBlocker,
    describeStructuralParameterBlocker,
    describeTypedPathStepAdditionBlocker
  } from "../graph/analysisReadiness.ts";
  import { buildCommunityConstraintDiagnosisCsv, type CommunityConstraintDiagnosis, type CommunityConstraintRelaxationSpec } from "../graph/communityConstraintDiagnosis.ts";
  import { buildCommunityTopologyCounterfactualCsv, type CommunityTopologyCounterfactualResult, type CommunityTopologyEdgeEdit } from "../graph/communityTopologyCounterfactual.ts";
  import {
    summarizeMaximumKPlexMembershipAcrossOptima,
    type KPlexMaximumMembershipDiagnosis,
    type KPlexMaximumMembershipOptimaSummary
  } from "../graph/kplexMembershipDiagnosis.ts";
  import { describeKPlexMissingTieAllowance } from "../graph/kplexMissingTieSummary.ts";
  import { describeNonAdjacencyScope } from "../graph/nonAdjacencyScope.ts";
  import {
    MAX_KPLEX_MEMBERSHIP_COUNTERFACTUAL_CANDIDATES,
    buildKPlexMaximumMembershipCounterfactualCsv,
    type KPlexMaximumMembershipCounterfactualSearchOutcome
  } from "../graph/kplexMembershipCounterfactual.ts";
  import SolverDiagnosticsDetails from "./SolverDiagnosticsDetails.svelte";
  import GraphFilterSummary from "./GraphFilterSummary.svelte";
  import ResultListPager from "./ResultListPager.svelte";
  import ProgressiveList from "./ProgressiveList.svelte";
  import SearchableNodeSelect from "./SearchableNodeSelect.svelte";
  import AnalysisProjectionScopeSummary from "./AnalysisProjectionScopeSummary.svelte";
  import { DEFAULT_ANALYSIS_PROJECTION_SCOPE, type AnalysisProjectionScope } from "../graph/analysisProjectionScope.ts";
  import { getOwnRecordValue } from "../graph/recordUtils";
  import { getGraphTaskContract, getTaskEnumerationDescription } from "../graph/graphTaskContracts";
  import { buildGraph2DTemporalNoRouteDiagnosticSummary } from "../graph/graph2DAnalysisOutcome.ts";
  import { getStructuralTaskQuestion } from "../graph/structuralTaskQuestion.ts";
  import { getStructuralResultPressedState } from "../graph/structuralResultSelection";
  import {
    buildProvenanceScenarioComponentsCsv,
    buildProvenanceScenarioDominatingSetCsv,
    buildProvenanceScenarioKCoreCsv,
    buildProvenanceScenarioKPlexCsv,
    type ProvenanceScenarioComponentComparison,
    type ProvenanceScenarioComponentTask,
    type ProvenanceScenarioDominatingSetComparison,
    type ProvenanceScenarioKCoreComparison,
    type ProvenanceScenarioKPlexComparison
  } from "../graph/provenanceScenarioAnalysis";
  import type { ClingoInvocationStats, ClingoInvocationTiming, WorkerWasmMemoryStats } from "../workerDiagnostics";
import type { BoundedPathNoRouteCertificate, DirectedKCoreMode, DominatingSetCoverageWitness, KPlexCompletionProposal, KPlexCompletionWhyNot, KCoreCompletionWhyNot, KCoreMembershipCompletionWhyNot, KCoreMembershipCompletionProposal, StructuralEdgeCompletionProposal, KCorePeelingCertificate, KCoreSupportingPair, MinimumHopPathMinimalityCertificate, ModularityPartition, StructuralTask, TypedPathNoRouteCertificate, TypedPathTemporalNoRouteCertificate, TypedPathCounterfactualProposal, TypedPathCounterfactualWhyNot, TypedPathTemporalSemantics } from "../graph/structuralTasks";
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
  const communityPartitionPageSize = 20;
  let visibleCommunityPartitionLimit = communityPartitionPageSize;
  let visiblePartitionCommunityLimits: Record<number, number> = {};
  let visiblePartitionContributionLimits: Record<number, number> = {};
  let visibleCommunityContributionEdgeLimits: Record<string, number> = {};
  let expandedCommunityKey: string | null = null;
  let previousCommunityPartitions = communityPartitions;
  $: if (communityPartitions !== previousCommunityPartitions) {
    previousCommunityPartitions = communityPartitions;
    visibleCommunityPartitionLimit = communityPartitionPageSize;
    visiblePartitionCommunityLimits = {};
    visiblePartitionContributionLimits = {};
    visibleCommunityContributionEdgeLimits = {};
    expandedCommunityKey = null;
  }
  $: visibleCommunityPartitions = communityPartitions.slice(0, visibleCommunityPartitionLimit);

  function communityKey(partitionIndex: number, communityIndex: number): string {
    return `${partitionIndex}:${communityIndex}`;
  }

  function communityDetailsOpen(partitionIndex: number, communityIndex: number): boolean {
    return expandedCommunityKey === communityKey(partitionIndex, communityIndex);
  }

  function setCommunityDetailsOpen(partitionIndex: number, communityIndex: number, open: boolean) {
    const key = communityKey(partitionIndex, communityIndex);
    if (open) expandedCommunityKey = key;
    else if (expandedCommunityKey === key) expandedCommunityKey = null;
  }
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
  const resultSetPageSize = 50;
  let visibleResultSetLimit = resultSetPageSize;
  let previousResultSets = resultSets;
  $: if (resultSets !== previousResultSets) {
    previousResultSets = resultSets;
    visibleResultSetLimit = resultSetPageSize;
  }
  $: visibleResultSets = resultSets.slice(0, visibleResultSetLimit);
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
  let kPlexMembershipAcrossOptima: KPlexMaximumMembershipOptimaSummary | null = null;
  let kPlexMembershipAcrossOptimaError = "";
  let kPlexMembershipEnumerationConflict = false;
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
  const certificatePageSize = 50;
  let kCoreProfileLevels: Array<{ coreNumber: number; nodeIds: string[] }> = [];
  let visibleKCoreProfileLevelLimit = certificatePageSize;
  let previousKCoreProfileLevels = kCoreProfileLevels;
  let visibleMembershipMissingPairLimit = certificatePageSize;
  let visibleSelectedKplexMissingPairLimit = certificatePageSize;
  let visibleMaximalityCandidateLimit = certificatePageSize;
  let visibleSeparatorReachableLimit = certificatePageSize;
  let visibleUncoverableTargetLimit = certificatePageSize;
  let visibleSelectedKcorePairLimit = certificatePageSize;
  let visibleSelectedKcorePeelingLimit = certificatePageSize;
  let visibleEmptyKcorePeelingLimit = certificatePageSize;
  let visibleDominatingTargetCoverageLimit = certificatePageSize;
  let visibleDominatingSupportRecordLimits: Record<string, number> = {};
  let visibleKcoreSupportRecordLimits: Record<string, number> = {};
  let visibleKCoreProfileLimits: Record<string, number> = {};
  let previousKCoreNumbers = kCoreNumbers;
  let previousSelectedKcoreNodePairs: KCoreSupportingPair[] = [];
  let previousSelectedKcorePeeling: KCorePeelingCertificate[] = [];
  let previousEmptyKcorePeeling: KCorePeelingCertificate[] = [];
  let previousSelectedKcoreNodeId = "";
  let previousMembershipMissingPairs = kPlexMembershipDiagnosis?.missingPairs;
  let previousSelectedKplexMissingPairs: Array<[string, string]> = [];
  let previousSelectedKplexMaximality: MaximalKPlexWitnessExplanation | undefined;
  let previousSelectedSeparatorReachable: string[] = [];
  let previousUncoverableTargetIds = dominatingSetUncoverableTargetNodeIds;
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
  const scenarioSummaryPageSize = 20;
  const scenarioMembershipPageSize = 100;
  let visibleKCoreScenarioLimit = scenarioSummaryPageSize;
  let visibleKPlexScenarioLimit = scenarioSummaryPageSize;
  let visibleComponentScenarioLimit = scenarioSummaryPageSize;
  let visibleDominatingScenarioLimit = scenarioSummaryPageSize;
  let visibleKCoreMembershipLimit = scenarioMembershipPageSize;
  let visibleKPlexMembershipLimit = scenarioMembershipPageSize;
  let visibleComponentMembershipLimit = scenarioMembershipPageSize;
  let visibleDominatingMembershipLimit = scenarioMembershipPageSize;
  let previousKCoreComparison = provenanceKCoreComparison;
  let previousKPlexComparison = provenanceKPlexComparison;
  let previousComponentComparison = provenanceComponentComparison;
  let previousDominatingComparison = provenanceDominatingSetComparison;
  $: if (provenanceKCoreComparison !== previousKCoreComparison) {
    previousKCoreComparison = provenanceKCoreComparison;
    visibleKCoreScenarioLimit = scenarioSummaryPageSize;
    visibleKCoreMembershipLimit = scenarioMembershipPageSize;
  }
  $: if (provenanceKPlexComparison !== previousKPlexComparison) {
    previousKPlexComparison = provenanceKPlexComparison;
    visibleKPlexScenarioLimit = scenarioSummaryPageSize;
    visibleKPlexMembershipLimit = scenarioMembershipPageSize;
  }
  $: if (provenanceComponentComparison !== previousComponentComparison) {
    previousComponentComparison = provenanceComponentComparison;
    visibleComponentScenarioLimit = scenarioSummaryPageSize;
    visibleComponentMembershipLimit = scenarioMembershipPageSize;
  }
  $: if (provenanceDominatingSetComparison !== previousDominatingComparison) {
    previousDominatingComparison = provenanceDominatingSetComparison;
    visibleDominatingScenarioLimit = scenarioSummaryPageSize;
    visibleDominatingMembershipLimit = scenarioMembershipPageSize;
  }
  $: visibleProvenanceKCoreScenarios = provenanceKCoreComparison?.scenarios.slice(0, visibleKCoreScenarioLimit) ?? [];
  $: visibleProvenanceKPlexScenarios = provenanceKPlexComparison?.scenarios.slice(0, visibleKPlexScenarioLimit) ?? [];
  $: visibleProvenanceComponentScenarios = provenanceComponentComparison?.scenarios.slice(0, visibleComponentScenarioLimit) ?? [];
  $: visibleProvenanceDominatingScenarios = provenanceDominatingSetComparison?.scenarios.slice(0, visibleDominatingScenarioLimit) ?? [];
  $: visibleProvenanceKCoreMemberships = provenanceKCoreComparison?.memberships.slice(0, visibleKCoreMembershipLimit) ?? [];
  $: visibleProvenanceKPlexMemberships = provenanceKPlexComparison?.memberships.slice(0, visibleKPlexMembershipLimit) ?? [];
  $: visibleProvenanceComponentMemberships = provenanceComponentComparison?.memberships.slice(0, visibleComponentMembershipLimit) ?? [];
  $: visibleProvenanceDominatingMemberships = provenanceDominatingSetComparison?.memberships.slice(0, visibleDominatingMembershipLimit) ?? [];
  $: provenanceKCoreBraveOnlyCount = provenanceKCoreComparison?.memberships.filter(
    (membership) => membership.scenarioSupportCount > 0 && !membership.stableAcrossEveryScenario
  ).length ?? 0;
  $: provenanceKCoreNotBraveCount = provenanceKCoreComparison?.memberships.filter(
    (membership) => membership.scenarioSupportCount === 0
  ).length ?? 0;
  $: provenanceKPlexBraveOnlyCount = provenanceKPlexComparison?.memberships.filter(
    (membership) => membership.optimalAnswerSetCount > 0 && !membership.stableAcrossEveryOptimalAnswerSet
  ).length ?? 0;
  $: provenanceKPlexNotBraveCount = provenanceKPlexComparison?.memberships.filter(
    (membership) => membership.optimalAnswerSetCount === 0
  ).length ?? 0;
  $: provenanceDominatingSetBraveOnlyCount = provenanceDominatingSetComparison?.memberships.filter(
    (membership) => membership.selectedMinimumSetCount > 0 && !membership.selectedInEveryScenarioMinimumSet
  ).length ?? 0;
  $: provenanceDominatingSetNotBraveCount = provenanceDominatingSetComparison?.memberships.filter(
    (membership) => membership.selectedMinimumSetCount === 0
  ).length ?? 0;
  $: provenanceComponentBraveOnlyCount = provenanceComponentComparison?.memberships.filter(
    (membership) => membership.sameComponentScenarioCount > 0 && !membership.sameComponentInEveryDeclaredScenario
  ).length ?? 0;
  $: provenanceComponentNotBraveCount = provenanceComponentComparison?.memberships.filter(
    (membership) => membership.sameComponentScenarioCount === 0 && membership.comparableScenarioCount > 0
  ).length ?? 0;
  $: provenanceComponentUndefinedCount = provenanceComponentComparison?.memberships.filter(
    (membership) => membership.comparableScenarioCount === 0
  ).length ?? 0;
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
  let visibleScenarioUncoverableTargetLimit = certificatePageSize;
  let previousScenarioWhyNot = provenanceDominatingSetScenarioWhyNot;
  $: if (provenanceDominatingSetScenarioWhyNot !== previousScenarioWhyNot) {
    previousScenarioWhyNot = provenanceDominatingSetScenarioWhyNot;
    visibleScenarioUncoverableTargetLimit = certificatePageSize;
  }
  $: visibleScenarioUncoverableTargetIds = provenanceDominatingSetScenarioWhyNot?.uncoverableTargetNodeIds
    .slice(0, visibleScenarioUncoverableTargetLimit) ?? [];

  let selectedKplexSignature = "";
  let kPlexCompletionTargetS = 1;
  let kCoreCompletionTarget = 3;
  let kCoreCompletionEnumerateAllOptima = false;
  let kCoreMembershipCompletionTarget = Number(parameter);
  let kCoreMembershipTargetNodeId = "";
  let selectedKcoreSignature = "";
  let selectedKcoreNodeId = "";
  let selectedDominatingSignature = "";
  let selectedDominatingTargetId = "";
  let selectedSeparatorSignature = "";
  let selectedCommunityStabilityNodeId = "";
  let selectedCommunityPairLeftNodeId = "";
  let selectedCommunityPairRightNodeId = "";
  let selectedCommunityTopologyTarget: "always" | "sometimes" | "never" = "always";
  let communityStabilityError = "";
  let communityPairAnalysisRunning = false;
  let communityPairAnalysisDescriptionIds: string | undefined;
  let kPlexMembershipAnalysisRunning = false;
  let communityCoassignmentSummary: CommunityCoassignmentSummary | null = null;
  let communityCoassignmentVisibleLimit = 50;
  let previousCommunityCoassignmentSummary: CommunityCoassignmentSummary | null = null;
  const communityDiagnosisPageSize = 20;
  let visibleCommunityDiagnosisLimit = communityDiagnosisPageSize;
  let visibleRelaxedConstraintLimits: Record<number, number> = {};
  let visibleDiagnosisPartitionLimits: Record<number, number> = {};
  let previousCommunityConstraintDiagnoses = communityConstraintDiagnoses;
  let previousKCoreSourceParameter = Number(parameter);
  let previousKCoreMembershipSourceParameter = Number(parameter);
  let previousKCoreMembershipCandidateDomain = "";

  $: communityPairAnalysisRunning = communityPairMembershipRunning || communityTopologyCounterfactualRunning;
  $: communityPairAnalysisDescriptionIds = [
    running ? "analysis-in-progress-status" : "",
    communityPairMembershipRunning ? "community-pair-membership-in-progress" : "",
    communityTopologyCounterfactualRunning ? "community-topology-counterfactual-in-progress" : ""
  ].filter(Boolean).join(" ") || undefined;
  $: kPlexMembershipAnalysisRunning = kPlexMembershipDiagnosisRunning || kPlexMembershipCounterfactualRunning;
  $: kPlexMembershipAnalysisDescriptionIds = [
    running ? "analysis-in-progress-status" : "",
    kPlexMembershipDiagnosisRunning ? "kplex-membership-diagnosis-in-progress" : "",
    kPlexMembershipCounterfactualRunning ? "kplex-membership-counterfactual-in-progress" : ""
  ].filter(Boolean).join(" ") || undefined;

  $: if (componentScenarioTargetNodeId &&
    !componentScenarioNodes.some((node) => node.id === componentScenarioTargetNodeId)) {
    componentScenarioTargetNodeId = "";
  }

  const dispatch = createEventDispatcher();
  let pendingScenarioComparison: "kCore" | "kPlex" | "components" | "dominatingSet" | null = null;
  $: if (!running && pendingScenarioComparison !== null) pendingScenarioComparison = null;
  $: if (task === "kCore" && Number.isSafeInteger(Number(parameter)) &&
    Number(parameter) !== previousKCoreSourceParameter) {
    previousKCoreSourceParameter = Number(parameter);
    kCoreCompletionTarget = Number(parameter) + 1;
  }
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

  function countForm(count: number, singular: string, plural: string): string {
    return count === 1 ? singular : plural;
  }

  $: selectedGroupAppliesToTask = task !== "minimumEdgeSeparator" && task !== "minimumCostEdgeSeparator";

  function edgeProvenanceEntries(edgeIds: string[]) {
    return edgeIds.flatMap((edgeId) => {
      const identity = edgeSourceIdentityById[edgeId];
      const label = identity?.sourceId ?? (identity?.generatedRecordKey
        ? `chiave locale generata: ${identity.generatedRecordKey}`
        : sourceIdByEdgeId[edgeId] ?? edgeId);
      const sourceId = identity?.sourceId ?? sourceIdByEdgeId[edgeId];
      const references = sourceId
        ? getOwnRecordValue<string[]>(edgeProvenanceReferencesBySourceId, sourceId) ?? []
        : [];
      if (references.length > 0) return references.map((provenance) => ({ edgeId, label, provenance }));
      const formattedProvenance = edgeProvenanceById[edgeId];
      return formattedProvenance ? [{ edgeId, label, provenance: formattedProvenance }] : [];
    });
  }

  function edgeProvenanceSummary(edgeIds: string[]): string {
    return edgeIds.flatMap((edgeId) => {
      const provenance = edgeProvenanceById[edgeId];
      const identity = edgeSourceIdentityById[edgeId];
      const label = identity?.sourceId ?? (identity?.generatedRecordKey
        ? `chiave locale generata: ${identity.generatedRecordKey}`
        : sourceIdByEdgeId[edgeId] ?? edgeId);
      return provenance ? [`${label}: ${provenance}`] : [];
    }).join(" | ");
  }

  function structuredEdgeEvidence(edgeIds: string[]) {
    return edgeIds.map((edgeId) => {
      const identity = edgeSourceIdentityById[edgeId];
      const sourceId = identity?.sourceId ?? sourceIdByEdgeId[edgeId] ?? edgeId;
      const generatedRecordKey = identity?.generatedRecordKey;
      return generatedRecordKey
        ? { generated_record_key: generatedRecordKey, provenance_references: [] }
        : identity?.legacyEndpointPair
          ? { legacy_endpoint_pair: identity.legacyEndpointPair.map((nodeId) => sourceIdByNodeId[nodeId] ?? nodeId), provenance_references: [] }
        : { edge_id: sourceId, provenance_references: getOwnRecordValue<string[]>(edgeProvenanceReferencesBySourceId, sourceId) ?? [] };
    });
  }

  function structuredEdgeId(edgeId: string): string | undefined {
    const identity = edgeSourceIdentityById[edgeId];
    if (identity?.legacyEndpointPair) return undefined;
    return identity?.sourceId ?? identity?.generatedRecordKey ?? sourceIdByEdgeId[edgeId] ?? edgeId;
  }

  function structuredEdgeIds(edgeIds: string[]): string[] {
    return edgeIds.flatMap((edgeId) => {
      const id = structuredEdgeId(edgeId);
      return id === undefined ? [] : [id];
    });
  }

  function edgeRecordDescription(record: { edgeIdentity: string; edgeId?: string; edgeIdGenerated: boolean }): string {
    const label = record.edgeId
      ? `${record.edgeIdGenerated ? "chiave locale" : "ID sorgente"} ${record.edgeId}`
      : sourceIdByEdgeId[record.edgeIdentity] ?? "estremi legacy";
    const provenance = edgeProvenanceById[record.edgeIdentity];
    return provenance ? `${label} (declared source: ${provenance})` : label;
  }

  function kcoreSupportPairKey(pair: KCoreSupportingPair): string {
    return `${pair.sourceNodeId}\u0000${pair.targetNodeId}`;
  }

  function visibleKcoreSupportRecords(pair: KCoreSupportingPair) {
    return pair.supportingRecords.slice(0, visibleKcoreSupportRecordLimits[kcoreSupportPairKey(pair)] ?? certificatePageSize);
  }

  function showMoreKcoreSupportRecords(pair: KCoreSupportingPair) {
    const key = kcoreSupportPairKey(pair);
    visibleKcoreSupportRecordLimits = {
      ...visibleKcoreSupportRecordLimits,
      [key]: (visibleKcoreSupportRecordLimits[key] ?? certificatePageSize) + certificatePageSize
    };
  }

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

  $: taskLabel = task === "kPlex"
    ? "maximum k-plex"
    : task === "maximalKPlex"
      ? "inclusion-maximal k-plexes"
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
                ? "modular communities"
                : task === "typedPath"
                  ? "typed-sequence path"
                : "shortest path";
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
    : kCoreMode === "in"
      ? "predecessori"
      : kCoreMode === "out"
        ? "successori"
        : kCoreMode === "mutual"
          ? "mutual neighbors"
          : "neighbors";
  $: kCoreNeighborSingularLabel = !directedGraph
    ? "neighbor"
    : kCoreMode === "in"
      ? "predecessore"
      : kCoreMode === "out"
        ? "successore"
        : kCoreMode === "mutual"
          ? "mutual neighbor"
          : "neighbor";
  $: emptyKcorePeeling = kCorePeelingBySet[""] ?? [];
  $: if (emptyKcorePeeling !== previousEmptyKcorePeeling) {
    previousEmptyKcorePeeling = emptyKcorePeeling;
    visibleEmptyKcorePeelingLimit = certificatePageSize;
  }
  $: visibleEmptyKcorePeeling = emptyKcorePeeling.slice(0, visibleEmptyKcorePeelingLimit);
  $: kCoreProfileLevels = Object.entries(kCoreNumbers ?? {}).reduce<Array<{ coreNumber: number; nodeIds: string[] }>>(
    (levels, [nodeId, coreNumber]) => {
      let level = levels.find((item) => item.coreNumber === coreNumber);
      if (!level) {
        level = { coreNumber, nodeIds: [] };
        levels.push(level);
      }
      level.nodeIds.push(nodeId);
      return levels;
    },
    []
  ).sort((left, right) => left.coreNumber - right.coreNumber);
  $: if (kCoreProfileLevels !== previousKCoreProfileLevels) {
    previousKCoreProfileLevels = kCoreProfileLevels;
    visibleKCoreProfileLevelLimit = certificatePageSize;
  }
  $: visibleKCoreProfileLevels = kCoreProfileLevels.slice(0, visibleKCoreProfileLevelLimit);
  $: if (kCoreNumbers !== previousKCoreNumbers) {
    previousKCoreNumbers = kCoreNumbers;
    visibleKCoreProfileLimits = {};
  }
  $: visibleKCoreProfileNodesByNumber = Object.fromEntries(kCoreProfileLevels.map((level) => [
    level.coreNumber,
    level.nodeIds.slice(0, visibleKCoreProfileLimits[String(level.coreNumber)] ?? certificatePageSize)
  ]));
  $: parameterizedTask = task === "kPlex" || task === "maximalKPlex" || task === "kCore" || task === "path";
  $: parameterBlocker = describeStructuralParameterBlocker({ task, parameter });
  $: kPlexMembershipBlocker = describeKPlexMembershipBlocker({
    maximumAvailable: resultSets.length > 0,
    targetNodeId: kPlexMembershipTargetNodeId
  });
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
  $: structuralTaskSelectionDescriptionIds = [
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
  $: resultSize = resultSets[0]?.length ?? 0;
  $: if (task === "kPlex" && resultSets.length > 0 &&
    !kPlexMembershipNodes.some((node) => node.id === kPlexMembershipTargetNodeId)) {
    kPlexMembershipTargetNodeId = kPlexMembershipNodes[0]?.id ?? "";
  }
  $: {
    kPlexMembershipAcrossOptima = null;
    kPlexMembershipAcrossOptimaError = "";
    if (task === "kPlex" && enumerateAllOptima && resultSets.length > 0) {
      try {
        kPlexMembershipAcrossOptima = summarizeMaximumKPlexMembershipAcrossOptima(
          kPlexMembershipTargetNodeId,
          resultSets,
          {
            candidateNodeIds: kPlexMembershipNodes.map((node) => node.id),
            globalMaximumSize: resultSets[0]?.length ?? 0
          }
        );
      } catch (error) {
        kPlexMembershipAcrossOptimaError = error instanceof Error
          ? error.message
          : "The enumeration of maximum k-plexes cannot be verified.";
      }
    }
    kPlexMembershipEnumerationConflict = Boolean(
      kPlexMembershipDiagnosis && kPlexMembershipAcrossOptima &&
      (kPlexMembershipDiagnosis.outcome === "included-in-maximum") !==
        (kPlexMembershipAcrossOptima.targetOptimalKplexes > 0)
    );
  }
  $: communityStabilityNodeIds = [...new Set(communityPartitions.flatMap((partition) => partition.communities.flat()))]
    .sort((left, right) => left.localeCompare(right));
  $: communityPairMembershipBlocker = describeCommunityPairActionBlocker({
    analysisAvailable: communityPairMembershipEnabled,
    action: "membership",
    leftNodeId: selectedCommunityPairLeftNodeId,
    rightNodeId: selectedCommunityPairRightNodeId
  });
  $: communityTopologyCounterfactualBlocker = describeCommunityPairActionBlocker({
    analysisAvailable: communityTopologyCounterfactualEnabled,
    action: "topologyCounterfactual",
    leftNodeId: selectedCommunityPairLeftNodeId,
    rightNodeId: selectedCommunityPairRightNodeId
  });
  $: communityPairObjectiveLosses = communityPairMembershipResult
    ? getCommunityPairObjectiveLosses(communityPairMembershipResult)
    : null;
  $: if (communityStabilityNodeIds.length > 0 && !communityStabilityNodeIds.includes(selectedCommunityStabilityNodeId)) {
    selectedCommunityStabilityNodeId = communityStabilityNodeIds[0];
  }
  $: if (communityStabilityNodeIds.length > 0 && !communityStabilityNodeIds.includes(selectedCommunityPairLeftNodeId)) {
    selectedCommunityPairLeftNodeId = communityStabilityNodeIds[0];
  }
  $: if (communityStabilityNodeIds.length > 1 &&
    (!communityStabilityNodeIds.includes(selectedCommunityPairRightNodeId) ||
      selectedCommunityPairRightNodeId === selectedCommunityPairLeftNodeId)) {
    selectedCommunityPairRightNodeId = communityStabilityNodeIds.find((nodeId) => nodeId !== selectedCommunityPairLeftNodeId) ?? "";
  }
  $: {
    communityStabilityError = "";
    communityCoassignmentSummary = null;
    if (task === "communities" && enumerateAllOptima && communityPartitions.length > 0 && selectedCommunityStabilityNodeId) {
      try {
        communityCoassignmentSummary = summarizeCommunityCoassignment(communityPartitions, selectedCommunityStabilityNodeId);
      } catch (error) {
        communityStabilityError = error instanceof Error ? error.message : "Unable to compute the co-membership summary.";
      }
    }
  }
  $: if (communityCoassignmentSummary !== previousCommunityCoassignmentSummary) {
    previousCommunityCoassignmentSummary = communityCoassignmentSummary;
    communityCoassignmentVisibleLimit = 50;
  }
  $: communityCoassignmentEntries = {
    always: communityCoassignmentSummary?.entries.filter((entry) => entry.relation === "always") ?? [],
    sometimes: communityCoassignmentSummary?.entries.filter((entry) => entry.relation === "sometimes") ?? [],
    never: communityCoassignmentSummary?.entries.filter((entry) => entry.relation === "never") ?? []
  };
  $: visibleCommunityCoassignmentEntries = {
    always: communityCoassignmentEntries.always.slice(0, communityCoassignmentVisibleLimit),
    sometimes: communityCoassignmentEntries.sometimes.slice(0, communityCoassignmentVisibleLimit),
    never: communityCoassignmentEntries.never.slice(0, communityCoassignmentVisibleLimit)
  };
  $: if (communityConstraintDiagnoses !== previousCommunityConstraintDiagnoses) {
    previousCommunityConstraintDiagnoses = communityConstraintDiagnoses;
    visibleCommunityDiagnosisLimit = communityDiagnosisPageSize;
    visibleRelaxedConstraintLimits = {};
    visibleDiagnosisPartitionLimits = {};
  }
  $: visibleCommunityConstraintDiagnoses = communityConstraintDiagnoses.slice(0, visibleCommunityDiagnosisLimit);
  $: selectedKplexMissingPairs = kPlexMissingPairsBySet[selectedKplexSignature] ?? [];
  $: if (selectedKplexMissingPairs !== previousSelectedKplexMissingPairs) {
    previousSelectedKplexMissingPairs = selectedKplexMissingPairs;
    visibleSelectedKplexMissingPairLimit = certificatePageSize;
  }
  $: visibleSelectedKplexMissingPairs = selectedKplexMissingPairs.slice(0, visibleSelectedKplexMissingPairLimit);
  $: selectedKplexMaximality = kPlexMaximalityBySet[selectedKplexSignature];
  $: if (selectedKplexMaximality !== previousSelectedKplexMaximality) {
    previousSelectedKplexMaximality = selectedKplexMaximality;
    visibleMaximalityCandidateLimit = certificatePageSize;
  }
  $: visibleMaximalityCandidateIds = selectedKplexMaximality?.candidateNodeIds.slice(0, visibleMaximalityCandidateLimit) ?? [];
  $: selectedKcoreSupportPairs = kCoreSupportBySet[selectedKcoreSignature] ?? [];
  $: selectedKcorePeeling = kCorePeelingBySet[selectedKcoreSignature] ?? [];
  $: if (selectedKcorePeeling !== previousSelectedKcorePeeling) {
    previousSelectedKcorePeeling = selectedKcorePeeling;
    visibleSelectedKcorePeelingLimit = certificatePageSize;
  }
  $: visibleSelectedKcorePeeling = selectedKcorePeeling.slice(0, visibleSelectedKcorePeelingLimit);
  $: selectedKcoreNodePairs = selectedKcoreSupportPairs.filter((pair) =>
    directedGraph && kCoreMode !== ""
      ? pair.sourceNodeId === selectedKcoreNodeId
      : pair.sourceNodeId === selectedKcoreNodeId || pair.targetNodeId === selectedKcoreNodeId
  );
  $: if (selectedKcoreNodePairs !== previousSelectedKcoreNodePairs || selectedKcoreNodeId !== previousSelectedKcoreNodeId) {
    previousSelectedKcoreNodePairs = selectedKcoreNodePairs;
    previousSelectedKcoreNodeId = selectedKcoreNodeId;
    visibleSelectedKcorePairLimit = certificatePageSize;
  }
  $: visibleSelectedKcorePairs = selectedKcoreNodePairs.slice(0, visibleSelectedKcorePairLimit);
  $: selectedKcoreNeighborIds = selectedKcoreNodePairs.map((pair) =>
    directedGraph && kCoreMode !== ""
      ? pair.targetNodeId
      : pair.sourceNodeId === selectedKcoreNodeId ? pair.targetNodeId : pair.sourceNodeId
  );
  $: selectedDominatingCoverage = dominatingSetSupportBySet[selectedDominatingSignature] ?? [];
  $: selectedDominatingTargetIds = [...new Set(selectedDominatingCoverage.map((item) => item.targetNodeId))].sort();
  $: selectedDominatingTargetCoverage = selectedDominatingCoverage.filter((item) =>
    item.targetNodeId === selectedDominatingTargetId
  );
  $: visibleSelectedDominatingTargetCoverage = selectedDominatingTargetCoverage.slice(0, visibleDominatingTargetCoverageLimit);
  $: separatorTask = task === "minimumNodeSeparator" || task === "minimumCostNodeSeparator" ||
    task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator";
  $: defaultSeparatorSignature = resultSets.length > 0 ? nodeSetSignature(resultSets[0]) : "";
  $: activeSeparatorSignature = selectedSeparatorSignature || defaultSeparatorSignature;
  $: selectedSeparatorReachable = separatorReachableBySet[activeSeparatorSignature] ?? [];
  $: if (selectedSeparatorReachable !== previousSelectedSeparatorReachable) {
    previousSelectedSeparatorReachable = selectedSeparatorReachable;
    visibleSeparatorReachableLimit = certificatePageSize;
  }
  $: visibleSeparatorReachable = selectedSeparatorReachable.slice(0, visibleSeparatorReachableLimit);
  $: if (dominatingSetUncoverableTargetNodeIds !== previousUncoverableTargetIds) {
    previousUncoverableTargetIds = dominatingSetUncoverableTargetNodeIds;
    visibleUncoverableTargetLimit = certificatePageSize;
  }
  $: visibleUncoverableTargetIds = dominatingSetUncoverableTargetNodeIds.slice(0, visibleUncoverableTargetLimit);
  $: if (kPlexMembershipDiagnosis?.missingPairs !== previousMembershipMissingPairs) {
    previousMembershipMissingPairs = kPlexMembershipDiagnosis?.missingPairs;
    visibleMembershipMissingPairLimit = certificatePageSize;
  }
  $: visibleMembershipMissingPairs = kPlexMembershipDiagnosis?.missingPairs.slice(0, visibleMembershipMissingPairLimit) ?? [];
  $: availableNodeSearchOptions = availableNodes.map((node) => ({ value: node.id, label: node.label }));
  $: availableGroupSearchOptions = availableGroups.map((group) => ({ value: group, label: group }));
  $: availableEdgeTypeSearchOptions = availableEdgeTypes.map((edgeType) => ({ value: edgeType, label: edgeType }));
  $: componentScenarioSearchOptions = componentScenarioNodes.map((node) => ({ value: node.id, label: `${node.label} · ${node.id}` }));
  $: kPlexMembershipSearchOptions = kPlexMembershipNodes.map((node) => ({
    value: node.id,
    label: resultNodeLabel(node.id)
  }));
  $: communityStabilitySearchOptions = communityStabilityNodeIds.map((nodeId) => ({
    value: nodeId,
    label: resultNodeLabel(nodeId)
  }));
  $: communityPairRightSearchOptions = communityStabilitySearchOptions.map((option) => ({
    ...option,
    disabled: option.value === selectedCommunityPairLeftNodeId
  }));
  $: selectedKcoreSearchOptions = (resultSets.find((set) => nodeSetSignature(set) === selectedKcoreSignature) ?? [])
    .map((nodeId) => ({ value: nodeId, label: resultNodeLabel(nodeId) }));
  $: selectedDominatingTargetSearchOptions = selectedDominatingTargetIds.map((targetId) => ({
    value: targetId,
    label: resultNodeLabel(targetId)
  }));

  function nodeSetSignature(nodeIds: string[]): string {
    return [...nodeIds].sort().join("\u0000");
  }

  function isCurrentHighlightedWitness(nodeIds: string[]): boolean {
    return nodeIds.length > 0 && highlightedNodeIds.length === nodeIds.length &&
      nodeSetSignature(nodeIds) === nodeSetSignature(highlightedNodeIds);
  }

  function showMoreRelaxedConstraints(diagnosisIndex: number) {
    visibleRelaxedConstraintLimits = {
      ...visibleRelaxedConstraintLimits,
      [diagnosisIndex]: (visibleRelaxedConstraintLimits[diagnosisIndex] ?? certificatePageSize) + certificatePageSize
    };
  }

  function showMoreDiagnosisCommunities(diagnosisIndex: number) {
    visibleDiagnosisPartitionLimits = {
      ...visibleDiagnosisPartitionLimits,
      [diagnosisIndex]: (visibleDiagnosisPartitionLimits[diagnosisIndex] ?? certificatePageSize) + certificatePageSize
    };
  }

  function highlightNodeSet(nodeIds: string[]) {
    const nextKplexSignature = task === "kPlex" || task === "maximalKPlex" ? nodeSetSignature(nodeIds) : "";
    if (nextKplexSignature !== selectedKplexSignature) dispatch("kPlexCohortChange");
    selectedKplexSignature = nextKplexSignature;
    const nextKcoreSignature = task === "kCore" ? nodeSetSignature(nodeIds) : "";
    if (nextKcoreSignature !== selectedKcoreSignature) dispatch("kCoreCohortChange");
    selectedKcoreSignature = nextKcoreSignature;
    selectedDominatingSignature = task === "dominatingSet" ? nodeSetSignature(nodeIds) : "";
    visibleDominatingTargetCoverageLimit = certificatePageSize;
    visibleDominatingSupportRecordLimits = {};
    visibleKcoreSupportRecordLimits = {};
    if (task === "minimumNodeSeparator" || task === "minimumCostNodeSeparator") {
      selectedSeparatorSignature = nodeSetSignature(nodeIds);
    }
    if (task === "dominatingSet") {
      const signature = selectedDominatingSignature;
      const coverage = dominatingSetSupportBySet[signature] ?? [];
      selectedDominatingTargetId = [...new Set(coverage.map((item) => item.targetNodeId))].sort()[0] ?? "";
      const edgeIds = coverage.flatMap((item) => item.supportingRecords.map((record) => record.edgeIdentity));
      dispatch("highlightDominatingSet", { nodeIds, edgeIds });
      return;
    }
    if (task === "kCore") {
      selectedKcoreNodeId = nodeIds[0] ?? "";
      const supportingEdgeIds = (kCoreSupportBySet[selectedKcoreSignature] ?? []).flatMap((pair) =>
        pair.supportingRecords.map((record) => record.edgeIdentity)
      );
      dispatch("highlightKCore", { nodeIds, edgeIds: supportingEdgeIds });
      return;
    }
    if (task === "kPlex" || task === "maximalKPlex") {
      dispatch("highlightKPlexWitness", {
        nodeIds,
        missingTiePairs: kPlexMissingPairsBySet[nextKplexSignature] ?? [],
        parameter: Number(parameter),
        task
      });
      return;
    }
    dispatch("highlight", nodeIds);
  }

  function visualizeKPlexMembershipCounterfactual(counterfactual: import("../graph/kplexMembershipCounterfactual.ts").KPlexMaximumMembershipCounterfactualResult) {
    const nodeIds = [...new Set([
      ...counterfactual.witnessNodeIds,
      ...counterfactual.selectedEdges.flatMap((edge) => [edge.sourceNodeId, edge.targetNodeId])
    ])];
    dispatch("highlight", nodeIds);
    dispatch("highlightCounterfactual", {
      proposal: { totalCost: counterfactual.totalCost, addedEdges: counterfactual.selectedEdges },
      nodeIds,
      title: "k-plex membership: hypothetical additions"
    });
  }

  function highlightEdgeSeparatorSet(edgeIds: string[]) {
    selectedSeparatorSignature = nodeSetSignature(edgeIds);
    dispatch("highlightEdges", edgeIds);
  }

  function requestRun() {
    selectedKplexSignature = "";
    selectedKcoreSignature = "";
    selectedKcoreNodeId = "";
    selectedDominatingSignature = "";
    selectedDominatingTargetId = "";
    selectedSeparatorSignature = "";
    dispatch("run", {
      task,
      parameter: Number(parameter),
      kCoreMode,
      includeKCoreNumbers,
      group: selectedGroupAppliesToTask ? selectedGroup : "",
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

  function requestCommunityPairMembership() {
    if (running || communityPairAnalysisRunning || !communityPairMembershipEnabled) return;
    if (!selectedCommunityPairLeftNodeId || !selectedCommunityPairRightNodeId ||
      selectedCommunityPairLeftNodeId === selectedCommunityPairRightNodeId) return;
    dispatch("probeCommunityPairMembership", [selectedCommunityPairLeftNodeId, selectedCommunityPairRightNodeId]);
  }

  function clearCommunityPairMembershipResult() {
    dispatch("clearCommunityPairMembership");
  }

  function requestScenarioKCoreComparison() {
    pendingScenarioComparison = "kCore";
    dispatch("compareScenarios", {
      k: Number(parameter),
      degreeMode: directedGraph ? kCoreMode : "undirected",
      group: selectedGroupAppliesToTask ? selectedGroup : ""
    });
  }

  function requestScenarioKPlexComparison() {
    pendingScenarioComparison = "kPlex";
    dispatch("compareKPlexScenarios", {
      s: Number(parameter),
      group: selectedGroupAppliesToTask ? selectedGroup : "",
      enumerateAllOptima
    });
  }

  function requestScenarioComponentComparison() {
    pendingScenarioComparison = "components";
    dispatch("compareComponentScenarios", {
      task: task as ProvenanceScenarioComponentTask,
      targetNodeId: componentScenarioTargetNodeId,
      group: selectedGroupAppliesToTask ? selectedGroup : ""
    });
  }

  function requestScenarioDominatingSetComparison() {
    pendingScenarioComparison = "dominatingSet";
    dispatch("compareDominatingSetScenarios", {
      candidateGroup: selectedGroupAppliesToTask ? selectedGroup : "",
      targetGroup: selectedTargetGroup
    });
  }

  function exportScenarioKCoreComparison() {
    if (!provenanceKCoreComparison) return;
    downloadCsvText(
      "kcore_provenance_scenario_stability.csv",
      buildProvenanceScenarioKCoreCsv(
        provenanceKCoreComparison,
        nodeLabelById,
        provenanceKCoreSelectedGroup,
        provenanceKCoreConfidenceThreshold,
        provenanceKCoreTimelineWindow,
        provenanceKCoreViewFilters
      )
    );
  }

  function exportScenarioKPlexComparison() {
    if (!provenanceKPlexComparison) return;
    downloadCsvText(
      "kplex_provenance_scenario_stability.csv",
      buildProvenanceScenarioKPlexCsv(
        provenanceKPlexComparison,
        nodeLabelById,
        provenanceKPlexSelectedGroup,
        provenanceKPlexConfidenceThreshold,
        provenanceKPlexTimelineWindow,
        provenanceKPlexViewFilters
      )
    );
  }

  function exportScenarioComponentComparison() {
    if (!provenanceComponentComparison) return;
    downloadCsvText(
      `${provenanceComponentComparison.task}_provenance_scenario_components.csv`,
      buildProvenanceScenarioComponentsCsv(
        provenanceComponentComparison,
        nodeLabelById,
        provenanceComponentSelectedGroup,
        provenanceComponentConfidenceThreshold,
        provenanceComponentTimelineWindow,
        provenanceComponentViewFilters
      )
    );
  }

  function exportScenarioDominatingSetComparison() {
    if (!provenanceDominatingSetComparison) return;
    downloadCsvText(
      "dominating_set_provenance_scenario_comparison.csv",
      buildProvenanceScenarioDominatingSetCsv(
        provenanceDominatingSetComparison,
        nodeLabelById,
        provenanceDominatingSetConfidenceThreshold,
        provenanceDominatingSetTimelineWindow,
        provenanceDominatingSetViewFilters
      )
    );
  }

  function exportScenarioDominatingSetWhyNot() {
    if (!provenanceDominatingSetScenarioWhyNot) return;
    downloadCsvText(
      "dominating_set_provenance_scenario_why_not.csv",
      buildProvenanceScenarioDominatingSetInfeasibilityCsv({
        ...provenanceDominatingSetScenarioWhyNot,
        sourceIdByNodeId,
        nodeLabels: nodeLabelById
      })
    );
  }

  function exportResults() {
    if (task === "typedPath") {
      if (!resultSets[0] || pathEdgeIdsByStep.length !== pathEdgeTypeSequence.length) return;
      if (pathTemporalSemantics !== "static") {
        const rows = ["step,edge_type,from_node,to_node,temporal_semantics,common_time_value,step_start_time_value,supporting_edge_ids,supporting_edge_provenance,structured_witness_json"];
        pathEdgeTypeSequence.forEach((edgeType, index) => {
          const sourceNode = sourceIdByNodeId[resultSets[0][index]] ?? resultSets[0][index];
          const targetNode = sourceIdByNodeId[resultSets[0][index + 1]] ?? resultSets[0][index + 1];
          const startTimeValue = pathStartTimeValuesByStep[index];
          const edgeIds = structuredEdgeIds(pathEdgeIdsByStep[index]);
          rows.push([
            index + 1,
            edgeType,
            sourceNode,
            targetNode,
            pathTemporalSemantics,
            pathCommonTimeValue ?? "",
            startTimeValue ?? "",
            edgeIds.join(" | "),
            edgeProvenanceSummary(pathEdgeIdsByStep[index]),
            JSON.stringify({
              step: index + 1,
              edge_type: edgeType,
              from_node: sourceNode,
              to_node: targetNode,
              temporal_semantics: pathTemporalSemantics,
              ...(pathCommonTimeValue !== undefined ? { common_time_value: pathCommonTimeValue } : {}),
              ...(startTimeValue !== undefined ? { step_start_time_value: startTimeValue } : {}),
              supporting_edge_ids: edgeIds,
              supporting_edge_evidence: structuredEdgeEvidence(pathEdgeIdsByStep[index])
            })
          ].map(csvCell).join(","));
        });
        downloadCsvText("typed_path_temporal.csv", rows.join("\n"));
        return;
      }
      const rows = ["step,edge_type,from_node,to_node,supporting_edge_ids,supporting_edge_provenance,structured_witness_json"];
      pathEdgeTypeSequence.forEach((edgeType, index) => {
        rows.push([
          index + 1,
          edgeType,
          sourceIdByNodeId[resultSets[0][index]] ?? resultSets[0][index],
          sourceIdByNodeId[resultSets[0][index + 1]] ?? resultSets[0][index + 1],
            structuredEdgeIds(pathEdgeIdsByStep[index]).join(" | "),
          edgeProvenanceSummary(pathEdgeIdsByStep[index]),
          JSON.stringify({
            step: index + 1,
            edge_type: edgeType,
            from_node: sourceIdByNodeId[resultSets[0][index]] ?? resultSets[0][index],
            to_node: sourceIdByNodeId[resultSets[0][index + 1]] ?? resultSets[0][index + 1],
            supporting_edge_ids: structuredEdgeIds(pathEdgeIdsByStep[index]),
            supporting_edge_evidence: structuredEdgeEvidence(pathEdgeIdsByStep[index])
          })
        ].map(csvCell).join(","));
      });
      downloadCsvText("typed_path.csv", rows.join("\n"));
      return;
    }
    if (task === "communities") {
      if (!communityPartitions.length) return;
      const hasNonDefaultResolution = communityResolutionNumerator !== communityResolutionDenominator;
      const rows = [hasNonDefaultResolution
        ? "solution,community,size,nodes,modularity_Q_gamma,structured_witness_json,resolution_gamma,resolution_numerator_p,resolution_denominator_q"
        : "solution,community,size,nodes,modularity,structured_witness_json"];
      communityPartitions.forEach((partition, partitionIndex) => {
        partition.communities.forEach((community, communityIndex) => {
          rows.push([
            partitionIndex + 1,
            communityIndex + 1,
            community.length,
            community.map((nodeId) => sourceIdByNodeId[nodeId] ?? nodeId).join(" | "),
            modularity?.toFixed(6) ?? "",
            JSON.stringify({
              node_ids: community.map((nodeId) => sourceIdByNodeId[nodeId] ?? nodeId),
              ...(hasNonDefaultResolution
                ? { modularity_resolution: {
                  gamma: communityResolution,
                  numerator: communityResolutionNumerator,
                  denominator: communityResolutionDenominator
                } }
                : {}),
              attribute_bound_counts: communityAttributeBoundsFor(community, partition).map((bound) => ({
                community_id: sourceIdByNodeId[bound.communityId] ?? bound.communityId,
                attribute: bound.attribute,
                value: bound.value,
                count: bound.count,
                ...(bound.minimum !== undefined ? { minimum_per_community: bound.minimum } : {}),
                ...(bound.maximum !== undefined ? { maximum_per_community: bound.maximum } : {})
              }))
            }),
            ...(hasNonDefaultResolution
              ? [communityResolution, communityResolutionNumerator, communityResolutionDenominator]
              : [])
          ].map(csvCell).join(","));
        });
      });
      downloadCsvText("modularity_communities.csv", rows.join("\n"));
      return;
    }
    if (!resultSets.length) return;
    const edgeTask = task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator";
    const costAwareTask = task === "minimumCostEdgeSeparator" || task === "minimumCostNodeSeparator";
    const kPlexTask = task === "kPlex" || task === "maximalKPlex";
    const rows = [kPlexTask
      ? "task,parameter,plex_semantics,eligible_group,size,nodes"
      : edgeTask
      ? task === "minimumCostEdgeSeparator"
        ? "task,parameter,eligible_group,target_group,size,total_removal_cost,edges,edge_provenance"
        : "task,parameter,eligible_group,target_group,size,edges,edge_provenance"
      : task === "kCore"
        ? "task,parameter,k_core_mode,eligible_group,size,nodes"
      : costAwareTask
        ? "task,parameter,eligible_group,target_group,size,total_removal_cost,nodes"
        : "task,parameter,eligible_group,target_group,size,nodes"];
    rows[0] += ",structured_witness_json";
    for (const nodeSet of resultSets) {
      const taskParameter = parameterizedTask ? parameter : "";
      const sourceIds = nodeSet.map((id) => edgeTask
        ? sourceIdByEdgeId[id] ?? id
        : sourceIdByNodeId[id] ?? id);
      const row = kPlexTask
        ? [task, taskParameter, task === "kPlex" ? "maximum_cardinality" : "inclusion_maximal", selectedGroup, nodeSet.length, sourceIds.join(" | ")]
        : task === "kCore"
          ? [task, taskParameter, directedGraph ? kCoreMode : "undirected", selectedGroup, nodeSet.length, sourceIds.join(" | ")]
        : [task, taskParameter, selectedGroup, task === "dominatingSet" ? selectedTargetGroup : "", nodeSet.length,
          ...(task === "minimumCostEdgeSeparator" ? [minimumCutCost ?? ""] : []),
          ...(task === "minimumCostNodeSeparator" ? [minimumNodeRemovalCost ?? ""] : []),
          sourceIds.join(" | ")];
      if (edgeTask) row.push(edgeProvenanceSummary(nodeSet));
      row.push(JSON.stringify({
        element_ids: sourceIds,
        ...(edgeTask ? { supporting_edge_evidence: structuredEdgeEvidence(nodeSet) } : {})
      }));
      rows.push(row.map(csvCell).join(","));
    }
    downloadCsvText(task === "components"
      ? "connected_components.csv"
      : task === "weakComponents"
        ? "weakly_connected_components.csv"
      : task === "strongComponents"
        ? "strongly_connected_components.csv"
      : task === "path"
        ? `shortest_path_max_${parameter}_edges.csv`
        : task === "dominatingSet"
          ? "minimum_dominating_set.csv"
          : task === "minimumNodeSeparator"
            ? "minimum_node_separator.csv"
            : task === "minimumCostNodeSeparator"
              ? "minimum_cost_node_separator.csv"
            : task === "minimumEdgeSeparator"
              ? "minimum_edge_separator.csv"
              : task === "minimumCostEdgeSeparator"
                ? "minimum_cost_edge_separator.csv"
            : `${task === "kPlex" ? "maximum_k_plex" : task === "maximalKPlex" ? "maximal_k_plex" : "k_core"}_${parameter}.csv`, rows.join("\n"));
  }

  function exportSeparatorCertificate() {
    if (!separatorTask || resultSets.length === 0) return;
    const edgeTask = task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator";
    const witnesses = resultSets.map((removedIds) => ({
      removedIds,
      reachableNodeIds: separatorReachableBySet[nodeSetSignature(removedIds)] ?? []
    }));
    const csv = buildSeparatorCertificateCsv({
      task,
      startTerminalId: startNodeId,
      goalTerminalId: goalNodeId,
      witnesses,
      edgeTask,
      sourceIdByNodeId,
      sourceIdByEdgeId,
      edgeProvenanceSummary,
      structuredEdgeEvidence
    });
    downloadCsvText(`${task}_certificate.csv`, csv);
  }

  function highlightSeparatorReachableSide() {
    if (selectedSeparatorReachable.length > 0) {
      dispatch("highlightSeparatorSide", selectedSeparatorReachable);
    }
  }

  function highlightKCorePeelingStep(step: KCorePeelingCertificate) {
    const edgeIds = step.supportingPairs.flatMap((pair) =>
      pair.supportingRecords.map((record) => record.edgeIdentity)
    );
    dispatch("highlightKCorePeeling", {
      nodeIds: [step.nodeId, ...step.survivingNeighborIds],
      edgeIds
    });
  }

  function getKCoreNodeIdsAtThreshold(threshold: number): string[] {
    return Object.entries(kCoreNumbers ?? {})
      .filter(([, coreNumber]) => coreNumber >= threshold)
      .map(([nodeId]) => nodeId);
  }

  function highlightKCoreProfile(threshold: number) {
    const nodeIds = getKCoreNodeIdsAtThreshold(threshold);
    selectedKcoreSignature = "";
    selectedKcoreNodeId = "";
    dispatch("highlightKCoreProfile", nodeIds);
  }

  function highlightCommunity(community: string[], partition: ModularityPartition, partitionIndex: number, communityIndex: number) {
    const contribution = partition.communityContributions?.find((item) => community.includes(item.communityId));
    dispatch("highlightCommunity", {
      nodeIds: community,
      edgeIds: contribution?.supportingEdgeIds ?? [],
      partitionIndex,
      communityIndex
    });
  }

  function communityAttributeBoundsFor(community: string[], partition: ModularityPartition) {
    return (partition.attributeBoundCounts ?? []).filter((bound) => community.includes(bound.communityId));
  }

  function exportCommunityCertificate(partition: ModularityPartition, partitionIndex: number) {
    if (!partition.communityContributions) return;
    downloadCsvText(`modularity_certificate_partition_${partitionIndex + 1}.csv`, buildModularityCertificateCsv({
      partition,
      resolution: communityResolution,
      resolutionNumerator: communityResolutionNumerator,
      resolutionDenominator: communityResolutionDenominator,
      usesEdgeWeights: communityUsesEdgeWeights,
      totalEdgeCount: graphLinksCount ?? 0,
      totalScaledWeight: communityScaledTotalWeight ?? 0,
      displayTotalWeight: communityDisplayTotalWeight,
      weightScaleFactor: communityWeightScaleFactor,
      sourceIdByNodeId,
      sourceIdByEdgeId,
      edgeProvenanceSummary,
      structuredEdgeEvidence
    }));
  }

  function exportCommunityCoassignment() {
    if (!communityCoassignmentSummary) return;
    downloadCsvText("modularity_optimum_coassignment.csv", buildCommunityCoassignmentCsv({
      summary: communityCoassignmentSummary,
      sourceIdByNodeId,
      nodeLabels: nodeLabelById,
      selectedGroup: selectedGroup || "All nodes",
      resolution: communityResolution,
      resolutionNumerator: communityResolutionNumerator,
      resolutionDenominator: communityResolutionDenominator,
      weighted: communityUsesEdgeWeights
    }));
  }

  function exportCommunityPairMembership() {
    if (!communityPairMembershipResult) return;
    downloadCsvText("modularity_pair_optimum_membership.csv", buildCommunityPairMembershipCsv({
      result: communityPairMembershipResult,
      sourceIdByNodeId,
      nodeLabels: nodeLabelById,
      selectedGroup: selectedGroup || "All nodes",
      resolution: communityResolution,
      resolutionNumerator: communityResolutionNumerator,
      resolutionDenominator: communityResolutionDenominator,
      weighted: communityUsesEdgeWeights
    }));
  }

  function requestCommunityTopologyCounterfactual() {
    if (running || communityPairAnalysisRunning || !communityTopologyCounterfactualEnabled) return;
    if (!selectedCommunityPairLeftNodeId || !selectedCommunityPairRightNodeId ||
      selectedCommunityPairLeftNodeId === selectedCommunityPairRightNodeId) return;
    dispatch("searchCommunityTopologyCounterfactual", {
      pair: [selectedCommunityPairLeftNodeId, selectedCommunityPairRightNodeId],
      relation: selectedCommunityTopologyTarget
    });
  }

  function exportCommunityTopologyCounterfactual() {
    if (!communityTopologyCounterfactualResult) return;
    downloadCsvText("modularity_pair_topology_counterfactual.csv", buildCommunityTopologyCounterfactualCsv({
      result: communityTopologyCounterfactualResult,
      sourceIdByNodeId,
      nodeLabels: nodeLabelById,
      selectedGroup: selectedGroup || "All nodes",
      resolution: communityResolution,
      weighted: communityUsesEdgeWeights
    }));
  }

  function resultNodeLabel(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabelById, sourceIdByNodeId);
  }

  function communityConstraintLabel(constraint: CommunityConstraintRelaxationSpec): string {
    if (constraint.kind === "minimumCommunityCount") return `Minimum number of communities: ${constraint.count}`;
    if (constraint.kind === "maximumCommunityCount") return `Maximum number of communities: ${constraint.count}`;
    if (constraint.kind === "mustLink" || constraint.kind === "cannotLink") {
      const pair = constraint.nodeIds ?? [];
      const relationship = constraint.kind === "mustLink" ? "Must be together" : "Must be separate";
      return `${relationship}: ${pair.map(resultNodeLabel).join(" ↔ ") || constraint.pair.join(" ↔ ")}`;
    }
    if (constraint.kind !== "attributeBound") return "Community constraint";
    return `Composition by ${constraint.attributeName ?? "attribute"}=${JSON.stringify(constraint.attributeValue)}${constraint.minPerCommunity !== undefined ? `, minimum ${constraint.minPerCommunity}` : ""}${constraint.maxPerCommunity !== undefined ? `, maximum ${constraint.maxPerCommunity}` : ""} nodes per community`;
  }

  function exportCommunityConstraintDiagnoses() {
    if (communityConstraintDiagnoses.length === 0) return;
    downloadCsvText("modularity_constraint_diagnosis.csv", buildCommunityConstraintDiagnosisCsv({
      diagnoses: communityConstraintDiagnoses,
      sourceIdByNodeId,
      nodeLabels: nodeLabelById,
      selectedGroup: selectedGroup || "All nodes"
    }));
  }

  function exportKPlexMaximumMembershipDiagnosis() {
    if (!kPlexMembershipDiagnosis || kPlexMembershipAcrossOptimaError || kPlexMembershipEnumerationConflict) return;
    downloadCsvText("maximum_k_plex_membership_diagnosis.csv", buildKPlexMaximumMembershipDiagnosisCsv(
      {
        ...kPlexMembershipDiagnosis,
        ...(enumerateAllOptima && kPlexMembershipAcrossOptima
          ? { optimalMembershipSummary: kPlexMembershipAcrossOptima }
          : {})
      },
      sourceIdByNodeId,
      selectedGroup
    ));
  }

  function exportKPlexMaximumMembershipCounterfactual() {
    if (kPlexMembershipCounterfactual?.status !== "found") return;
    downloadCsvText("maximum_k_plex_membership_counterfactual.csv", buildKPlexMaximumMembershipCounterfactualCsv({
      result: kPlexMembershipCounterfactual.result,
      sourceIdByNodeId,
      selectedGroup
    }));
  }

  function exportPathWitnessCSV() {
    const path = resultSets[0];
    if (!path || pathEdgeIdsByStep.length !== path.length - 1) return;
    const rows = [["step", "from_node", "to_node", "supporting_edge_records", "supporting_edge_provenance", "structured_witness_json"].map(csvCell).join(",")];
    pathEdgeIdsByStep.forEach((edgeIds, step) => {
      rows.push([
        step + 1,
        sourceIdByNodeId[path[step]] ?? path[step],
        sourceIdByNodeId[path[step + 1]] ?? path[step + 1],
        edgeIds.map((edgeId) => sourceIdByEdgeId[edgeId] ?? edgeId).join(" | "),
        edgeProvenanceSummary(edgeIds),
        JSON.stringify({
          supporting_edge_ids: structuredEdgeIds(edgeIds),
          supporting_edge_evidence: structuredEdgeEvidence(edgeIds)
        })
      ].map(csvCell).join(","));
    });
    downloadCsvText("shortest_path_witnesses.csv", rows.join("\n"));
  }

  function exportPathMinimalityCSV() {
    if (!pathMinimality) return;
    downloadCsvText(
      "shortest_path_minimality_certificate.csv",
      buildMinimumHopPathMinimalityCsv(pathMinimality, sourceIdByNodeId)
    );
  }

  function exportPathNoRouteCSV() {
    if (!pathNoRouteCertificate) return;
    const rows = [["maximum_path_length", "reachable_with_at_most", "node_id"].map(csvCell).join(",")];
    for (const layer of pathNoRouteCertificate.reachableByDepth) {
      for (const nodeId of layer.nodeIds) {
        rows.push([
          pathNoRouteCertificate.maximumLength,
          layer.depth,
          sourceIdByNodeId[nodeId] ?? nodeId
        ].map(csvCell).join(","));
      }
    }
    downloadCsvText("bounded_path_why_not_certificate.csv", rows.join("\n"));
  }

  function exportTypedPathNoRouteCSV() {
    if (!typedPathNoRouteCertificate) return;
    if ("temporalSemantics" in typedPathNoRouteCertificate) {
      const csv = buildTypedPathTemporalNoRouteCsv({
        certificate: typedPathNoRouteCertificate,
        startNodeId,
        goalNodeId,
        selectedGroup,
        sourceIdByNodeId,
        sourceIdByEdgeId
      });
      downloadCsvText("typed_path_temporal_why_not_certificate.csv", csv);
      return;
    }
    const rows = [[
      "prefix_length", "next_edge_type", "reachable_node_ids", "goal_reachable_as_walk", "structured_witness_json"
    ].map(csvCell).join(",")];
    for (const layer of typedPathNoRouteCertificate.reachableByStep) {
      rows.push([
        layer.step,
        layer.step === 0 ? "" : typedPathNoRouteCertificate.edgeTypeSequence[layer.step - 1],
        layer.nodeIds.map((id) => sourceIdByNodeId[id] ?? id).join(" | "),
        typedPathNoRouteCertificate.goalReachableAsWalk,
        JSON.stringify({ reachable_node_ids: layer.nodeIds.map((id) => sourceIdByNodeId[id] ?? id) })
      ].map(csvCell).join(","));
    }
    downloadCsvText("typed_path_why_not_certificate.csv", rows.join("\n"));
  }

  function highlightTypedPathNoRouteWitness() {
    if (!typedPathNoRouteCertificate || !("temporalSemantics" in typedPathNoRouteCertificate)) return;
    const summary = buildGraph2DTemporalNoRouteDiagnosticSummary(
      typedPathNoRouteCertificate.goalReachableAsWalk
    );
    dispatch("highlightTypedPath", {
      nodeIds: typedPathNoRouteCertificate.walk.nodeIds,
      edgeIds: typedPathNoRouteCertificate.walk.edgeIdsByStep.flat(),
      edgeIdsByStep: typedPathNoRouteCertificate.walk.edgeIdsByStep,
      resultLabel: summary.resultLabel,
      completionLabel: summary.completionLabel
    });
  }

  function highlightDominatingTarget(event: Event) {
    if (!selectedDominatingSignature) return;
    const changeValue = (event as CustomEvent<{ value?: string }>).detail?.value;
    selectedDominatingTargetId = changeValue ?? (event.currentTarget as HTMLSelectElement).value;
    visibleDominatingTargetCoverageLimit = certificatePageSize;
    visibleDominatingSupportRecordLimits = {};
    const nodeIds = selectedDominatingSignature.split("\u0000");
    const coverage = (dominatingSetSupportBySet[selectedDominatingSignature] ?? [])
      .filter((item) => item.targetNodeId === selectedDominatingTargetId);
    const edgeIds = coverage.flatMap((item) =>
      item.supportingRecords.map((record) => record.edgeIdentity)
    );
    dispatch("highlightDominatingSet", { nodeIds, edgeIds, targetNodeId: selectedDominatingTargetId });
  }

  function showMoreDominatingTargetCoverage() {
    visibleDominatingTargetCoverageLimit += certificatePageSize;
  }

  function showMoreDominatingSupportRecords(coveringNodeId: string) {
    visibleDominatingSupportRecordLimits = {
      ...visibleDominatingSupportRecordLimits,
      [coveringNodeId]: (visibleDominatingSupportRecordLimits[coveringNodeId] ?? certificatePageSize) + certificatePageSize
    };
  }

  function exportDominatingSetExplanation() {
    if (!selectedDominatingSignature) return;
    const coverage = dominatingSetSupportBySet[selectedDominatingSignature] ?? [];
    const csv = buildDominatingSetWitnessCsv({
      coverage,
      sourceIdByNodeId,
      edgeProvenanceSummary,
      structuredEdgeEvidence
    });
    downloadCsvText("dominating_set_witnesses.csv", csv);
  }

  function exportDominatingSetWhyNot() {
    if (dominatingSetUncoverableTargetNodeIds.length === 0) return;
    const csv = buildDominatingSetInfeasibilityCsv({
      uncoverableTargetNodeIds: dominatingSetUncoverableTargetNodeIds,
      sourceIdByNodeId,
      nodeLabels: nodeLabelById,
      candidateGroup: selectedGroup,
      targetGroup: selectedTargetGroup
    });
    downloadCsvText("dominating_set_why_not.csv", csv);
  }

  function exportKplexExplanation() {
    if (!selectedKplexSignature) return;
    const nodes = selectedKplexSignature.split("\u0000");
    const semantics = task === "maximalKPlex" ? "inclusion_maximal" : "maximum_cardinality";
    const maximality = selectedKplexMaximality;
    if (semantics === "inclusion_maximal" && !maximality) return;
    const csv = buildKPlexWitnessCsv({
      semantics,
      explanation: {
        nodeIds: nodes,
        missingTiePairs: selectedKplexMissingPairs
      },
      sourceIdByNodeId,
      ...(maximality ? { maximality } : {})
    });
    downloadCsvText(`${task === "maximalKPlex" ? "maximal" : "maximum"}_k_plex_witnesses.csv`, csv);
  }

  function exportKCoreNumbers() {
    if (!kCoreNumbers) return;
    const rows = [["node_id", "core_number", "k_core_mode", "eligible_group"].map(csvCell).join(",")];
    for (const [nodeId, coreNumber] of Object.entries(kCoreNumbers)
      .sort((left, right) => left[1] - right[1] || left[0].localeCompare(right[0]))) {
      rows.push([
        sourceIdByNodeId[nodeId] ?? nodeId,
        coreNumber,
        directedGraph ? kCoreMode : "undirected",
        selectedGroup
      ].map(csvCell).join(","));
    }
    downloadCsvText("k_core_numbers.csv", rows.join("\n"));
  }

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
      edgeProvenanceSummary,
      structuredEdgeEvidence
    });
    downloadCsvText("k_core_witnesses.csv", csv);
  }

  function exportCompactKcoreExplanation() {
    if (!selectedKcoreSignature) return;
    const nodes = selectedKcoreSignature.split("\u0000");
    const csv = buildCompactKCoreWitnessCsv({
      nodeIds: nodes,
      supportPairs: kCoreSupportBySet[selectedKcoreSignature] ?? [],
      directedGraph,
      kCoreMode,
      requiredK: parameter,
      sourceIdByNodeId,
      edgeProvenanceSummary,
      structuredEdgeEvidence
    });
    downloadCsvText("k_core_witnesses_v2.csv", csv);
  }

  function exportKcorePeelingExplanation() {
    if (!Object.prototype.hasOwnProperty.call(kCorePeelingBySet, selectedKcoreSignature) ||
      (selectedKcorePeeling.length === 0 && selectedKcoreSignature !== "")) return;
    const peeling = selectedKcoreSignature === "" ? emptyKcorePeeling : selectedKcorePeeling;
    const rows = [[
      "excluded_node", "peel_round", "k_core_mode", "required_k", "degree_before_removal", "surviving_neighbors",
      "source_edge_ids", "source_edge_provenance", "generated_record_keys", "legacy_endpoint_pairs", "structured_witness_json"
    ].map(csvCell).join(",")];
    for (const step of peeling) {
      const records = step.supportingPairs.flatMap((pair) => pair.supportingRecords);
      const legacyPairs = step.supportingPairs
        .filter((pair) => pair.supportingRecords.length === 0 || pair.supportingRecords.some((record) => !record.edgeId))
        .map((pair) => `${sourceIdByNodeId[pair.sourceNodeId] ?? pair.sourceNodeId} — ${sourceIdByNodeId[pair.targetNodeId] ?? pair.targetNodeId}`);
      rows.push([
        sourceIdByNodeId[step.nodeId] ?? step.nodeId,
        step.round,
        directedGraph ? kCoreMode : "undirected",
        parameter,
        step.survivingNeighborIds.length,
        step.survivingNeighborIds.map((id) => sourceIdByNodeId[id] ?? id).join(" | "),
        [...new Set(records.filter((record) => record.edgeId && !record.edgeIdGenerated).map((record) => record.edgeId!))].join(" | "),
        edgeProvenanceSummary(records.map((record) => record.edgeIdentity)),
        [...new Set(records.filter((record) => record.edgeId && record.edgeIdGenerated).map((record) => record.edgeId!))].join(" | "),
        [...new Set(legacyPairs)].join(" | "),
        JSON.stringify({
          surviving_neighbor_ids: step.survivingNeighborIds.map((id) => sourceIdByNodeId[id] ?? id),
          source_edge_ids: [...new Set(records.filter((record) => record.edgeId && !record.edgeIdGenerated).map((record) => record.edgeId!))],
          generated_record_keys: [...new Set(records.filter((record) => record.edgeId && record.edgeIdGenerated).map((record) => record.edgeId!))],
          legacy_endpoint_pairs: step.supportingPairs
            .filter((pair) => pair.supportingRecords.length === 0 || pair.supportingRecords.some((record) => !record.edgeId))
            .map((pair) => [sourceIdByNodeId[pair.sourceNodeId] ?? pair.sourceNodeId, sourceIdByNodeId[pair.targetNodeId] ?? pair.targetNodeId]),
          supporting_edge_evidence: structuredEdgeEvidence(records.map((record) => record.edgeIdentity))
        })
      ].map(csvCell).join(","));
    }
    downloadCsvText(`k_core_${parameter}_peeling_witnesses.csv`, rows.join("\n"));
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

  function displayMappedTime(value: number): string {
    if (Math.abs(value) < 100_000_000_000) return String(value);
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? date.toISOString() : String(value);
  }
</script>

{#if open}
  <section
    class="structural-panel"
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
            <span>{graphNodesCount} nodes · {graphLinksCount} edges in the projection</span>
            {#if selectedGroup && selectedGroupAppliesToTask}<span>Group: {selectedGroup}</span>{/if}
            {#if task === "dominatingSet" && selectedTargetGroup}<span>Obiettivo: {selectedTargetGroup}</span>{/if}
          </div>
        {/if}
      </div>
      <button type="button" class="close" aria-label="Close structural analysis" title="Close structural analysis" on:click={() => dispatch("close")}>×</button>
    </header>

    <AnalysisProjectionScopeSummary scope={analysisScope} />

    <fieldset class="task-controls" aria-describedby={running ? "analysis-in-progress-status" : undefined} disabled={running}>
      <label class="analysis-task-label">
        Domanda
        <select bind:value={task} aria-describedby={structuralTaskSelectionDescriptionIds}>
          <optgroup label="Dense groups">
            <option value="kPlex">Maximum-cardinality k-plex</option>
            <option value="maximalKPlex">inclusion-maximal k-plexes</option>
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
      {#if taskContract}
        <details class="task-contract">
          <summary>Semantics and result contract</summary>
          <p>{taskContract.querySemantics}</p>
          <p><strong>Enumerazione:</strong> {taskEnumerationDescription}.</p>
          <p><strong>ASP input predicates:</strong> {taskContract.inputPredicates.join(", ")} (union of the modes; some are conditional).</p>
          <p><strong>ASP witness atoms:</strong> {taskContract.witnessPredicates.join(", ")}.</p>
          <p><strong>Interpreted fields:</strong> {taskContract.resultFields.join(", ")}.</p>
          <small>Encoding ASP `{taskContract.aspEncoding}` v{taskContract.encodingVersion}; parser `{taskContract.parser}`.</small>
          {#each taskContract.supportingQueries ?? [] as supportingQuery}
            <hr />
            <p><strong>Query ausiliaria ASP: {supportingQuery.id}</strong></p>
            <p>{supportingQuery.querySemantics}</p>
            <p><strong>Enumerazione:</strong> {supportingQuery.supportedEnumeration.join(" / ")}.</p>
            <p><strong>Input data:</strong> {supportingQuery.inputPredicates.join(", ")}.</p>
            <p><strong>Witness:</strong> {supportingQuery.witnessPredicates.join(", ")}.</p>
            <p><strong>Interpreted fields:</strong> {supportingQuery.resultFields.join(", ")}.</p>
            <small>Encoding ASP `{supportingQuery.aspEncoding}` v{supportingQuery.encodingVersion}; parser `{supportingQuery.parser}`. {supportingQuery.visualization}</small>
          {/each}
        </details>
      {/if}
      {#if !taskRequirementsAvailable}
        <div id="structural-task-readiness" class="task-readiness-card" role="status" aria-live="polite">
          <strong>This analysis requires other fields</strong>
          <div class="task-requirement-reasons">
            <ProgressiveList items={taskRequirementReasons} label="missing requirements for this analysis" let:item>
              <div>{item}</div>
            </ProgressiveList>
          </div>
          <button type="button" on:click={() => dispatch("openData")}>Open Data and mapping</button>
        </div>
      {/if}
      {#if directedGraph && (!weakComponentsAvailable || !strongComponentsAvailable)}
        <div class="task-readiness-card" role="status">
          <strong>Directed components</strong>
          {#if !weakComponentsAvailable}
            <p id="weak-component-scenario-readiness"><b>Debolmente connesse:</b> {weakComponentsRequirementReasons.join(" ")}</p>
          {/if}
          {#if !strongComponentsAvailable}
            <p id="strong-component-scenario-readiness"><b>Fortemente connesse:</b> {strongComponentsRequirementReasons.join(" ")}</p>
          {/if}
          <button type="button" on:click={() => dispatch("openData")}>Open Data and mapping</button>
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
      {#if task === "path" || task === "typedPath" || task === "minimumNodeSeparator" || task === "minimumCostNodeSeparator" || task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator"}
        <label>
          Da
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
          A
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
          <small>Each step uses exactly the chosen type in the given order. The path is simple and limited to 100 edges; on directed graphs the direction is respected.</small>
          <label>
            Semantica temporale
            <select bind:value={pathTemporalSemantics}>
              <option value="static">Statica (predefinita)</option>
              <option value="coValid">All edges valid at the same instant</option>
              <option value="orderedByStart">Validity start times in order</option>
            </select>
          </label>
          {#if pathTemporalSemantics === "coValid"}
            <small>Intervals are closed: the path must exist together at a common instant. The result reports the first common instant and all edge records active at that instant.</small>
          {:else if pathTemporalSemantics === "orderedByStart"}
            <small>The validity start times of the chosen records are non-decreasing along the path; intervals may overlap.</small>
            <label class="checkbox-label">
              <span>Ordine stretto</span>
              <span><input type="checkbox" bind:checked={pathStrictTemporalOrder} /> Richiedi inizi strettamente crescenti</span>
            </label>
          {/if}
        </div>
      {/if}
      {#if task === "path"}
        <details class="optional-task-options">
          <summary>Altre opzioni {#if explainPathMinimality} · certificato attivo{/if}</summary>
          <label class="checkbox-label">
          <span>Certificazione</span>
          <span><input type="checkbox" bind:checked={explainPathMinimality} />Certify minimality and absence within the limit</span>
        </label>
        {#if explainPathMinimality}
          <small class="field-note">If no path is found within L−1 edges, it checks reachability up to the chosen limit. This additional check may increase time and memory.</small>
        {/if}
        </details>
      {/if}
      {#if task === "typedPath"}
        <details class="optional-task-options">
          <summary>Altre opzioni {#if explainTypedPathNoRoute} · diagnosi attiva{/if}</summary>
          <label class="checkbox-label">
          <span>Diagnosi</span>
          <span><input type="checkbox" bind:checked={explainTypedPathNoRoute} />Show why there is no typed path</span>
        </label>
        {#if explainTypedPathNoRoute}
          {#if pathTemporalSemantics === "static"}
            <small class="field-note">If no simple path is found, it shows the nodes reachable after each prefix. This distinguishes a blocked prefix from a typed path that reaches the goal only by revisiting nodes.</small>
          {:else}
            <small class="field-note">If no simple path is found, it looks for the longest compatible temporal path and shows the constraint that blocks its extension or the repeated visits that prevent a simple path. It uses the same computation limit.</small>
          {/if}
        {/if}
        </details>
        {#if pathTemporalSemantics === "static"}
          <TypedPathCounterfactualPanel
            running={running}
            enabled={typedPathCounterfactualEnabled}
            requirementReasons={typedPathCounterfactualRequirementReasons}
            temporalSemantics={pathTemporalSemantics}
            strictTemporalOrder={pathStrictTemporalOrder}
            candidateCount={typedPathCounterfactualCandidateCount}
            excludedCandidateCount={typedPathCounterfactualExcludedCandidateCount}
            proposals={typedPathCounterfactualProposals}
            hasRun={typedPathCounterfactualHasRun}
            error={typedPathCounterfactualError}
            timeMs={typedPathCounterfactualTimeMs}
            whyNot={typedPathCounterfactualWhyNot}
            whyNotError={typedPathCounterfactualWhyNotError}
            edgeTypeSequence={pathEdgeTypeSequence}
            {startNodeId}
            {goalNodeId}
            selectedGroup={selectedGroup}
            {sourceIdByNodeId}
            {sourceIdByEdgeId}
            {nodeLabelById}
            on:run={(event) => dispatch("typedPathCompletion", event.detail)}
            on:criteriaChange={() => dispatch("typedPathCompletionCriteriaChange")}
            on:openData={() => dispatch("openData")}
            on:highlight={(event) => dispatch("highlight", event.detail)}
            on:highlightCounterfactual={(event) => dispatch("highlightCounterfactual", event.detail)}
          />
        {:else}
          <small class="field-note">The temporal diagnosis considers only observed edges; the temporal counterfactual separately uses the intervals and costs declared for candidate edges.</small>
          <TypedPathCounterfactualPanel
            running={running}
            enabled={typedPathCounterfactualEnabled}
            requirementReasons={!typedPathTemporalRequirementsAvailable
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
            whyNot={undefined}
            whyNotError=""
            edgeTypeSequence={pathEdgeTypeSequence}
            {startNodeId}
            {goalNodeId}
            selectedGroup={selectedGroup}
            {sourceIdByNodeId}
            {sourceIdByEdgeId}
            {nodeLabelById}
            on:run={(event) => dispatch("typedPathCompletion", event.detail)}
            on:criteriaChange={() => dispatch("typedPathCompletionCriteriaChange")}
            on:openData={() => dispatch("openData")}
            on:highlight={(event) => dispatch("highlight", event.detail)}
            on:highlightCounterfactual={(event) => dispatch("highlightCounterfactual", event.detail)}
          />
        {/if}
      {/if}
      {#if task !== "minimumEdgeSeparator" && task !== "minimumCostEdgeSeparator"}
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
      {#if provenanceScenarioCount > 1 && (task === "components" || task === "weakComponents" || task === "strongComponents")}
        <label>
          Reference node for the comparison
          <SearchableNodeSelect
            id="component-scenario-reference-node"
            bind:value={componentScenarioTargetNodeId}
            options={componentScenarioSearchOptions}
            ariaLabel="Search for the reference node for the comparison"
            placeholder="Search for a reference node…"
            required
          />
        </label>
        {#if !componentScenarioTargetNodeId}
          <small id="component-scenario-reference-readiness" class="field-note scenario-readiness-note">Choose the reference node to enable the component comparison.</small>
        {/if}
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
        <small class="field-note">The selected group limits the removable nodes; the two terminals stay protected. {directedGraph ? "Paths follow edges in the declared direction." : "Ties are undirected."}</small>
      {/if}
      {#if task === "minimumCostNodeSeparator"}
        <small class="field-note">In Data → Advanced mapping, assign a positive integer cost to each removable node; the terminals stay protected.</small>
        <details class="field-note separator-configuration-details">
          <summary>Cost details</summary>
          <p>The result minimizes the sum of the costs, within the safe numeric limit. The cost does not replace descriptive attributes. {directedGraph ? "Paths follow edges in the declared direction." : "Ties are undirected."}</p>
        </details>
      {/if}
      {#if task === "minimumEdgeSeparator"}
        <small class="field-note">The task removes the fewest edge records. {directedGraph ? "Paths follow the declared direction." : "Each undirected record can be traversed in both directions."} Parallel edges count as distinct records; the weight is not interpreted as a removal cost.</small>
      {/if}
      {#if task === "minimumCostEdgeSeparator"}
        <small class="field-note">Minimizes the sum of the edge removal costs. In Data, open Advanced mapping and map "Edge removal cost" to a field with a positive integer for each edge. The cost remains distinct from the relationship weight. {directedGraph ? "Paths follow the declared direction." : "Each undirected record can be traversed in both directions."}</small>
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
        <small class="field-note">0 means no limit. Configured pair constraints (together or separate):  {configuredCommunityPairCount}. {communityUsesEdgeWeights ? "Weighted modularity with the values mapped onto edges." : "Unweighted modularity."} Edges must be undirected.</small>
        {#if configuredCommunityAttributeBoundCount > 0}
          <small class="field-note">Active composition limits per attribute:  {configuredCommunityAttributeBoundCount}. Each constraint counts the mapped value in a single community; missing values do not count.</small>
        {/if}
        <details class="optional-task-options">
          <summary>Altre opzioni {#if explainCommunityContributions && explainCommunityInfeasibility} · 2 attive{:else if explainCommunityContributions || explainCommunityInfeasibility} · 1 attiva{/if}</summary>
          <label class="checkbox-label">
          <span>Spiegazioni</span>
          <span><input type="checkbox" bind:checked={explainCommunityContributions} />Break down the contribution of each community</span>
        </label>
        {#if explainCommunityContributions}
          <small class="field-note">Shows internal edges, volume, and the full contribution per community; the result explains the partition's score, not its interpretation in the domain.</small>
        {/if}
        <label class="checkbox-label">
          <span>Infeasibility</span>
          <span><input type="checkbox" bind:checked={explainCommunityInfeasibility} />Minimal constraint diagnosis</span>
        </label>
        {#if explainCommunityInfeasibility}
          <small class="field-note">Only if the constraints admit no partitions, a second search identifies the fewest rules to suspend. It keeps the graph and data fixed; each alternative is an unapplied proposal. “All optima” also shows equivalent diagnoses.</small>
        {/if}
        </details>
      {/if}
      {#if task === "kCore"}
        {#if directedGraph}
          <label>
            Directed k-core semantics
            <select bind:value={kCoreMode} required
              aria-invalid={kCoreModeBlocker ? "true" : undefined}
              aria-describedby={kCoreModeBlocker && !running ? "k-core-mode-blocker" : undefined}>
              <option value="" disabled>Scegli la semantica</option>
              <option value="in">Grado entrante</option>
              <option value="out">Grado uscente</option>
              <option value="mutual">Mutual neighbors</option>
            </select>
          </label>
          {#if kCoreModeBlocker && !running}
            <small id="k-core-mode-blocker" class="field-note field-error" role="status" aria-live="polite">{kCoreModeBlocker}</small>
          {/if}
          <small class="field-note">
            Incoming counts predecessors, outgoing counts successors; mutual counts a neighbor only if both edges exist.
          </small>
        {/if}
        <details class="optional-task-options">
          <summary>Altre opzioni {#if includeKCoreNumbers && explainKCoreExclusions} · 2 attive{:else if includeKCoreNumbers || explainKCoreExclusions} · 1 attiva{/if}</summary>
          <label class="checkbox-label">
          <span>Profilo</span>
          <span><input type="checkbox" bind:checked={includeKCoreNumbers} />Core number per node</span>
        </label>
        {#if includeKCoreNumbers}
          <small class="field-note">Indicates the maximum threshold k each node belongs to. The profile is computed on the selected projection and group; it remains distinct from the threshold k-core requested here.</small>
        {/if}
        <label class="checkbox-label">
          <span>Spiegazioni</span>
          <span><input type="checkbox" bind:checked={explainKCoreExclusions} />Show why nodes are removed</span>
        </label>
        {#if explainKCoreExclusions}
          <small class="field-note">Shows, for each removed node, the round and the neighbors remaining in the subgraph. The cost grows with the number of rounds.</small>
        {/if}
        </details>
      {/if}
      {#if task === "kPlex" || task === "dominatingSet" || task === "minimumNodeSeparator" || task === "minimumCostNodeSeparator" || task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator" || task === "communities"}
        <label class="checkbox-label">
          <span>Soluzioni</span>
          <span><input type="checkbox" bind:checked={enumerateAllOptima} />All optima (may take a long time)</span>
        </label>
      {/if}
      {#if task === "maximalKPlex"}
        <label class="checkbox-label">
          <span>Soluzioni</span>
          <span><input type="checkbox" bind:checked={enumerateAllMaximalKPlex} />All maximal k-plexes (may take a long time)</span>
        </label>
        <small class="field-note">Each k-plex satisfies the constraint and cannot be extended by adding another candidate node. Cardinality is not maximized.</small>
      {/if}
      <button type="button" class="run" on:click={requestRun} aria-describedby={structuralRunDescriptionIds} disabled={running || !taskRequirementsAvailable || invalidParameter || invalidKCoreMode || invalidCommunityCounts || invalidTypedPath || (task === "minimumCostNodeSeparator" && !costNodeSeparatorRequirementsAvailable) || (task === "minimumCostEdgeSeparator" && !costEdgeSeparatorRequirementsAvailable) || (task === "communities" && Boolean(communityConfigurationError)) || ((task === "path" || task === "typedPath" || task === "minimumNodeSeparator" || task === "minimumCostNodeSeparator" || task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator") && (!startNodeId || !goalNodeId || ((task === "typedPath" || task === "minimumNodeSeparator" || task === "minimumCostNodeSeparator" || task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator") && startNodeId === goalNodeId)))}>
        {running ? "Computing…" : `Run ${taskLabel}`}
      </button>
      {#if provenanceScenarioCount < 2 && ["kCore", "kPlex", "components", "weakComponents", "strongComponents", "dominatingSet"].includes(task)}
        <small class="field-note scenario-readiness-note">{provenanceScenarioCount === 0
          ? "Define at least two provenance scenarios to compare this analysis."
          : "To compare this analysis, declare at least a second provenance scenario."}</small>
        <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Configure scenarios</button>
      {/if}
      {#if task === "kCore" && provenanceScenarioCount > 1}
        <button
          type="button"
          class="run scenario-run"
          class:running={pendingScenarioComparison === "kCore"}
          on:click={requestScenarioKCoreComparison}
          aria-describedby={structuralScenarioComparisonDescriptionIds}
          disabled={running || !taskRequirementsAvailable || invalidParameter || invalidKCoreMode}
        >
          {pendingScenarioComparison === "kCore" ? "Comparison in progress…" : "Compare the k-core across all scenarios"}
        </button>
        <small class="field-note">Runs the same k, group, and directional semantics on every declared scenario; it also uses the current filters, timeline, and confidence threshold.</small>
      {/if}
      {#if task === "kPlex" && provenanceScenarioCount > 1}
        <button
          type="button"
          class="run scenario-run"
          class:running={pendingScenarioComparison === "kPlex"}
          on:click={requestScenarioKPlexComparison}
          aria-describedby={structuralScenarioComparisonDescriptionIds}
          disabled={running || !taskRequirementsAvailable || invalidParameter || !enumerateAllOptima}
        >
          {pendingScenarioComparison === "kPlex" ? "Comparison in progress…" : "Compare the maximum k-plexes across all scenarios"}
        </button>
        <small id="kplex-scenario-optima-readiness" class="field-note">{#if !enumerateAllOptima}Turn on “All optima” to enable the comparison. {/if}Compares the maximum-cardinality k-plexes in each scenario, with the same parameters.</small>
        <details class="field-note scenario-comparison-details">
          <summary>Comparison details</summary>
          <p>Uses the same k, group, direction, filters, time range, and confidence threshold. The computation limit is shared and the comparison may take time.</p>
        </details>
      {/if}
      {#if provenanceScenarioCount > 1 && (task === "components" || task === "weakComponents" || task === "strongComponents")}
        <button
          type="button"
          class="run scenario-run"
          class:running={pendingScenarioComparison === "components"}
          on:click={requestScenarioComponentComparison}
          aria-describedby={structuralScenarioComparisonDescriptionIds}
          disabled={running || !taskRequirementsAvailable || !componentScenarioTargetNodeId ||
            (task === "components" && !connectedComponentsAvailable) ||
            (task === "weakComponents" && !weakComponentsAvailable) ||
            (task === "strongComponents" && !strongComponentsAvailable)}
        >
          {pendingScenarioComparison === "components" ? "Comparison in progress…" : "Compare the node's component across all scenarios"}
        </button>
        <small class="field-note">Recomputes the components with the same direction, group, filters, time window, and confidence threshold. A node that is not eligible in a scenario remains distinct from a node that is present but separate.</small>
      {/if}
      {#if task === "dominatingSet" && provenanceScenarioCount > 1}
        <button
          type="button"
          class="run scenario-run"
          class:running={pendingScenarioComparison === "dominatingSet"}
          on:click={requestScenarioDominatingSetComparison}
          aria-describedby={structuralScenarioComparisonDescriptionIds}
          disabled={running || !taskRequirementsAvailable || !enumerateAllOptima}
        >
          {pendingScenarioComparison === "dominatingSet" ? "Comparison in progress…" : "Compare the minimum coverings across all scenarios"}
        </button>
        <small id="dominating-set-scenario-optima-readiness" class="field-note">{#if !enumerateAllOptima}Turn on “All optima” to enable the comparison. {/if}Compares the minimum dominating sets across all scenarios, with the same parameters.</small>
        <details class="field-note scenario-comparison-details">
          <summary>Comparison details</summary>
          <p>Uses the same candidate and target groups, filters, time range, and confidence threshold. If a scenario has no covering or the search is incomplete, it shows no partial comparisons. An empty target group has a minimum covering of size zero.</p>
        </details>
      {/if}
    </fieldset>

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
        targetHelp={`The group shown contains at least k distinct neighbors per node. By default, k matches the analysis threshold. You can add only configured candidate edges with both endpoints in the group; this check is undirected and does not consider type or validity intervals.`}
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
        on:openData={() => dispatch("openData")}
        on:run={(event) => dispatch("kCoreMembershipCompletion", {
          targetK: event.detail.target,
          targetNodeId: event.detail.targetNodeId,
          candidateNodeIds: event.detail.cohortNodeIds,
          enumerateAllOptima: event.detail.enumerateAllOptima
        })}
        on:highlight={(event) => dispatch("highlight", event.detail)}
        on:highlightCounterfactual={(event) => dispatch("highlightCounterfactual", event.detail)}
      />
    {/if}

    {#if outcomeMessage}
      <div class="analysis-outcome" role="status" aria-live="polite">
        <strong>Esito</strong>
        <p>{outcomeMessage}</p>
      </div>
    {/if}
    {#if error}
      <AnalysisErrorMessage message={error} />
    {/if}
    {#if task === "dominatingSet" && dominatingSetUncoverableTargetNodeIds.length > 0}
      <section class="dominating-explanation" aria-label="Diagnosis of the impossible covering">
        <strong>Why the covering is impossible</strong>
        <p>These target nodes cannot be covered either by selecting them or through an adjacent candidate node in the current undirected projection.</p>
        <ul>
          {#each visibleUncoverableTargetIds as nodeId (nodeId)}
            <li>
              <button type="button" on:click={() => dispatch("highlight", [nodeId])}>
                {resultNodeLabel(nodeId)}
              </button>
            </li>
          {/each}
        </ul>
        <ResultListPager
          total={dominatingSetUncoverableTargetNodeIds.length}
          visible={visibleUncoverableTargetIds.length}
          pageSize={certificatePageSize}
          label="uncovered target nodes"
          showMore={() => visibleUncoverableTargetLimit += certificatePageSize}
        />
        <button type="button" on:click={exportDominatingSetWhyNot}>Export diagnosis CSV</button>
        <small>The certificate describes a structural limit of the selected groups and edges; it does not suggest changes to the data.</small>
      </section>
    {/if}
    {#if provenanceKCoreComparisonRunning}
      <div class="scenario-status" role="status">{provenanceKCoreComparisonProgress || "Computing the k-core across the declared scenarios…"}</div>
    {/if}
    {#if provenanceKCoreComparisonError}
      <AnalysisErrorMessage message={provenanceKCoreComparisonError} />
    {/if}
    {#if provenanceKCoreComparison}
      <section class="scenario-comparison" aria-label="Stability of the k-core across provenance scenarios">
        <div class="scenario-summary" role="status">
          {#if provenanceKCoreComparison.worldAssumption === "finite-exhaustive-worlds"}
            <strong>{provenanceKCoreComparison.stableNodeIds.length}</strong> present in all k-cores · 
            <strong>{provenanceKCoreBraveOnlyCount}</strong> present in only some · 
            <strong>{provenanceKCoreNotBraveCount}</strong> candidates never present · 
          {:else}
            <strong>{provenanceKCoreComparison.stableNodeIds.length}</strong> nodes present in all scenarios · 
            <strong>{provenanceKCoreBraveOnlyCount}</strong> present but not universal · 
            <strong>{provenanceKCoreNotBraveCount}</strong> candidates never selected · 
          {/if}
          {provenanceKCoreComparison.scenarioCount} scenarios · k={provenanceKCoreComparison.k}
          {#if provenanceKCoreComparison.degreeMode !== "undirected"}
            · grado {provenanceKCoreComparison.degreeMode === "in" ? "entrante" : provenanceKCoreComparison.degreeMode === "out" ? "uscente" : "mutuo"}
          {/if}
        </div>
        <div class="scenario-list">
          {#each visibleProvenanceKCoreScenarios as scenario (scenario.scenarioId)}
            <div class="scenario-row">
              <strong>{scenario.scenarioLabel}</strong>
              <span>{scenario.nodesCount} projected nodes · {scenario.candidateNodeCount} candidates · {scenario.linksCount} edges · core {scenario.coreSize}</span>
              <small>{formatItalianNumber(scenario.timeMs, 1)} ms</small>
            </div>
          {/each}
        </div>
        <ResultListPager
          total={provenanceKCoreComparison.scenarios.length}
          visible={visibleProvenanceKCoreScenarios.length}
          pageSize={scenarioSummaryPageSize}
          label="k-core scenarios"
          showMore={() => visibleKCoreScenarioLimit += scenarioSummaryPageSize}
        />
        <small class="scenario-semantics">
          Group: {provenanceKCoreSelectedGroup || "all"} · minimum confidence: {provenanceKCoreConfidenceThreshold ?? "inactive"}
          {#if provenanceKCoreTimelineWindow} · time window: {provenanceKCoreTimelineWindow}{/if}
        </small>
        <GraphFilterSummary types={provenanceKCoreViewFilters.types} groups={provenanceKCoreViewFilters.groups} degreeFilters={provenanceKCoreViewFilters.degreeFilters} />
        <div class="scenario-membership-heading">
          <strong>Nodes in k-cores</strong>
          <button type="button" on:click={exportScenarioKCoreComparison}>Export CSV</button>
        </div>
        {#if provenanceKCoreComparison.memberships.length === 0}
          <p class="empty">No node appears in a scenario's k-core.</p>
          <small class="empty-next-step">If you expected it, reduce k or review the group, filters, and time window, then repeat the comparison.</small>
        {:else}
          <ul class="scenario-memberships">
            {#each visibleProvenanceKCoreMemberships as membership (membership.nodeId)}
              <li>
                <button type="button" class:stable={membership.stableAcrossEveryScenario} on:click={() => dispatch("highlightScenarioMembership", { kind: "kCore", nodeId: membership.nodeId })}>
                  <span>{resultNodeLabel(membership.nodeId)}</span>
                  <small>ID: {membership.nodeId}</small>
                  <span>Candidate in {membership.candidateScenarioSupportCount}/{provenanceKCoreComparison.scenarioCount} scenarios · in the k-core in {membership.scenarioSupportCount}/{provenanceKCoreComparison.scenarioCount}</span>
                  <strong>{provenanceKCoreComparison.worldAssumption === "finite-exhaustive-worlds"
                    ? membership.stableAcrossEveryScenario
                      ? "Present in all scenario k-cores"
                      : membership.scenarioSupportCount === 0
                        ? "Candidate but never present in a k-core"
                        : "Present in at least one k-core, but not in all"
                    : membership.stableAcrossEveryScenario
                      ? "Present in all scenarios"
                      : membership.scenarioSupportCount === 0
                        ? "Never selected in the k-core"
                        : membership.stableAcrossEveryEligibleScenario
                          ? "Present whenever eligible"
                          : "Present only in some scenarios"}</strong>
                </button>
              </li>
            {/each}
          </ul>
          <ResultListPager
            total={provenanceKCoreComparison.memberships.length}
            visible={visibleProvenanceKCoreMemberships.length}
            pageSize={scenarioMembershipPageSize}
            label="nodes"
            showMore={() => visibleKCoreMembershipLimit += scenarioMembershipPageSize}
          />
        {/if}
        <small class="scenario-semantics">{provenanceKCoreComparison.worldAssumption === "finite-exhaustive-worlds"
          ? "The k-core is unique per scenario. “Present in at least one” means the node appears in a k-core; “present in all” requires it to appear in every listed scenario. Candidates never present remain visible; nodes outside all candidate domains are not part of the comparison. The outcome presupposes that the listed scenarios are exhaustive and assigns no probability or reliability to the sources."
          : "The k-core is unique for each projection. “Present in all” indicates the intersection of the k-cores of the configured scenarios; “never selected” identifies candidates absent from all cores. “In the domain” indicates that the node is a candidate; “present whenever eligible” indicates that it belongs to the core in all scenarios in which it can participate. This is a deterministic comparison, not a probability or an epistemic conclusion."}</small>
      </section>
    {/if}
    {#if provenanceKPlexComparisonRunning}
      <div class="scenario-status" role="status">{provenanceKPlexComparisonProgress || "Computing the maximum k-plexes across the declared scenarios…"}</div>
    {/if}
    {#if provenanceKPlexComparisonError}
      <AnalysisErrorMessage message={provenanceKPlexComparisonError} />
    {/if}
    {#if provenanceKPlexComparison}
      <section class="scenario-comparison" aria-label="Stability of the maximum k-plexes across provenance scenarios">
        <div class="scenario-summary" role="status">
          {#if provenanceKPlexComparison.worldAssumption === "finite-exhaustive-worlds"}
            <strong>{provenanceKPlexComparison.stableNodeIds.length}</strong> present in all maximum k-plexes · 
            <strong>{provenanceKPlexBraveOnlyCount}</strong> present in some · 
            <strong>{provenanceKPlexNotBraveCount}</strong> candidates never selected · 
          {:else}
            <strong>{provenanceKPlexComparison.stableNodeIds.length}</strong> present in all maximum k-plexes · 
            <strong>{provenanceKPlexComparison.nonUniversalNodeIds.length}</strong> not present in all · 
          {/if}
          {provenanceKPlexComparison.scenarioCount} scenarios · s={provenanceKPlexComparison.s} · 
          {provenanceKPlexComparison.totalOptimalAnswerSetCount} maximum k-plexes computed
        </div>
        <div class="scenario-list">
          {#each visibleProvenanceKPlexScenarios as scenario (scenario.scenarioId)}
            <div class="scenario-row">
              <strong>{scenario.scenarioLabel}</strong>
              <span>{scenario.nodesCount} visible nodes · {scenario.candidateNodeCount} candidates · {scenario.linksCount} edges · maximum size {scenario.maximumKPlexSize} ({scenario.maximumKPlexCount} tied solutions)</span>
              <small>{formatItalianNumber(scenario.timeMs, 1)} ms</small>
            </div>
          {/each}
        </div>
        <ResultListPager
          total={provenanceKPlexComparison.scenarios.length}
          visible={visibleProvenanceKPlexScenarios.length}
          pageSize={scenarioSummaryPageSize}
          label="k-plex scenarios"
          showMore={() => visibleKPlexScenarioLimit += scenarioSummaryPageSize}
        />
        <small class="scenario-semantics">
          Group: {provenanceKPlexSelectedGroup || "all"} · minimum confidence: {provenanceKPlexConfidenceThreshold ?? "inactive"}
          {#if provenanceKPlexTimelineWindow} · time window: {provenanceKPlexTimelineWindow}{/if}
        </small>
        <GraphFilterSummary types={provenanceKPlexViewFilters.types} groups={provenanceKPlexViewFilters.groups} degreeFilters={provenanceKPlexViewFilters.degreeFilters} />
        <div class="scenario-membership-heading">
          <strong>Nodes in maximum k-plexes</strong>
          <button type="button" on:click={exportScenarioKPlexComparison}>Export CSV</button>
        </div>
        {#if provenanceKPlexComparison.memberships.length === 0}
          <p class="empty">No candidate node in the compared scenarios.</p>
          <small class="empty-next-step">If you expected comparable nodes, widen the candidate group or review the filters and threshold s, then repeat the comparison.</small>
        {:else}
          <ul class="scenario-memberships">
            {#each visibleProvenanceKPlexMemberships as membership (membership.nodeId)}
              <li>
                <button
                  type="button"
                  class:stable={membership.stableAcrossEveryOptimalAnswerSet}
                  on:click={() => dispatch("highlightScenarioMembership", { kind: "kPlex", nodeId: membership.nodeId })}
                >
                  <span>{resultNodeLabel(membership.nodeId)}</span>
                  <small>ID: {membership.nodeId}</small>
                  <span>Candidate in {membership.candidateScenarioSupportCount}/{provenanceKPlexComparison.scenarioCount} scenarios · present in {membership.scenarioSupportCount}/{provenanceKPlexComparison.scenarioCount} · in {membership.optimalAnswerSetCount}/{membership.totalOptimalAnswerSetCount} maximum k-plexes computed</span>
                  <strong>{provenanceKPlexComparison.worldAssumption === "finite-exhaustive-worlds"
                    ? membership.stableAcrossEveryOptimalAnswerSet
                      ? "Present in all maximum k-plexes of every scenario"
                      : membership.optimalAnswerSetCount === 0
                        ? "Never present in a maximum k-plex"
                        : "Present in at least one maximum k-plex, but not in all"
                    : membership.stableAcrossEveryOptimalAnswerSet
                      ? "Present in all maximum k-plexes"
                      : membership.optimalAnswerSetCount === 0 ? "Never selected in a maximum k-plex" : "Not present in all maximum k-plexes"}</strong>
                </button>
              </li>
            {/each}
          </ul>
          <ResultListPager
            total={provenanceKPlexComparison.memberships.length}
            visible={visibleProvenanceKPlexMemberships.length}
            pageSize={scenarioMembershipPageSize}
            label="nodes"
            showMore={() => visibleKPlexMembershipLimit += scenarioMembershipPageSize}
          />
        {/if}
        <small class="scenario-semantics">{provenanceKPlexComparison.worldAssumption === "finite-exhaustive-worlds"
          ? "For each scenario, all maximum-cardinality k-plexes are compared, including tied ones. “Present in all” requires the node to appear in every maximum of every scenario; “never present” indicates candidates that appear in none. The result presupposes that the listed scenarios are exhaustive and assigns no probability or reliability to the sources. If the search is not complete, the comparison is not shown."
          : "For each scenario, all maximum-cardinality k-plexes are compared. “Present in all” requires presence in every maximum; “never selected” indicates candidates absent from all. The number of maxima is not a probability. If the search does not finish or is not complete, the comparison shows no partial results."}</small>
      </section>
    {/if}
    {#if provenanceComponentComparisonRunning}
      <div class="scenario-status" role="status">{provenanceComponentComparisonProgress || "Computing the components across the declared scenarios…"}</div>
    {/if}
    {#if provenanceComponentComparisonError}
      <AnalysisErrorMessage message={provenanceComponentComparisonError} />
    {/if}
    {#if provenanceComponentComparison}
      <section class="scenario-comparison" aria-label="Stability of the component across provenance scenarios">
        <div class="scenario-summary" role="status">
          Reference node: <strong>{resultNodeLabel(provenanceComponentComparison.targetNodeId)}</strong> ·
          eligible in <strong>{provenanceComponentComparison.targetEligibleScenarioCount}/{provenanceComponentComparison.scenarioCount}</strong> scenarios · 
          {#if provenanceComponentComparison.worldAssumption === "finite-exhaustive-worlds"}
            same component in all scenarios: <strong>{provenanceComponentComparison.universallySameComponentNodeIds.length}</strong> · in some scenarios: <strong>{provenanceComponentBraveOnlyCount}</strong> · never in the same component: <strong>{provenanceComponentNotBraveCount}</strong> · undefined: <strong>{provenanceComponentUndefinedCount}</strong>
          {:else}
            same component in all scenarios: <strong>{provenanceComponentComparison.universallySameComponentNodeIds.length}</strong> nodes · 
            stable in comparable scenarios only:  <strong>{provenanceComponentComparison.conditionallySameComponentNodeIds.length}</strong>
          {/if}
        </div>
        <div class="scenario-list">
          {#each visibleProvenanceComponentScenarios as scenario (scenario.scenarioId)}
            <div class="scenario-row">
              <strong>{scenario.scenarioLabel}</strong>
              <span>{scenario.projectedNodeCount} projected nodes · {scenario.candidateNodeCount} candidates · {scenario.linksCount} edges · {scenario.componentCount} components</span>
              <span>{scenario.targetEligible ? `Reference node in a component of size ${scenario.targetComponentSize}` : "Reference node not eligible in the projection/group"}</span>
              <small>{formatItalianNumber(scenario.timeMs, 1)} ms</small>
            </div>
          {/each}
        </div>
        <ResultListPager
          total={provenanceComponentComparison.scenarios.length}
          visible={visibleProvenanceComponentScenarios.length}
          pageSize={scenarioSummaryPageSize}
          label="component scenarios"
          showMore={() => visibleComponentScenarioLimit += scenarioSummaryPageSize}
        />
        <small class="scenario-semantics">
          Component type:  {provenanceComponentComparison.task === "components" ? "undirected connected" : provenanceComponentComparison.task === "weakComponents" ? "weakly connected" : "strongly connected"} ·
          group: {provenanceComponentSelectedGroup || "all"} · minimum confidence: {provenanceComponentConfidenceThreshold ?? "inactive"}
          {#if provenanceComponentTimelineWindow} · time window: {provenanceComponentTimelineWindow}{/if}
        </small>
        <GraphFilterSummary types={provenanceComponentViewFilters.types} groups={provenanceComponentViewFilters.groups} degreeFilters={provenanceComponentViewFilters.degreeFilters} />
        <div class="scenario-membership-heading">
          <strong>Nodes in the reference component</strong>
          <button type="button" on:click={exportScenarioComponentComparison}>Export CSV</button>
        </div>
        {#if provenanceComponentComparison.memberships.length === 0}
          <p class="empty">There are no other candidate nodes in the compared scenarios.</p>
          <small class="empty-next-step">If you expected other nodes, review the reference, the candidate group, and the scenario filters, then repeat the comparison.</small>
        {:else}
          <ul class="scenario-memberships">
            {#each visibleProvenanceComponentMemberships as membership (membership.nodeId)}
              <li>
                <button
                  type="button"
                  class:stable={membership.sameComponentInEveryDeclaredScenario}
                  on:click={() => dispatch("highlightScenarioMembership", { kind: "component", nodeId: membership.nodeId })}
                >
                  <span>{resultNodeLabel(membership.nodeId)}</span>
                  <small>ID: {membership.nodeId}</small>
                  <span>In the domain: {membership.candidateScenarioCount}/{provenanceComponentComparison.scenarioCount} · comparable: {membership.comparableScenarioCount}/{provenanceComponentComparison.scenarioCount} · same component: {membership.sameComponentScenarioCount}/{membership.comparableScenarioCount}</span>
                  <strong>{provenanceComponentComparison.worldAssumption === "finite-exhaustive-worlds"
                    ? membership.sameComponentInEveryDeclaredScenario
                      ? "Same component in every scenario"
                      : membership.sameComponentScenarioCount > 0
                        ? "Same component in at least one scenario"
                        : membership.comparableScenarioCount === 0
                          ? "Not comparable: the nodes are not candidates together"
                          : "Never in the same component"
                    : membership.sameComponentInEveryDeclaredScenario
                      ? "Same component in every scenario"
                      : membership.sameComponentInEveryComparableScenario
                        ? "Same component when both are eligible"
                        : membership.comparableScenarioCount === 0
                          ? "No comparable scenario"
                          : membership.sameComponentScenarioCount === 0
                            ? "Never in the same component"
                            : "Variable component"}</strong>
                </button>
                {#if membership.separateComponentScenarioIds.length > 0}
                  <details class="scenario-membership-evidence">
                    <summary>Scenarios with different components ·  {membership.separateComponentScenarioIds.length}</summary>
                    <ProgressiveList items={membership.separateComponentScenarioIds} resetKey={membership} label="scenarios with different components" let:item>
                      <span>{item}</span>
                    </ProgressiveList>
                  </details>
                {/if}
              </li>
            {/each}
          </ul>
          <ResultListPager
            total={provenanceComponentComparison.memberships.length}
            visible={visibleProvenanceComponentMemberships.length}
            pageSize={scenarioMembershipPageSize}
            label="nodes"
            showMore={() => visibleComponentMembershipLimit += scenarioMembershipPageSize}
          />
        {/if}
        <small class="scenario-semantics">{provenanceComponentComparison.worldAssumption === "finite-exhaustive-worlds"
          ? "“In the same component in at least one scenario” requires both nodes to be candidates and to share the component in one case. “In all” requires the same relationship in every scenario. If the reference is not eligible in a scenario, the relationship is undefined and is not equivalent to being in different components. The outcome presupposes that the list is exhaustive and assigns no probability to the sources."
          : "The comparison requires a component computed for each scenario. A case is comparable only if both nodes are candidates; a node that is absent, excluded by the filters, or outside the group is not counted as separate. “In all” requires joint eligibility in every scenario. The counts are deterministic, not probabilities or reliability of the sources."}</small>
      </section>
    {/if}
    {#if provenanceDominatingSetComparisonRunning}
      <div class="scenario-status" role="status">{provenanceDominatingSetComparisonProgress || "Computing the minimum coverings across the declared scenarios…"}</div>
    {/if}
    {#if provenanceDominatingSetComparisonError}
      <AnalysisErrorMessage message={provenanceDominatingSetComparisonError} />
    {/if}
    {#if provenanceDominatingSetScenarioWhyNot}
      <section class="dominating-explanation" aria-label="Diagnosis of the covering in the scenario">
        <strong>Target nodes not covered in the scenario:  {provenanceDominatingSetScenarioWhyNot.scenarioLabel}</strong>
        <p>No node of the candidate group covers these nodes in the selected scenario.</p>
        <ul>
          {#each visibleScenarioUncoverableTargetIds as nodeId (nodeId)}
            <li>
              <button type="button" on:click={() => dispatch("highlight", [nodeId])}>
                {resultNodeLabel(nodeId)}
              </button>
            </li>
          {/each}
        </ul>
        <ResultListPager
          total={provenanceDominatingSetScenarioWhyNot.uncoverableTargetNodeIds.length}
          visible={visibleScenarioUncoverableTargetIds.length}
          pageSize={certificatePageSize}
          label="uncovered target nodes"
          showMore={() => visibleScenarioUncoverableTargetLimit += certificatePageSize}
        />
        <small>
          Scenario ID: {provenanceDominatingSetScenarioWhyNot.scenarioId} · declared sources: {provenanceDominatingSetScenarioWhyNot.scenarioSources.length || "none"} · candidates: {provenanceDominatingSetScenarioWhyNot.candidateGroup || "all"} · targets: {provenanceDominatingSetScenarioWhyNot.targetGroup || "all"}
          {#if provenanceDominatingSetScenarioWhyNot.confidenceThreshold !== null} · minimum confidence: {provenanceDominatingSetScenarioWhyNot.confidenceThreshold}{/if}
          {#if provenanceDominatingSetScenarioWhyNot.timelineWindow} · time window: {provenanceDominatingSetScenarioWhyNot.timelineWindow}{/if}
        </small>
        <GraphFilterSummary
          types={provenanceDominatingSetScenarioWhyNot.viewFilters.types}
          groups={provenanceDominatingSetScenarioWhyNot.viewFilters.groups}
          degreeFilters={provenanceDominatingSetScenarioWhyNot.viewFilters.degreeFilters}
        />
        {#if provenanceDominatingSetScenarioWhyNot.scenarioSources.length > 0}
          <details class="scenario-source-evidence">
            <summary>Scenario sources</summary>
            <ProgressiveList items={provenanceDominatingSetScenarioWhyNot.scenarioSources} resetKey={provenanceDominatingSetScenarioWhyNot} label="scenario sources" let:item>
              <span>{item}</span>
            </ProgressiveList>
          </details>
        {/if}
        <button type="button" on:click={exportScenarioDominatingSetWhyNot}>Export scenario diagnosis CSV</button>
        <small>The overall comparison remains discarded; this certificate describes only the verified reason for the scenario that blocked the comparison.</small>
      </section>
    {/if}
    {#if provenanceDominatingSetComparison}
      <section class="scenario-comparison" aria-label="Comparison of minimum coverings across provenance scenarios">
        <div class="scenario-summary" role="status">
          Scenarios: <strong>{provenanceDominatingSetComparison.scenarioCount}</strong> · 
          the minimum size is reported for each scenario in the list below · 
          {#if provenanceDominatingSetComparison.worldAssumption === "finite-exhaustive-worlds"}
            selected in all minimum coverings:  <strong>{provenanceDominatingSetComparison.universallySelectedNodeIds.length}</strong> ·
            in some but not all:  <strong>{provenanceDominatingSetBraveOnlyCount}</strong> · never selected:  <strong>{provenanceDominatingSetNotBraveCount}</strong> ·
          {:else}
            nodes selected in all minimum coverings of every scenario:  <strong>{provenanceDominatingSetComparison.universallySelectedNodeIds.length}</strong> ·
          {/if}
          minimum coverings compared:  <strong>{provenanceDominatingSetComparison.totalMinimumSetCount}</strong>
        </div>
        <div class="scenario-list">
          {#each visibleProvenanceDominatingScenarios as scenario (scenario.scenarioId)}
            <div class="scenario-row">
              <strong>{scenario.scenarioLabel}</strong>
              <span>{scenario.projectedNodeCount} projected nodes · {scenario.candidateNodeCount} candidates · {scenario.targetNodeCount} targets · {scenario.linksCount} edges</span>
              <span>{scenario.targetNodeCount === 0 ? "No target: empty covering" : `Minimum coverings: ${scenario.minimumSetCount} of size ${scenario.minimumSetSize}`}</span>
              <small>{formatItalianNumber(scenario.timeMs, 1)} ms</small>
            </div>
          {/each}
        </div>
        <ResultListPager
          total={provenanceDominatingSetComparison.scenarios.length}
          visible={visibleProvenanceDominatingScenarios.length}
          pageSize={scenarioSummaryPageSize}
          label="covering scenarios"
          showMore={() => visibleDominatingScenarioLimit += scenarioSummaryPageSize}
        />
        <small class="scenario-semantics">
          Candidate group: {provenanceDominatingSetCandidateGroup || "all"} · target group: {provenanceDominatingSetTargetGroup || "all"} · minimum confidence: {provenanceDominatingSetConfidenceThreshold ?? "inactive"}
          {#if provenanceDominatingSetTimelineWindow} · time window: {provenanceDominatingSetTimelineWindow}{/if}
        </small>
        <GraphFilterSummary types={provenanceDominatingSetViewFilters.types} groups={provenanceDominatingSetViewFilters.groups} degreeFilters={provenanceDominatingSetViewFilters.degreeFilters} />
        <div class="scenario-membership-heading">
          <strong>Nodes in the minimum coverings</strong>
          <button type="button" on:click={exportScenarioDominatingSetComparison}>Export CSV</button>
        </div>
        {#if provenanceDominatingSetComparison.memberships.length === 0}
          <p class="empty">There are no nodes eligible as candidates in at least one scenario.</p>
          <small class="empty-next-step">Review the candidate group, the target group, and the scenario filters, then repeat the comparison.</small>
        {:else}
          <ul class="scenario-memberships">
            {#each visibleProvenanceDominatingMemberships as membership (membership.nodeId)}
              <li>
                <button
                  type="button"
                  class:stable={membership.selectedInEveryScenarioMinimumSet}
                  on:click={() => dispatch("highlightScenarioMembership", { kind: "dominatingSet", nodeId: membership.nodeId })}
                >
                  <span>{resultNodeLabel(membership.nodeId)}</span>
                  <small>ID: {membership.nodeId}</small>
                  <span>Candidate in {membership.candidateScenarioCount}/{provenanceDominatingSetComparison.scenarioCount} scenarios · selected in {membership.selectedMinimumSetCount}/{membership.totalComparableMinimumSetCount} comparable minimum coverings</span>
                  <strong>{provenanceDominatingSetComparison.worldAssumption === "finite-exhaustive-worlds"
                    ? membership.selectedInEveryScenarioMinimumSet
                      ? "Selected in all minimum coverings of every scenario"
                      : membership.selectedMinimumSetCount === 0
                        ? "Never selected in a minimum covering"
                        : "Selected in at least one minimum covering, but not in all"
                    : membership.selectedInEveryScenarioMinimumSet
                      ? "In every minimum covering of every scenario"
                      : membership.selectedInEveryComparableMinimumSet
                        ? "In every minimum covering when a candidate"
                        : membership.selectedMinimumSetCount === 0
                          ? "Never selected in a minimum covering"
                          : "Selection varies across minimum coverings"}</strong>
                </button>
                {#if membership.optimalScenarioIds.length > 0}
                  <details class="scenario-membership-evidence">
                    <summary>Scenarios with a minimum covering that includes the node ·  {membership.optimalScenarioIds.length}</summary>
                    <ProgressiveList items={membership.optimalScenarioIds} resetKey={membership} label="scenarios with a minimum covering" let:item>
                      <span>{item}</span>
                    </ProgressiveList>
                  </details>
                {/if}
              </li>
            {/each}
          </ul>
          <ResultListPager
            total={provenanceDominatingSetComparison.memberships.length}
            visible={visibleProvenanceDominatingMemberships.length}
            pageSize={scenarioMembershipPageSize}
            label="nodes"
            showMore={() => visibleDominatingMembershipLimit += scenarioMembershipPageSize}
          />
        {/if}
        <small class="scenario-semantics">{provenanceDominatingSetComparison.worldAssumption === "finite-exhaustive-worlds"
          ? "The comparison includes all minimum coverings of every scenario. “Selected in at least one” means the node appears in at least one solution; “in all” requires presence in every minimum covering of every scenario. Nodes outside the candidate domains are not part of the comparison. The outcome presupposes that the list is exhaustive and assigns no probability to the sources. If a feasible covering is missing or the search is incomplete, no result is shown."
          : "“In every scenario” requires the node to be a candidate in all scenarios and to belong to every minimum covering. “When a candidate” excludes cases in which the group or the projection do not make it selectable. The counts describe the structure of the solutions, not probability, importance, or recommendations. Each solution is verified against the candidates, the target nodes, and the edges of the scenario; if a computation is incomplete, the comparison is discarded."}</small>
      </section>
    {/if}
    {#if task === "path" && pathNoRouteCertificate}
      <div class="path-minimality-explanation" aria-live="polite">
        <strong>Why no path exists within {pathNoRouteCertificate.maximumLength} {countForm(pathNoRouteCertificate.maximumLength, "edge", "edges")}</strong>
        <p>The destination is not reachable from the source within the limit in the selected projection and group.</p>
        <details>
          <summary>Reachable nodes for each limit</summary>
          <ol>
            {#each pathNoRouteCertificate.reachableByDepth as layer}
              <li>
                <strong>≤ {layer.depth} · {layer.nodeIds.length} reachable nodes</strong>
                <ProgressiveList items={layer.nodeIds} resetKey={layer} label={`nodes reachable within ${layer.depth} edges`} let:item>
                  <span>{resultNodeLabel(item)}</span>
                </ProgressiveList>
              </li>
            {/each}
          </ol>
        </details>
        <small>Reachability is computed on the allowed nodes, respecting the declared direction and the maximum limit.</small>
        <button type="button" on:click={exportPathNoRouteCSV}>Export path diagnosis CSV</button>
      </div>
    {/if}
    {#if task === "typedPath" && typedPathNoRouteCertificate}
      <div class="path-minimality-explanation" aria-live="polite">
        {#if "temporalSemantics" in typedPathNoRouteCertificate}
          <strong>Why no simple typed temporal path exists</strong>
          {#if typedPathNoRouteCertificate.goalReachableAsWalk}
            <p>A complete temporal path reaches the goal by revisiting {typedPathNoRouteCertificate.repeatedNodeIds.length} nodes. A separate check confirms that no simple path with the same semantics exists.</p>
            {#if typedPathNoRouteCertificate.repeatedNodeIds.length > 0}
              <div class="path-sequence">
                <strong>Revisited nodes ·  {typedPathNoRouteCertificate.repeatedNodeIds.length}</strong>
                <ProgressiveList items={typedPathNoRouteCertificate.repeatedNodeIds} resetKey={typedPathNoRouteCertificate} label="revisited nodes" let:item>
                  <span>{resultNodeLabel(item)}</span>
                </ProgressiveList>
              </div>
            {/if}
          {:else if typedPathNoRouteCertificate.firstBlockedStep !== undefined}
            <p>The longest temporal path with repetitions covers {typedPathNoRouteCertificate.maximumPrefixLength} {typedPathNoRouteCertificate.maximumPrefixLength === 1 ? "step" : "steps"}; step {typedPathNoRouteCertificate.firstBlockedStep} ({typedPathNoRouteCertificate.edgeTypeSequence[typedPathNoRouteCertificate.firstBlockedStep - 1]}) does not extend under the selected temporal constraints.</p>
          {:else}
            <p>The complete sequence can be traversed as a temporal path with repetitions, but it does not reach the final terminal {resultNodeLabel(goalNodeId)}.</p>
          {/if}
          {#if typedPathNoRouteCertificate.temporalSemantics === "coValid" && typedPathNoRouteCertificate.commonTimeValue !== undefined}
            <p>Common instant of the witness:  {displayMappedTime(typedPathNoRouteCertificate.commonTimeValue)}.</p>
          {:else if typedPathNoRouteCertificate.temporalSemantics === "orderedByStart"}
            {@const orderedStartTimes = typedPathNoRouteCertificate.startTimeValuesByStep ?? []}
            {#if orderedStartTimes.length > 0}
              <details class="path-sequence">
                <summary>Validity start times per step ·  {orderedStartTimes.length}</summary>
                <ProgressiveList items={orderedStartTimes} resetKey={typedPathNoRouteCertificate} label="validity start times in the witness" let:item let:index>
                  <span>Step {index + 1}:  {displayMappedTime(item)}</span>
                </ProgressiveList>
              </details>
            {:else}
              <p>The temporal witness contains no steps.</p>
            {/if}
          {/if}
          <ol>
            {#each typedPathNoRouteCertificate.walk.edgeIdsByStep as edgeIds, step}
              <li>
                <strong>{resultNodeLabel(typedPathNoRouteCertificate.walk.nodeIds[step])} → {resultNodeLabel(typedPathNoRouteCertificate.walk.nodeIds[step + 1])} · {typedPathNoRouteCertificate.edgeTypeSequence[step]}</strong>
                <ProgressiveList items={edgeIds} resetKey={typedPathNoRouteCertificate} label={`edge records of step ${step + 1}`} let:item>
                  <span>{sourceIdByEdgeId[item] ?? item}</span>
                </ProgressiveList>
              </li>
            {/each}
          </ol>
          <small>This is an explanation of the longest temporal path with repetitions in the declared projection, direction, group, and semantics. The intervals do not necessarily represent event dates.</small>
          <button type="button" on:click={highlightTypedPathNoRouteWitness}>Highlight the temporal witness in the graph</button>
        {:else}
          <strong>Why no simple typed path exists</strong>
          {#if typedPathNoRouteCertificate.goalReachableAsWalk}
            <p>The sequence reaches the final terminal if repetitions are allowed. The search did not find a simple path: every typed path connecting these terminals must therefore revisit at least one node.</p>
          {:else if typedPathNoRouteCertificate.firstEmptyStep !== undefined}
            <p>No node is reachable after step {typedPathNoRouteCertificate.firstEmptyStep} ({typedPathNoRouteCertificate.edgeTypeSequence[typedPathNoRouteCertificate.firstEmptyStep - 1]}). The previous levels show the traversable prefixes.</p>
          {:else}
            <p>The sequence does not reach the final terminal; the last level shows where prefix reachability ends.</p>
          {/if}
          <details>
            <summary>Nodes reachable after each prefix</summary>
            <ol>
              {#each typedPathNoRouteCertificate.reachableByStep as layer}
                <li>
                  <strong>{layer.step === 0 ? "Start" : `After step ${layer.step} (${typedPathNoRouteCertificate.edgeTypeSequence[layer.step - 1]})`} · {layer.nodeIds.length} nodes</strong>
                  {#if layer.nodeIds.length > 0}
                    <ProgressiveList items={layer.nodeIds} resetKey={typedPathNoRouteCertificate} label={`nodes reachable after step ${layer.step}`} let:item>
                      <span>{resultNodeLabel(item)}</span>
                    </ProgressiveList>
                  {:else}
                    <span>no nodes</span>
                  {/if}
                </li>
              {/each}
            </ol>
          </details>
          <small>The recursive search follows the types in the declared order, the graph direction, and the candidate group; it allows repetitions only to check whether simplicity is the only obstacle.</small>
        {/if}
        <button type="button" on:click={exportTypedPathNoRouteCSV}>Export typed path diagnosis CSV</button>
      </div>
    {/if}
    {#if task === "communities" && communityConfigurationError}
        <AnalysisErrorMessage message={communityConfigurationError} />
    {/if}
    {#if task === "communities" && (communityConstraintDiagnoses.length > 0 || communityConstraintDiagnosisError)}
      <section class="community-constraint-diagnosis" aria-labelledby="community-diagnosis-title">
        <h3 id="community-diagnosis-title">Diagnosis of community constraints</h3>
        <p>Lists the suspensions of minimum total cost per category (default weight 1). It does not modify the data and does not establish which constraints are wrong.</p>
        {#if communityConstraintDiagnosisError}
          <AnalysisErrorMessage message={"Diagnosis unavailable: " + communityConstraintDiagnosisError} />
        {/if}
        {#if communityConstraintDiagnoses.length > 0}
          <small>{communityConstraintDiagnosesAllEnumerated ? "All minimum diagnoses with equal configured total cost are shown." : "One minimum-cost diagnosis is shown; equivalent alternatives may exist. Turn on All optima to show them."}</small>
          {#each visibleCommunityConstraintDiagnoses as diagnosis, diagnosisIndex}
            {@const visibleConstraints = diagnosis.relaxedConstraints.slice(0, visibleRelaxedConstraintLimits[diagnosisIndex] ?? certificatePageSize)}
            {@const visibleDiagnosisCommunities = diagnosis.partition.communities.slice(0, visibleDiagnosisPartitionLimits[diagnosisIndex] ?? certificatePageSize)}
            <div class="community-constraint-diagnosis-item">
              <strong>Alternative {diagnosisIndex + 1} · total cost {diagnosis.relaxationCost} · suspend {diagnosis.relaxedConstraintCount} {countForm(diagnosis.relaxedConstraintCount, "rule", "rules")}</strong>
              <ul>
                {#each visibleConstraints as constraint (constraint.id)}
                  <li>
                    {#if (constraint.nodeIds ?? []).length > 0}
                      <button type="button" on:click={() => dispatch("highlight", constraint.nodeIds ?? [])}>{communityConstraintLabel(constraint)} (cost {constraint.relaxationCost})</button>
                    {:else}
                      {communityConstraintLabel(constraint)} (cost {constraint.relaxationCost})
                    {/if}
                  </li>
                {/each}
              </ul>
              <ResultListPager
                total={diagnosis.relaxedConstraints.length}
                visible={visibleConstraints.length}
                pageSize={certificatePageSize}
                label="regole sospese"
                showMore={() => showMoreRelaxedConstraints(diagnosisIndex)}
              />
              <details>
                <summary>Example feasible partition after the suspension</summary>
                <ol>
                  {#each visibleDiagnosisCommunities as community, communityIndex}
                    <li>
                      <button type="button" on:click={() => dispatch("highlight", community)}>Community {communityIndex + 1} · {community.length} nodes</button>
                      <details>
                        <summary>Node list</summary>
                        <ProgressiveList items={community} resetKey={diagnosis} label="nodes of the proposed partition" let:item>
                          <span>{resultNodeLabel(item)}</span>
                        </ProgressiveList>
                      </details>
                    </li>
                  {/each}
                </ol>
                <ResultListPager
                  total={diagnosis.partition.communities.length}
                  visible={visibleDiagnosisCommunities.length}
                  pageSize={certificatePageSize}
                  label="communities"
                  showMore={() => showMoreDiagnosisCommunities(diagnosisIndex)}
                />
              </details>
            </div>
          {/each}
          <ResultListPager
            total={communityConstraintDiagnoses.length}
            visible={visibleCommunityConstraintDiagnoses.length}
            pageSize={communityDiagnosisPageSize}
            label="diagnosi"
            showMore={() => visibleCommunityDiagnosisLimit += communityDiagnosisPageSize}
          />
          <button type="button" on:click={exportCommunityConstraintDiagnoses}>Export diagnosis CSV</button>
          <small>The diagnosis concerns only the declared constraints and the existence of a partition. It does not assess the correctness of the constraints in the domain and is not a recommendation to change them.</small>
        {/if}
      </section>
    {/if}

    {#if resultSets.length > 0 || (task === "communities" && communityPartitions.length > 0)}
      <div class="summary">
        {#if task === "communities"}
          <strong>{communityPartitions.length}</strong> {countForm(communityPartitions.length, "optimal partition", "optimal partitions")} ·
          <strong>Qγ = {formatItalianNumber(modularity, 4)}</strong>
          {#if timeMs !== undefined}<span> · {formatItalianNumber(timeMs, 1)} ms</span>{/if}
          <small>{communityPartitions[0]?.communities.length ?? 0} communities on the undirected projection of {graphNodesCount ?? 0} {countForm(graphNodesCount ?? 0, "node", "nodes")} and {graphLinksCount ?? 0} {countForm(graphLinksCount ?? 0, "edge", "edges")}.</small>
          <small>Exact modularity maximization with γ={communityResolution} {communityResolutionNumerator}/{communityResolutionDenominator}, {communityUsesEdgeWeights ? "weighted with the values mapped onto edges" : "unweighted"}; there may be many partitions with equal modularity.</small>
          <small>{enumerateAllOptima ? "All optimal partitions are shown." : "One optimal partition is shown."}</small>
        {:else if task === "typedPath"}
          <strong>Path of {pathEdgeTypeSequence.length} {countForm(pathEdgeTypeSequence.length, "edge", "edges")}</strong>
          {#if timeMs !== undefined}<span> · {formatItalianNumber(timeMs, 1)} ms</span>{/if}
          <details class="path-sequence">
            <summary>Edge types per step ·  {pathEdgeTypeSequence.length}</summary>
            <ProgressiveList items={pathEdgeTypeSequence} resetKey={pathEdgeTypeSequence} label="path edge types" let:item let:index>
              <span>Step {index + 1}:  {item}</span>
            </ProgressiveList>
          </details>
          {#if pathTemporalSemantics === "static"}
            <small>The records listed below can witness the individual steps between the returned nodes.</small>
          {:else if pathTemporalSemantics === "coValid"}
            <small>All edges are valid together from the first common instant:  {pathCommonTimeValue !== undefined ? displayMappedTime(pathCommonTimeValue) : "unavailable"}.</small>
          {:else}
            <small>The validity start times of the chosen records are {pathStrictTemporalOrder ? "strictly increasing" : "non-decreasing"}.</small>
          {/if}
        {:else if task === "components"}
          <strong>{resultSets.length}</strong> {countForm(resultSets.length, "connected component", "connected components")}
          {#if timeMs !== undefined}<span> · {formatItalianNumber(timeMs, 1)} ms</span>{/if}
          <small>Partition of the induced undirected graph; each group contains the nodes reachable from one another.</small>
        {:else if task === "weakComponents"}
          <strong>{resultSets.length}</strong> {countForm(resultSets.length, "weakly connected component", "weakly connected components")}
          {#if timeMs !== undefined}<span> · {formatItalianNumber(timeMs, 1)} ms</span>{/if}
          <small>Partition of the directed graph obtained by ignoring edge direction; each group is connected on the underlying graph.</small>
        {:else if task === "strongComponents"}
          <strong>{resultSets.length}</strong> {countForm(resultSets.length, "strongly connected component", "strongly connected components")}
          {#if timeMs !== undefined}<span> · {formatItalianNumber(timeMs, 1)} ms</span>{/if}
          <small>Partition by mutual reachability in the induced directed graph; within each group every node reaches all the others following the declared edges.</small>
        {:else if task === "path"}
          <strong>Path of {Math.max(0, resultSize - 1)} {countForm(Math.max(0, resultSize - 1), "edge", "edges")}</strong>
          {#if timeMs !== undefined}<span> · {formatItalianNumber(timeMs, 1)} ms</span>{/if}
          <small>A simple path of minimum length between the chosen nodes, within the limit of {parameter} {countForm(parameter, "edge", "edges")}. In case of ties it shows one{explainPathMinimality ? "; the minimality check is included" : ""}.</small>
        {:else if task === "dominatingSet"}
          <strong>{resultSets.length}</strong> {countForm(resultSets.length, "minimum solution", "minimum solutions")} · 
          <strong>{resultSize}</strong> {countForm(resultSize, "selected node", "selected nodes")}
          {#if timeMs !== undefined}<span> · {formatItalianNumber(timeMs, 1)} ms</span>{/if}
          <small>The set dominates {coverageTargetCount ?? 0} {countForm(coverageTargetCount ?? 0, "visible node", "visible nodes")}{selectedTargetGroup ? ` of group ${selectedTargetGroup}` : ""}; candidates: {selectedGroup || "all nodes"}.</small>
          <small>{enumerateAllOptima ? "All minimum solutions are shown." : "One minimum solution is shown."}</small>
        {:else if task === "minimumNodeSeparator" || task === "minimumCostNodeSeparator"}
          <strong>{resultSets.length}</strong> {countForm(resultSets.length, task === "minimumCostNodeSeparator" ? "minimum-cost solution" : "minimum solution", task === "minimumCostNodeSeparator" ? "minimum-cost solutions" : "minimum solutions")} ·
          <strong>{resultSize}</strong> {countForm(resultSize, "node removed in the witness", "nodes removed in the witness")}
          {#if task === "minimumCostNodeSeparator"}<strong> · total cost {minimumNodeRemovalCost ?? "n/a"}</strong>{/if}
          {#if timeMs !== undefined}<span> · {formatItalianNumber(timeMs, 1)} ms</span>{/if}
          <small>{task === "minimumCostNodeSeparator" ? `Minimizes the sum of the mapped removal costs; candidate domain: ${selectedGroup ? `group ${selectedGroup}` : "all visible nodes"}. The terminals stay protected. ${directedGraph ? "Reachability follows edge direction." : "The projection is undirected."}` : `Minimizes the number of removed nodes; candidate domain: ${selectedGroup ? `group ${selectedGroup}` : "all visible nodes"}. The terminals stay protected. ${directedGraph ? "Reachability follows edge direction." : "The projection is undirected."}`}</small>
          <small>{enumerateAllOptima ? "All minimum solutions are shown." : "One minimum solution is shown."}</small>
        {:else if task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator"}
          <strong>{resultSets.length}</strong> {countForm(resultSets.length, task === "minimumCostEdgeSeparator" ? "minimum-cost solution" : "minimum solution", task === "minimumCostEdgeSeparator" ? "minimum-cost solutions" : "minimum solutions")} ·
          <strong>{resultSize}</strong> {countForm(resultSize, "edge removed in the witness", "edges removed in the witness")}
          {#if task === "minimumCostEdgeSeparator"}<strong> · total cost {minimumCutCost ?? "n/a"}</strong>{/if}
          {#if timeMs !== undefined}<span> · {formatItalianNumber(timeMs, 1)} ms</span>{/if}
          <small>{task === "minimumCostEdgeSeparator" ? `The cost is the sum of the mapped removal costs; the number of edges is secondary. ${directedGraph ? "Reachability follows edge direction." : "Each edge record can be traversed in both directions."}` : `The cut separates the terminals by removing the fewest edge records from the ${directedGraph ?  "current directed projection, following edge direction" : "current undirected projection"}.`}</small>
          <small>{enumerateAllOptima ? "All minimum solutions are shown." : "One minimum solution is shown."}</small>
        {:else}
          <strong>{resultSets.length}</strong> {countForm(resultSets.length, task === "maximalKPlex" ? "maximal k-plex" : "optimal solution", task === "maximalKPlex" ? "maximal k-plexes" : "optimal solutions")} ·
          <strong>{resultSize}</strong> {countForm(resultSize, "node", "nodes")}
          {#if timeMs !== undefined}<span> · {formatItalianNumber(timeMs, 1)} ms</span>{/if}
          {#if task === "kPlex"}
            <small>{describeKPlexMissingTieAllowance(Number(parameter))}</small>
            <small>Non-adjacencies hold for the current projection. {describeNonAdjacencyScope()}</small>
            <small>{enumerateAllOptima ? "All maximum-cardinality solutions are shown." : "One maximum-cardinality solution is shown."}</small>
          {:else if task === "maximalKPlex"}
            <small>{describeKPlexMissingTieAllowance(Number(parameter))}</small>
            <small>Non-adjacencies hold for the current projection. {describeNonAdjacencyScope()}</small>
            <small>The witness is inclusion-maximal: no other candidate node can be added while keeping the property. This does not guarantee maximum cardinality.</small>
            {#if enumerateAllMaximalKPlex}
              <small>All inclusion-maximal k-plexes are shown.</small>
            {:else}
              <small>The witness is proposed by a deterministic greedy construction and then verified for validity and maximality. It is a heuristic result, not the maximum-cardinality k-plex; the order of the nodes may influence the choice.</small>
            {/if}
          {:else}
            <small>Each member has at least {parameter} internal {countForm(parameter, kCoreNeighborSingularLabel, kCoreNeighborLabel)}; the k-core is the maximal induced subgraph that satisfies the constraint.</small>
          {/if}
        {/if}
        <AnalysisCompletionStatus label={completionLabel} />
        {#if graphNodesCount !== undefined && graphLinksCount !== undefined}
          <div>Projection: {graphNodesCount} {countForm(graphNodesCount, "node", "nodes")}, {graphLinksCount} {countForm(graphLinksCount, "edge", "edges")}</div>
        {/if}
        {#if selectedGroup && selectedGroupAppliesToTask}
          <div>Group filter: {selectedGroup} · {selectedGroupNodeCount ?? 0} {countForm(selectedGroupNodeCount ?? 0, "visible node", "visible nodes")}</div>
        {/if}
        {#if task === "kCore" && includeKCoreNumbers && kCoreNumbers}
          <details class="kcore-profile">
            <summary>Core number {Object.keys(kCoreNumbers).length === 1 ? "of the candidate node" : `of the ${Object.keys(kCoreNumbers).length} candidate nodes`}{#if kCoreProfileTimeMs !== undefined} · {formatItalianNumber(kCoreProfileTimeMs, 1)} ms{/if}</summary>
            <small>{#if directedGraph}In the directed graph, the profile uses the selected {kCoreMode === "in" ? "incoming" : kCoreMode === "out" ? "outgoing" : "mutual"} mode.{:else}In the undirected graph, the profile counts internal neighbors.{/if}</small>
            {#each visibleKCoreProfileLevels as level}
              <div class="kcore-profile-level">
                <div class="kcore-profile-level-heading">
                  <strong>Core number {level.coreNumber} · {level.nodeIds.length} {countForm(level.nodeIds.length, "node", "nodes")}</strong>
                  <button type="button" aria-pressed={isCurrentHighlightedWitness(getKCoreNodeIdsAtThreshold(level.coreNumber))} on:click={() => highlightKCoreProfile(level.coreNumber)}>
                    Highlight {level.coreNumber}-core ({getKCoreNodeIdsAtThreshold(level.coreNumber).length} {countForm(getKCoreNodeIdsAtThreshold(level.coreNumber).length, "node", "nodes")})
                  </button>
                </div>
                <span>{(visibleKCoreProfileNodesByNumber[String(level.coreNumber)] ?? []).map((nodeId: string) => resultNodeLabel(nodeId)).join(", ") || "no nodes"}</span>
                <ResultListPager
                  total={level.nodeIds.length}
                  visible={(visibleKCoreProfileNodesByNumber[String(level.coreNumber)] ?? []).length}
                  pageSize={certificatePageSize}
                  label="nodes in the level"
                  showMore={() => visibleKCoreProfileLimits = {
                    ...visibleKCoreProfileLimits,
                    [String(level.coreNumber)]: (visibleKCoreProfileLimits[String(level.coreNumber)] ?? certificatePageSize) + certificatePageSize
                  }}
                />
              </div>
            {/each}
            <ResultListPager
              total={kCoreProfileLevels.length}
              visible={visibleKCoreProfileLevels.length}
              pageSize={certificatePageSize}
              label="core levels"
              showMore={() => visibleKCoreProfileLevelLimit += certificatePageSize}
            />
            <button type="button" on:click={exportKCoreNumbers}>Export core numbers (CSV)</button>
          </details>
        {/if}
        <SolverDiagnosticsDetails
          {workerWasmMemoryStats}
          {clingoTiming}
          {showClingoTiming}
          {clingoStats}
          {showClingoStats}
        />
      </div>

      {#if task === "kPlex"}
        <details
          class="kplex-membership-diagnosis"
          open={Boolean(kPlexMembershipDiagnosis || kPlexMembershipCounterfactual)}
          aria-labelledby="kplex-membership-diagnosis-title"
        >
          <summary id="kplex-membership-diagnosis-title">Appartenenza e aggiunte possibili</summary>
          <p>Compares the size of the best k-plex containing the node with that of the maximum in the network. A gap of zero means the node appears in at least one maximum group; a positive gap means it stays outside all optima. The comparison keeps the same parameters, filters, and group. If you choose “All optima”, membership is checked against the complete list.</p>
          {#if kPlexMembershipDiagnosisRunning}
            <small id="kplex-membership-diagnosis-in-progress" class="scenario-status" role="status" aria-live="polite">Membership check in progress; wait before changing the node or starting another search.</small>
          {/if}
          {#if kPlexMembershipCounterfactualRunning}
            <small id="kplex-membership-counterfactual-in-progress" class="scenario-status" role="status" aria-live="polite">Search for hypothetical additions in progress; wait before changing the node or starting another search.</small>
          {/if}
          {#if kPlexMembershipNodes.length > 0 && kPlexMembershipBlocker && !running && !kPlexMembershipAnalysisRunning}
            <small id="kplex-membership-prerequisite" class="scenario-readiness-note" role="status" aria-live="polite">{kPlexMembershipBlocker}</small>
          {/if}
          {#if kPlexMembershipNodes.length > 0}
            <label>
              Node to explain
              <SearchableNodeSelect
                id="kplex-membership-node"
                bind:value={kPlexMembershipTargetNodeId}
                options={kPlexMembershipSearchOptions}
                ariaLabel="Search for the node to explain"
                placeholder="Search nodes…"
                disabledDescriptionId={kPlexMembershipAnalysisDescriptionIds}
                disabled={running || kPlexMembershipAnalysisRunning}
                on:change={() => dispatch("clearKPlexMembershipDiagnosis")}
              />
            </label>
            <button
              type="button"
              class="run"
              on:click={() => dispatch("diagnoseKPlexMaximumMembership", kPlexMembershipTargetNodeId)}
              aria-describedby={kPlexMembershipAnalysisDescriptionIds || (kPlexMembershipBlocker ? "kplex-membership-prerequisite" : undefined)}
              disabled={running || kPlexMembershipAnalysisRunning || resultSets.length === 0 || !kPlexMembershipTargetNodeId}
            >
              {kPlexMembershipDiagnosisRunning ? "Verifica in corso…" : "Spiega l'appartenenza"}
            </button>
          {:else}
            <small class="empty-next-step" role="status">No node belongs to the candidate domain of the current group. If you expected nodes, review the group and the filters, then recompute the maximum k-plex.</small>
          {/if}
          {#if kPlexMembershipDiagnosisError}
            <AnalysisErrorMessage message={"Diagnosis unavailable: " + kPlexMembershipDiagnosisError} />
          {/if}
          {#if kPlexMembershipDiagnosis && kPlexMembershipDiagnosis.targetNodeId === kPlexMembershipTargetNodeId}
            <div class="membership-diagnosis-result" role="status" aria-live="polite">
              {#if kPlexMembershipAcrossOptimaError}
                <AnalysisErrorMessage message={"Membership not classified: " + kPlexMembershipAcrossOptimaError} />
              {:else if kPlexMembershipEnumerationConflict}
                <div class="error" role="alert">The computations disagree; to be safe, no conclusion about membership is shown.</div>
              {:else}
                <strong>{#if enumerateAllOptima && kPlexMembershipAcrossOptima}
                  {#if kPlexMembershipAcrossOptima.status === "all"}
                    The node appears in all maximum k-plexes.
                  {:else if kPlexMembershipAcrossOptima.status === "some"}
                    The node appears in only some of the maximum k-plexes.
                  {:else}
                    The node does not appear in any maximum k-plex.
                  {/if}
                {:else if kPlexMembershipDiagnosis.outcome === "included-in-maximum"}
                  The node appears in at least one maximum-cardinality k-plex.
                {:else}
                  The node does not appear in any maximum-cardinality k-plex.
                {/if}</strong>
                {#if enumerateAllOptima && kPlexMembershipAcrossOptima}
                  <span>Presence in maximum k-plexes:  {kPlexMembershipAcrossOptima.targetOptimalKplexes}/{kPlexMembershipAcrossOptima.totalOptimalKplexes}; the count is structural, not probabilistic.</span>
                {/if}
                <span>Global optimum: {kPlexMembershipDiagnosis.globalMaximumSize} nodes · maximum including the node: {kPlexMembershipDiagnosis.maximumContainingSize} · difference: {kPlexMembershipDiagnosis.sizeGap}{#if kPlexMembershipDiagnosisTimeMs !== undefined} · {formatItalianNumber(kPlexMembershipDiagnosisTimeMs, 1)} ms{/if}</span>
                <button type="button" on:click={() => dispatch("highlight", kPlexMembershipDiagnosis?.witnessNodeIds ?? [])}>
                  Highlight the witness · {kPlexMembershipDiagnosis.witnessNodeIds.length} nodes
                </button>
                <details class="membership-witness">
                  <summary>List of witness nodes</summary>
                  <ProgressiveList items={kPlexMembershipDiagnosis.witnessNodeIds} resetKey={kPlexMembershipDiagnosis} label="k-plex witness nodes" let:item>
                    <span>{resultNodeLabel(item)}</span>
                  </ProgressiveList>
                </details>
                {#if kPlexMembershipDiagnosis.missingPairs.length > 0}
                  <small>Non-adjacent pairs allowed in the witness, with at most {Math.max(0, parameter - 1)} missing per node:</small>
                  <ul>
                    {#each visibleMembershipMissingPairs as [left, right]}
                      <li>{resultNodeLabel(left)} — {resultNodeLabel(right)}</li>
                    {/each}
                  </ul>
                  <ResultListPager
                    total={kPlexMembershipDiagnosis.missingPairs.length}
                    visible={visibleMembershipMissingPairs.length}
                    pageSize={certificatePageSize}
                    label="non-adjacent pairs"
                    showMore={() => visibleMembershipMissingPairLimit += certificatePageSize}
                  />
                {:else}
                  <small>The witness contains no missing pairs: it is a clique.</small>
                {/if}
                <button type="button" on:click={exportKPlexMaximumMembershipDiagnosis}>Export diagnosis CSV</button>
              {/if}
            </div>
          {/if}
          <section class="kplex-membership-counterfactual" aria-labelledby="kplex-membership-counterfactual-title">
            <h4 id="kplex-membership-counterfactual-title">Which additions would make the node part of a maximum k-plex?</h4>
            <p>The search considers the candidate edges and their costs. A proposal is sufficient if, after the hypothetical additions, the node enters a k-plex of the same maximum cardinality as the overall result. The changes are not applied to the data.</p>
            {#if kPlexMembershipCounterfactualEnabled}
              <small>{kPlexMembershipCounterfactualConfiguredCount} declared edges; at most {MAX_KPLEX_MEMBERSHIP_COUNTERFACTUAL_CANDIDATES} eligible candidates per search, after filters and group.</small>
              {#if kPlexMembershipCounterfactualTimeMs !== undefined}
                <small>Last projection evaluated: {kPlexMembershipCounterfactualCandidateCount} eligible candidates.</small>
              {/if}
              <button
                type="button"
                class="run"
                on:click={() => dispatch("searchKPlexMaximumMembershipCounterfactual", kPlexMembershipTargetNodeId)}
                aria-describedby={kPlexMembershipAnalysisDescriptionIds || (kPlexMembershipBlocker ? "kplex-membership-prerequisite" : undefined)}
                disabled={running || kPlexMembershipAnalysisRunning || resultSets.length === 0 || !kPlexMembershipTargetNodeId}
              >
                {kPlexMembershipCounterfactualRunning ? "Evaluating hypothetical graphs…" : "Find minimum additions"}
              </button>
            {:else}
              <CounterfactualConfigHint
                description="Add candidate edges and their costs in the graph configuration to enable this search."
                on:openData={() => dispatch("openData")}
              />
            {/if}
            {#if kPlexMembershipCounterfactualError}
              <AnalysisErrorMessage message={"Search unavailable: " + kPlexMembershipCounterfactualError} />
            {/if}
            {#if kPlexMembershipCounterfactual?.status === "found"}
              {@const counterfactual = kPlexMembershipCounterfactual.result}
              <div class="membership-diagnosis-result" role="status" aria-live="polite">
                {#if counterfactual.selectedEdges.length === 0}
                  <strong>No addition is needed: the node already belongs to a maximum k-plex.</strong>
                {:else}
                  <strong>The minimum cost found is {counterfactual.totalCost}; the node enters a maximum k-plex of {counterfactual.globalMaximumSize} nodes.</strong>
                {/if}
                <span>Global optimum and maximum including the node: {counterfactual.globalMaximumSize} and {counterfactual.maximumContainingSize}. Candidate subsets evaluated:  {counterfactual.testedCandidateSets}/{counterfactual.candidateCount === 0 ? 1 : 2 ** counterfactual.candidateCount}{#if kPlexMembershipCounterfactualTimeMs !== undefined} · {formatItalianNumber(kPlexMembershipCounterfactualTimeMs, 1)} ms{/if}</span>
                {#if counterfactual.selectedEdges.length > 0}
                  <h5>Selected candidate additions</h5>
                  <div class="selected-edit-list">
                    <ProgressiveList items={counterfactual.selectedEdges} resetKey={counterfactual} pageSize={certificatePageSize} label="selected candidate additions" let:item={edge}>
                      <div class="selected-edit-item">{resultNodeLabel(edge.sourceNodeId)} — {resultNodeLabel(edge.targetNodeId)} · {edge.edgeType} · cost {edge.cost}</div>
                    </ProgressiveList>
                  </div>
                {/if}
                <button type="button" on:click={() => visualizeKPlexMembershipCounterfactual(counterfactual)}>
                  Visualizza modifiche in 2D
                </button>
                <button type="button" on:click={exportKPlexMaximumMembershipCounterfactual}>Export counterfactual CSV</button>
                <small>The 3D view highlights the nodes but preserves the observed topology; the added edges are shown here as hypotheses. The result holds only for this finite set of candidates, this projection, s, and group.</small>
              </div>
            {:else if kPlexMembershipCounterfactual?.status === "not-found"}
              <div class="membership-diagnosis-result" role="status" aria-live="polite">
                <strong>No set among the declared candidates makes the node part of a maximum k-plex.</strong>
                <span>Combinations tried: {kPlexMembershipCounterfactual.testedCandidateSets}; eligible edges:  {kPlexMembershipCounterfactual.candidateCount}{#if kPlexMembershipCounterfactualTimeMs !== undefined} · {formatItalianNumber(kPlexMembershipCounterfactualTimeMs, 1)} ms{/if}</span>
                <small>The result holds for the configured candidate edges and costs. Add or review them in Data, then repeat the search.</small>
                <button type="button" on:click={() => dispatch("openData")}>Review candidate edges in Data</button>
              </div>
            {/if}
          </section>
          <small>The comparison concerns the projection filtered by the active controls and the selected candidate domain; the temporary node focus changes only the view. This is a structural explanation, not a social or historical cause.</small>
        </details>
      {/if}

      {#if task === "communities"}
        <div class="results">
          <div class="results-heading">
            <strong>Optimal partitions and communities</strong>
            <button type="button" on:click={exportResults}>Export CSV</button>
          </div>
          {#if enumerateAllOptima && communityPartitions.length > 0}
            <section class="community-optimum-stability" aria-labelledby="community-stability-title">
              <h3 id="community-stability-title">Co-membership stability</h3>
              <p>Exact comparison among all {communityPartitions.length} optimal partitions for the current projection, resolution, and constraints. The counts are not probabilities and do not describe uncertainty in the data or causality.</p>
              {#if communityStabilityError}
                <AnalysisErrorMessage message={"The summary is unavailable: " + communityStabilityError} />
              {:else if communityCoassignmentSummary}
                <label class="community-stability-node">
                  Reference node
                  <SearchableNodeSelect
                    id="community-stability-reference-node"
                    bind:value={selectedCommunityStabilityNodeId}
                    options={communityStabilitySearchOptions}
                    ariaLabel="Search for the reference node for stability"
                    placeholder="Search nodes…"
                  />
                </label>
                {#if communityCoassignmentSummary.entries.length === 0}
                  <small>The domain contains a single node, so there are no other nodes to compare.</small>
                {:else}
                  <details>
                    <summary>Always in the same community ({communityCoassignmentSummary.entries.filter((entry) => entry.relation === "always").length})</summary>
                    <ul>
                      {#each visibleCommunityCoassignmentEntries.always as entry}
                        <li>{resultNodeLabel(entry.nodeId)} · {entry.sameCommunityOptima}/{entry.totalOptima}</li>
                      {:else}
                        <li>No nodes.</li>
                      {/each}
                    </ul>
                    <ResultListPager
                      total={communityCoassignmentEntries.always.length}
                      visible={visibleCommunityCoassignmentEntries.always.length}
                      pageSize={50}
                      label="nodes"
                      showMore={() => communityCoassignmentVisibleLimit += 50}
                    />
                  </details>
                  <details>
                    <summary>Sometimes in the same community ({communityCoassignmentSummary.entries.filter((entry) => entry.relation === "sometimes").length})</summary>
                    <ul>
                      {#each visibleCommunityCoassignmentEntries.sometimes as entry}
                        <li>{resultNodeLabel(entry.nodeId)} · {entry.sameCommunityOptima}/{entry.totalOptima}</li>
                      {:else}
                        <li>No nodes.</li>
                      {/each}
                    </ul>
                    <ResultListPager
                      total={communityCoassignmentEntries.sometimes.length}
                      visible={visibleCommunityCoassignmentEntries.sometimes.length}
                      pageSize={50}
                      label="nodes"
                      showMore={() => communityCoassignmentVisibleLimit += 50}
                    />
                  </details>
                  <details>
                    <summary>Never in the same community ({communityCoassignmentSummary.entries.filter((entry) => entry.relation === "never").length})</summary>
                    <ul>
                      {#each visibleCommunityCoassignmentEntries.never as entry}
                        <li>{resultNodeLabel(entry.nodeId)} · {entry.sameCommunityOptima}/{entry.totalOptima}</li>
                      {:else}
                        <li>No nodes.</li>
                      {/each}
                    </ul>
                    <ResultListPager
                      total={communityCoassignmentEntries.never.length}
                      visible={visibleCommunityCoassignmentEntries.never.length}
                      pageSize={50}
                      label="nodes"
                      showMore={() => communityCoassignmentVisibleLimit += 50}
                    />
                  </details>
                {/if}
                <button type="button" on:click={exportCommunityCoassignment}>Export co-membership CSV</button>
              {/if}
            </section>

          {/if}
          {#if communityPartitions.length > 0}
            <section class="community-optimum-stability" aria-labelledby="community-pair-membership-title">
              <h3 id="community-pair-membership-title">Co-membership of a pair across optima</h3>
              <p>Checks whether optimal partitions exist with the two nodes together and with the two nodes separate. It uses the same projection, resolution, and constraints as the modularity just computed.</p>
              <div class="community-pair-controls">
                <label>
                  First node
                  <SearchableNodeSelect
                    id="community-pair-first-node"
                    bind:value={selectedCommunityPairLeftNodeId}
                    options={communityStabilitySearchOptions}
                    ariaLabel="Search for the first node of the pair"
                    placeholder="Search for the first node…"
                    disabledDescriptionId={communityPairAnalysisDescriptionIds}
                    disabled={running || communityPairAnalysisRunning}
                    on:change={clearCommunityPairMembershipResult}
                  />
                </label>
                <label>
                  Second node
                  <SearchableNodeSelect
                    id="community-pair-second-node"
                    bind:value={selectedCommunityPairRightNodeId}
                    options={communityPairRightSearchOptions}
                    ariaLabel="Search for the second node of the pair"
                    placeholder="Search for the second node…"
                    disabledDescriptionId={communityPairAnalysisDescriptionIds}
                    disabled={running || communityPairAnalysisRunning}
                    on:change={clearCommunityPairMembershipResult}
                  />
                </label>
                <button
                  type="button"
                  on:click={requestCommunityPairMembership}
                  aria-describedby={communityPairAnalysisDescriptionIds || (communityPairMembershipBlocker ? "community-pair-membership-blocker" : undefined)}
                  disabled={running || communityPairAnalysisRunning || !communityPairMembershipEnabled ||
                    !selectedCommunityPairLeftNodeId || !selectedCommunityPairRightNodeId ||
                    selectedCommunityPairLeftNodeId === selectedCommunityPairRightNodeId}
                >
                  Check the pair's relationship
                </button>
              </div>
              {#if !running && !communityPairAnalysisRunning && communityPairMembershipBlocker}
                <small id="community-pair-membership-blocker" class="field-note" role="status" aria-live="polite">{communityPairMembershipBlocker}</small>
              {/if}
              {#if communityPairMembershipRunning}
                <div id="community-pair-membership-in-progress" class="scenario-status" role="status">Compares the best partitions with the two nodes together and separate within the computation limit.</div>
              {/if}
              {#if communityPairMembershipError}
                  <AnalysisErrorMessage message={communityPairMembershipError} />
              {/if}
              {#if communityPairMembershipResult}
                <div class="scenario-summary" role="status">
                  {#if communityPairMembershipResult.relation === "always"}
                    {resultNodeLabel(communityPairMembershipResult.nodeIds[0])} and {resultNodeLabel(communityPairMembershipResult.nodeIds[1])} are in the same community in every optimum.
                  {:else if communityPairMembershipResult.relation === "sometimes"}
                    The pair {resultNodeLabel(communityPairMembershipResult.nodeIds[0])} and {resultNodeLabel(communityPairMembershipResult.nodeIds[1])} is together in some optima and separate in others.
                  {:else}
                    The pair {resultNodeLabel(communityPairMembershipResult.nodeIds[0])} and {resultNodeLabel(communityPairMembershipResult.nodeIds[1])} is separate in every optimum.
                  {/if}
                  {#if communityPairMembershipTimeMs !== undefined}<span>Computation time:  {formatItalianNumber(communityPairMembershipTimeMs, 1)} ms</span>{/if}
                </div>
                <details class="field-note community-pair-score-details">
                  <summary>Score details</summary>
                  <p>Global optimal score (exact integer value):  {communityPairMembershipResult.globalScaledScore}.</p>
                  <p>
                    Force the pair into the same community: 
                    {#if communityPairMembershipResult.togetherScaledScore === null}
                      no feasible partition.
                    {:else}
                      score {communityPairMembershipResult.togetherScaledScore} (loss {communityPairObjectiveLosses?.togetherScaledLoss ?? "unavailable"}).
                    {/if}
                  </p>
                  <p>
                    Force the pair into separate communities: 
                    {#if communityPairMembershipResult.separateScaledScore === null}
                      no feasible partition.
                    {:else}
                      score {communityPairMembershipResult.separateScaledScore} (loss {communityPairObjectiveLosses?.separateScaledLoss ?? "unavailable"}).
                    {/if}
                  </p>
                  <small>The losses are exact differences of the integer objective for the same projection, resolution, and constraints. They describe the sensitivity to imposing the constraint on the pair; they are not intervention costs, probabilities, or causality.</small>
                </details>
                <button type="button" on:click={exportCommunityPairMembership}>Export pair check CSV</button>
              {/if}
            </section>
            {#if communityTopologyEdgeEdits.length > 0}
              <section class="community-topology-counterfactual" aria-labelledby="community-topology-counterfactual-title">
                <h3 id="community-topology-counterfactual-title">Hypothetical topological changes for the pair</h3>
                <p>
                  Evaluates the candidate edge changes in the project to obtain the required relationship between the nodes. Their cost is distinct from the modularity score; the original graph remains unchanged.
                </p>
                <div class="community-pair-controls">
                  <label>
                    Target relationship
                    <select bind:value={selectedCommunityTopologyTarget} on:change={clearCommunityPairMembershipResult} aria-describedby={communityPairAnalysisDescriptionIds} disabled={running || communityPairAnalysisRunning}>
                      <option value="always">Always together in every optimum</option>
                      <option value="sometimes">Together in some optima</option>
                      <option value="never">Separate in every optimum</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    on:click={requestCommunityTopologyCounterfactual}
                    aria-describedby={communityPairAnalysisDescriptionIds || (communityTopologyCounterfactualBlocker ? "community-topology-counterfactual-blocker" : undefined)}
                    disabled={running || communityPairAnalysisRunning || !communityTopologyCounterfactualEnabled ||
                      !selectedCommunityPairLeftNodeId || !selectedCommunityPairRightNodeId ||
                      selectedCommunityPairLeftNodeId === selectedCommunityPairRightNodeId}
                  >
                    Find minimum-cost changes
                  </button>
                  {#if !running && !communityPairAnalysisRunning && communityTopologyCounterfactualBlocker}
                    <small id="community-topology-counterfactual-blocker" class="field-note" role="status" aria-live="polite">{communityTopologyCounterfactualBlocker}</small>
                  {/if}
                </div>
                {#if communityTopologyCounterfactualRunning}
                  <div id="community-topology-counterfactual-in-progress" class="scenario-status" role="status">The search evaluates changes in order of cost. For each hypothetical graph, it compares the best modularity scores with the two nodes together and separate, within the computation limit.</div>
                {/if}
                {#if communityTopologyCounterfactualError}
                  <AnalysisErrorMessage message={communityTopologyCounterfactualError} />
                {/if}
                {#if communityTopologyCounterfactualResult}
                  {@const result = communityTopologyCounterfactualResult}
                  <div class="community-topology-result">
                    <AnalysisCompletionStatus
                      label={result.selectedEdits.length === 0
                        ? "Relationship already satisfied · no change needed"
                        : "Minimum cost proven · one proposal among any ties"}
                    />
                    <p class="community-topology-relation" role="status" aria-live="polite">
                      {#if result.selectedEdits.length === 0}
                        The required relationship already holds in the current graph: no changes are needed (cost 0).
                      {:else}
                        Relationship verified: <strong>{result.relation === "always" ? "always together" : result.relation === "sometimes" ? "together in some optima" : "always separate"}</strong> with total cost {result.totalEditCost}.
                      {/if}
                    </p>
                    <small class="field-note">
                      Minimum among {result.candidateCount} applicable configured candidates, after {result.testedEditSets} graphs tried.
                      {#if communityTopologyCounterfactualTimeMs !== undefined} · {formatItalianNumber(communityTopologyCounterfactualTimeMs, 1)} ms{/if}
                    </small>
                    <details class="field-note">
                      <summary>Exact modularity values</summary>
                      <p>
                        Ottimo globale Qγ: {result.globalScaledScore}/{result.modularityDenominator}.
                        With the nodes together: {result.togetherScaledScore ?? "not feasible"}/{result.modularityDenominator}.
                        With the nodes separate: {result.separateScaledScore ?? "not feasible"}/{result.modularityDenominator}.
                      </p>
                    </details>
                    {#if result.selectedEdits.length > 0}
                      <div class="selected-edit-list">
                        <ProgressiveList items={result.selectedEdits} resetKey={result} pageSize={certificatePageSize} label="selected changes" let:item={edit}>
                          <div class="selected-edit-item">
                            <strong>{edit.id}</strong> · cost {edit.cost} · 
                            {#if edit.action === "add"}
                              adds {edit.sourceNodeId} — {edit.targetNodeId}{communityUsesEdgeWeights ? ` (weight ${edit.weight})` : ""}
                            {:else}
                              removes edge record {edit.edgeId}
                            {/if}
                          </div>
                        </ProgressiveList>
                      </div>
                    {/if}
                    <small class="field-note">The result returns one solution among any minimum-cost ties. Candidates are configured hypotheses; the outcome is not a relational or causal recommendation.</small>
                  </div>
                  <button type="button" on:click={exportCommunityTopologyCounterfactual}>Export the counterfactual CSV</button>
                  <button type="button" on:click={() => dispatch("highlightCommunityTopologyCounterfactual", result)}>Visualizza modifiche in 2D</button>
                {/if}
              </section>
            {:else}
              <section class="community-topology-counterfactual" aria-label="Counterfactual of the community topology">
                <strong>Hypothetical topological changes for the pair</strong>
                <p>To compare the effect of additions or removals, configure the candidate changes and their costs in the project.</p>
                <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Open Data and configuration</button>
              </section>
            {/if}
          {/if}
          {#each visibleCommunityPartitions as partition, partitionIndex}
            {@const visibleCommunities = partition.communities.slice(
              0,
              visiblePartitionCommunityLimits[partitionIndex] ?? certificatePageSize
            )}
            <div class="community-partition">
              <strong>Partition {partitionIndex + 1} · {partition.communities.length} communities</strong>
              {#each visibleCommunities as community, communityIndex}
                {@const attributeBounds = communityAttributeBoundsFor(community, partition)}
                <div class="community-result">
                    <button type="button" class="result" aria-pressed={isCurrentHighlightedWitness(community)} on:click={() => highlightCommunity(community, partition, partitionIndex, communityIndex)}>
                    <span>{communityIndex + 1}. {community.length} nodes · {community.slice(0, 5).map((nodeId) => resultNodeLabel(nodeId)).join(", ")}{community.length > 5 ? ` · +${community.length - 5} more` : ""}</span>
                    <span class="size">{community.length}</span>
                  </button>
                  <details
                    open={communityDetailsOpen(partitionIndex, communityIndex)}
                    on:toggle={(event) => setCommunityDetailsOpen(partitionIndex, communityIndex, event.currentTarget.open)}
                  >
                    <summary>Node list · {community.length}</summary>
                    {#if communityDetailsOpen(partitionIndex, communityIndex)}
                      <div class="community-node-list">
                        <ProgressiveList items={community} resetKey={community} label="community nodes" let:item>
                          <span>{resultNodeLabel(item)}</span>
                        </ProgressiveList>
                      </div>
                    {/if}
                  </details>
                </div>
                {#if attributeBounds.length > 0}
                  <div class="community-attribute-bounds">
                    <ProgressiveList items={attributeBounds} resetKey={`${partitionIndex}:${communityIndex}`} label={`attribute values of community ${communityIndex + 1}`} let:item={bound}>
                      <small class="field-note">{bound.attribute}={JSON.stringify(bound.value)}: {bound.count} nodes{bound.minimum !== undefined ? ` (min ${bound.minimum})` : ""}{bound.maximum !== undefined ? ` (max ${bound.maximum})` : ""}</small>
                    </ProgressiveList>
                  </div>
                {/if}
              {/each}
              <ResultListPager
                total={partition.communities.length}
                visible={visibleCommunities.length}
                pageSize={certificatePageSize}
                label="communities in the partition"
                showMore={() => visiblePartitionCommunityLimits = {
                  ...visiblePartitionCommunityLimits,
                  [partitionIndex]: (visiblePartitionCommunityLimits[partitionIndex] ?? certificatePageSize) + certificatePageSize
                }}
              />
              {#if explainCommunityContributions && partition.communityContributions}
                {@const visibleContributions = partition.communityContributions.slice(
                  0,
                  visiblePartitionContributionLimits[partitionIndex] ?? certificatePageSize
                )}
                <div class="community-explanation" aria-live="polite">
                  <small>For each community C, the integer contribution is  4·M·q·{communityUsesEdgeWeights ? "Lw(C)" : "L(C)"} − p·{communityUsesEdgeWeights ? "Dw(C)" : "D(C)"}², with γ=p/q={communityResolutionNumerator}/{communityResolutionDenominator}.  {#if communityUsesEdgeWeights}To guarantee precision, the quantities are expressed in units of 1/{communityWeightScaleFactor}; M_s={communityScaledTotalWeight ?? 0}, corresponding to the real total M={communityDisplayTotalWeight ?? communityScaledTotalWeight ?? 0}.{:else}M={communityScaledTotalWeight ?? graphLinksCount ?? 0}.{/if} The sum is {partition.scaledScore} and  Qγ = {partition.scaledScore} / (4·{communityUsesEdgeWeights ? "M_s" : "M"}²·q).</small>
                  <ul>
                    {#each visibleContributions as contribution}
                      {@const contributionKey = `${partitionIndex}:${contribution.communityId}`}
                      {@const supportingEdgeIds = contribution.supportingEdgeIds ?? []}
                      {@const visibleSupportingEdgeIds = supportingEdgeIds.slice(
                        0,
                        visibleCommunityContributionEdgeLimits[contributionKey] ?? certificatePageSize
                      )}
                      {@const members = partition.communities.find((community) => community.includes(contribution.communityId)) ?? []}
                      <li>
                        <button type="button" aria-pressed={isCurrentHighlightedWitness(members)} on:click={() => highlightCommunity(members, partition, partitionIndex, partition.communities.indexOf(members))}>
                          {resultNodeLabel(contribution.communityId)}: {communityUsesEdgeWeights ? `scaled internal weight=${contribution.internalEdgeWeight}, scaled weighted volume=${contribution.volume}${communityWeightScaleFactor > 1 ? ` (unit 1/${communityWeightScaleFactor})` : ""}` : `l=${contribution.internalEdgeCount}, d=${contribution.volume}`}, contribution={contribution.scaledContribution}
                        </button>
                        <details>
                          <summary>{contribution.internalEdgeCount} internal edge records</summary>
                          {#if supportingEdgeIds.length > 0}
                            <ul>
                              {#each visibleSupportingEdgeIds as edgeId}
                                {@const supportingEdgeProvenance = edgeProvenanceEntries([edgeId])}
                                <li>
                                  {sourceIdByEdgeId[edgeId] ?? edgeId}
                                  {#if supportingEdgeProvenance.length > 0}
                                    <details class="result-evidence">
                                      <summary>Declared sources ·  {supportingEdgeProvenance.length}</summary>
                                      <ProgressiveList items={supportingEdgeProvenance} resetKey={edgeId} label="provenance references" let:item>
                                        <span>{item.provenance}</span>
                                      </ProgressiveList>
                                    </details>
                                  {/if}
                                </li>
                              {/each}
                            </ul>
                            <ResultListPager
                              total={supportingEdgeIds.length}
                              visible={visibleSupportingEdgeIds.length}
                              pageSize={certificatePageSize}
                              label="edge records"
                              showMore={() => visibleCommunityContributionEdgeLimits = {
                                ...visibleCommunityContributionEdgeLimits,
                                [contributionKey]: (visibleCommunityContributionEdgeLimits[contributionKey] ?? certificatePageSize) + certificatePageSize
                              }}
                            />
                          {:else}
                            <small>No visible record IDs for this community.</small>
                          {/if}
                        </details>
                      </li>
                    {/each}
                  </ul>
                  <ResultListPager
                    total={partition.communityContributions.length}
                    visible={visibleContributions.length}
                    pageSize={certificatePageSize}
                    label="community contributions"
                    showMore={() => visiblePartitionContributionLimits = {
                      ...visiblePartitionContributionLimits,
                      [partitionIndex]: (visiblePartitionContributionLimits[partitionIndex] ?? certificatePageSize) + certificatePageSize
                    }}
                  />
                  <button type="button" on:click={() => exportCommunityCertificate(partition, partitionIndex)}>Export certificate CSV</button>
                </div>
              {/if}
              {#if explainCommunityContributions && !partition.communityContributions}
                <small>The certificate was not active when this partition was computed. Run the analysis again with the option turned on.</small>
              {/if}
            </div>
          {/each}
          <ResultListPager
            total={communityPartitions.length}
            visible={visibleCommunityPartitions.length}
            pageSize={communityPartitionPageSize}
            label="optimal partitions"
            showMore={() => visibleCommunityPartitionLimit += communityPartitionPageSize}
          />
        </div>
      {:else if resultSets[0].length === 0}
        <p class="empty">{task === "dominatingSet" ? "There are no selected nodes: the target domain is empty." : task === "minimumNodeSeparator" || task === "minimumCostNodeSeparator" ? "The terminals were already disconnected: no nodes need to be removed." : task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator" ? "The terminals were already disconnected: no edges need to be removed." : task === "kCore" ? "The k-core is empty for this threshold." : "No node was returned in the witness."}</p>
        {#if task === "dominatingSet"}
          <small class="empty-next-step">If you expected nodes to cover, review the target group and the filters in View, or check the group mapping in Data.</small>
          <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Review the groups in Data</button>
        {/if}
        {#if task === "kPlex" || task === "maximalKPlex"}
          <small class="empty-next-step">The candidate domain contains no nodes. If you expected nodes, change the group or remove the filters; if the expected group does not appear, check the mapping in Data.</small>
          <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Review the groups in Data</button>
        {/if}
        {#if task === "kCore"}
          <small class="empty-next-step">Review the value of k, the group, and the projection filters, then recompute.</small>
        {/if}
        {#if task === "kCore" && explainKCoreExclusions}
          <div class="kcore-peeling" aria-live="polite">
          <strong>Successive removals of nodes outside the {parameter}-core</strong>
            <p>In each simultaneous round, the candidate nodes with fewer than {parameter} {countForm(parameter, kCoreNeighborSingularLabel, kCoreNeighborLabel)} still active are removed. The order and the neighbors listed match the independent peeling.</p>
            {#if !Object.prototype.hasOwnProperty.call(kCorePeelingBySet, "")}
              <small>The certificate was not requested for this result. Run the k-core again with the option turned on.</small>
            {:else if emptyKcorePeeling.length > 0}
              <ol>
                {#each visibleEmptyKcorePeeling as step}
                  <li>
                    <button type="button" aria-pressed={isCurrentHighlightedWitness([step.nodeId, ...step.survivingNeighborIds])} on:click={() => highlightKCorePeelingStep(step)}>
                      Round {step.round}:  {resultNodeLabel(step.nodeId)} ({step.survivingNeighborIds.length} &lt; {parameter})
                    </button>
                    {#if step.survivingNeighborIds.length > 0}
                      <div class="kcore-supporting-pair-list">
                        <ProgressiveList items={step.supportingPairs} resetKey={step} pageSize={certificatePageSize} label={`neighbors in round ${step.round}`} let:item={pair}>
                          {@const neighborId = pair.sourceNodeId === step.nodeId ? pair.targetNodeId : pair.sourceNodeId}
                          {@const visibleKcoreRecords = visibleKcoreSupportRecords(pair)}
                          <div class="kcore-supporting-pair">
                            <span>{resultNodeLabel(neighborId)}: </span>{#if pair.supportingRecords.length > 0}
                              {#each visibleKcoreRecords as record, recordIndex}{recordIndex > 0 ? ", " : ""}{edgeRecordDescription(record)}{/each}
                              <ResultListPager
                                total={pair.supportingRecords.length}
                                visible={visibleKcoreRecords.length}
                                pageSize={certificatePageSize}
                                label="edge records"
                                showMore={() => showMoreKcoreSupportRecords(pair)}
                              />
                            {:else}
                              adjacency without a resolved source record
                            {/if}
                          </div>
                        </ProgressiveList>
                      </div>
                    {:else}
                      <small>No distinct neighbor was still active.</small>
                    {/if}
                  </li>
                {/each}
              </ol>
              <ResultListPager
                total={emptyKcorePeeling.length}
                visible={visibleEmptyKcorePeeling.length}
                pageSize={certificatePageSize}
                label="removal steps"
                showMore={() => visibleEmptyKcorePeelingLimit += certificatePageSize}
              />
              <button type="button" on:click={exportKcorePeelingExplanation}>Export peeling CSV</button>
            {:else}
              <small>The certificate contains no removal rounds in the candidate domain.</small>
            {/if}
          </div>
        {/if}
        {#if separatorTask && selectedSeparatorReachable.length > 0}
          <div class="separator-explanation" aria-live="polite">
            <strong>Side reachable from the start terminal</strong>
            <p>{resultNodeLabel(startNodeId)} reaches the nodes listed; the final terminal {resultNodeLabel(goalNodeId)} stays outside this side.</p>
            <ul>
              {#each visibleSeparatorReachable as nodeId}
                <li>{resultNodeLabel(nodeId)}</li>
              {/each}
            </ul>
            <ResultListPager
              total={selectedSeparatorReachable.length}
              visible={visibleSeparatorReachable.length}
              pageSize={certificatePageSize}
              label="reachable nodes"
              showMore={() => visibleSeparatorReachableLimit += certificatePageSize}
            />
            <small>The side is recomputed on the graph after the removals. Separation is checked from this partition; the number of removals is minimal according to the analysis criterion.</small>
            <button type="button" on:click={highlightSeparatorReachableSide}>Highlight source side</button>
            <button type="button" on:click={exportSeparatorCertificate}>Export certificate CSV</button>
          </div>
        {/if}
      {:else}
        <div class="results">
          <div class="results-heading">
            <strong>{task === "kPlex" ? "Maximum-cardinality k-plex" : task === "maximalKPlex" ? "Inclusion-maximal k-plexes" : task === "kCore" ? "k-core nodes" : task === "components" ? "Nodes per component" : task === "weakComponents" ? "Nodes per weakly connected component" : task === "strongComponents" ? "Nodes per strongly connected component" : task === "dominatingSet" ? "Selected nodes" : task === "minimumNodeSeparator" || task === "minimumCostNodeSeparator" ? "Removed nodes" : task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator" ? "Removed edges" : task === "typedPath" ? "Typed path and steps" : "Shortest path"}</strong>
            <button type="button" on:click={exportResults}>Export CSV</button>
            {#if task === "path"}
              <button type="button" on:click={exportPathWitnessCSV}>Export witness edges CSV</button>
            {/if}
            {#if separatorTask}
              <button type="button" on:click={exportSeparatorCertificate}>Export certificate CSV</button>
            {/if}
          </div>
          {#each visibleResultSets as nodeSet, index}
            {@const resultSignature = nodeSetSignature(nodeSet)}
            {@const resultPressed = getStructuralResultPressedState(task, resultSignature, {
              activeSeparatorSignature,
              selectedDominatingSignature,
              selectedKcoreSignature,
              selectedKplexSignature,
              selectedResultSignature: nodeSetSignature(highlightedNodeIds)
            })}
            {@const resultProvenanceEntries = edgeProvenanceEntries(nodeSet)}
            <button type="button" class="result" aria-pressed={resultPressed} on:click={() => task === "typedPath" || task === "path"
              ? dispatch("highlightTypedPath", {
                  nodeIds: nodeSet,
                  edgeIds: pathEdgeIdsByStep.flat(),
                  edgeIdsByStep: pathEdgeIdsByStep,
                  resultLabel: task === "path" ? "Selected shortest path" : "Selected typed path",
                  completionLabel
                })
              : task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator" ? highlightEdgeSeparatorSet(nodeSet) : highlightNodeSet(nodeSet)}>
              <span>{index + 1}. {task === "typedPath"
                ? nodeSet.slice(0, 20).map((id) => displayNodeResultLabel(id, nodeLabelById, sourceIdByNodeId)).join(" → ")
                : nodeSet.slice(0, 20).map((id) => task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator"
                  ? sourceIdByEdgeId[id] ?? id
                  : displayNodeResultLabel(id, nodeLabelById, sourceIdByNodeId)).join(", ")}{nodeSet.length > 20 ? ` · +${nodeSet.length - 20} altri` : ""}</span>
              <span class="size">{nodeSet.length}</span>
            </button>
            {#if task === "typedPath" || task === "path"}
              <details class="result-evidence">
                <summary>Path node list ·  {nodeSet.length}</summary>
                <ProgressiveList items={nodeSet} resetKey={resultSignature} label="path nodes" let:item let:index>
                  <span>{index + 1}. {displayNodeResultLabel(item, nodeLabelById, sourceIdByNodeId)}</span>
                </ProgressiveList>
              </details>
            {:else if task === "minimumNodeSeparator" || task === "minimumCostNodeSeparator" || task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator"}
              <details class="result-evidence">
                <summary>{task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator" ? "List of removed edges" : "List of removed nodes"} · {nodeSet.length}</summary>
                <ProgressiveList items={nodeSet} resetKey={resultSignature} label={task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator" ? "removed edges" : "removed nodes"} let:item>
                  <span>{task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator" ? sourceIdByEdgeId[item] ?? item : resultNodeLabel(item)}</span>
                </ProgressiveList>
              </details>
            {/if}
            {#if (task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator") && resultProvenanceEntries.length > 0}
              <details class="result-evidence">
                <summary>Declared sources ·  {resultProvenanceEntries.length} edge records</summary>
                <ProgressiveList items={resultProvenanceEntries} resetKey={resultSignature} label="declared sources of the edges" let:item>
                  <span><code>{item.label}</code>: {item.provenance}</span>
                </ProgressiveList>
              </details>
            {/if}
            {#if task === "typedPath"}
              <ol class="path-edge-witnesses">
                {#each pathEdgeTypeSequence as edgeType, step}
                  {@const stepProvenanceEntries = edgeProvenanceEntries(pathEdgeIdsByStep[step] ?? [])}
                  <li>
                    <strong>{edgeType}</strong>
                    <ProgressiveList items={pathEdgeIdsByStep[step] ?? []} resetKey={resultSignature} label={`edge records of ${edgeType}`} let:item>
                      <span>{sourceIdByEdgeId[item] ?? item}</span>
                    </ProgressiveList>
                    {#if pathTemporalSemantics === "orderedByStart" && pathStartTimeValuesByStep[step] !== undefined}
                      <small> · validity start:  {displayMappedTime(pathStartTimeValuesByStep[step])}</small>
                    {/if}
                    {#if stepProvenanceEntries.length > 0}
                      <details class="result-evidence">
                        <summary>Declared sources · {stepProvenanceEntries.length} records</summary>
                        <ProgressiveList items={stepProvenanceEntries} resetKey={resultSignature} label="declared sources of the step" let:item>
                          <span><code>{item.label}</code>: {item.provenance}</span>
                        </ProgressiveList>
                      </details>
                    {/if}
                  </li>
                {/each}
              </ol>
            {:else if task === "path"}
              <ol class="path-edge-witnesses">
                {#each pathEdgeIdsByStep as edgeIds, step}
                  {@const stepProvenanceEntries = edgeProvenanceEntries(edgeIds)}
                  <li>
                    <strong>{resultNodeLabel(nodeSet[step])} → {resultNodeLabel(nodeSet[step + 1])}</strong>
                    <ProgressiveList items={edgeIds} resetKey={resultSignature} label="edge records of the step" let:item>
                      <span>{sourceIdByEdgeId[item] ?? item}</span>
                    </ProgressiveList>
                    {#if stepProvenanceEntries.length > 0}
                      <details class="result-evidence">
                        <summary>Declared sources · {stepProvenanceEntries.length} records</summary>
                        <ProgressiveList items={stepProvenanceEntries} resetKey={resultSignature} label="declared sources of the step" let:item>
                          <span><code>{item.label}</code>: {item.provenance}</span>
                        </ProgressiveList>
                      </details>
                    {/if}
                  </li>
                {/each}
              </ol>
            {/if}
            {#if task === "path" && pathMinimality}
              <div class="path-minimality-explanation" aria-live="polite">
                <strong>Minimality certificate</strong>
                {#if pathMinimality.pathLength === 0}
                  <p>The path has length zero; there are no paths of lower non-negative length.</p>
                {:else}
                  <p>The destination is not reachable from the source with at most {pathMinimality.pathLength - 1} {countForm(pathMinimality.pathLength - 1, "edge", "edges")} in the selected projection and group.</p>
                  <details>
                    <summary>Reachable sets for each limit</summary>
                    <ol>
                      {#each pathMinimality.reachableByDepth as layer}
                        <li>
                          <strong>≤ {layer.depth} · {layer.nodeIds.length} reachable nodes</strong>
                          <ProgressiveList items={layer.nodeIds} resetKey={pathMinimality} label={`nodes reachable within ${layer.depth} edges`} let:item>
                            <span>{resultNodeLabel(item)}</span>
                          </ProgressiveList>
                        </li>
                      {/each}
                    </ol>
                  </details>
                {/if}
                <small>The closure shows why no shorter solution exists; the path and its edge records show that the returned length is achievable.</small>
                <button type="button" on:click={exportPathMinimalityCSV}>Export certificate CSV</button>
              </div>
            {/if}
          {/each}
          <ResultListPager
            total={resultSets.length}
            visible={visibleResultSets.length}
            pageSize={resultSetPageSize}
            label="witnesses"
            showMore={() => visibleResultSetLimit += resultSetPageSize}
          />
          {#if separatorTask && selectedSeparatorReachable.length > 0}
            <div class="separator-explanation" aria-live="polite">
              <strong>Side reachable from the start terminal</strong>
              <p>{resultNodeLabel(startNodeId)} reaches the nodes listed; the final terminal {resultNodeLabel(goalNodeId)} stays outside this side.</p>
              <ul>
                {#each visibleSeparatorReachable as nodeId}
                  <li>{resultNodeLabel(nodeId)}</li>
                {/each}
              </ul>
              <ResultListPager
                total={selectedSeparatorReachable.length}
                visible={visibleSeparatorReachable.length}
                pageSize={certificatePageSize}
                label="reachable nodes"
                showMore={() => visibleSeparatorReachableLimit += certificatePageSize}
              />
              <small>The certificate verifies that the removals separate the terminals and respect the selected minimum objective.</small>
              <details class="field-note separator-certificate-details">
                <summary>How the separation is verified</summary>
                <p>The reachable side is recomputed on the graph after the removals. In an edge cut, every record crossing the two sides must be removed; in a node separator, every crossing edge must touch a removed node. The selected objective minimizes the number or cost of the removals.</p>
              </details>
              <button type="button" on:click={highlightSeparatorReachableSide}>Highlight source side</button>
            </div>
          {/if}
          {#if (task === "kPlex" || task === "maximalKPlex") && selectedKplexSignature}
            <div class="kplex-explanation" aria-live="polite">
              <strong>Certificato del {parameter}-plex</strong>
              {#if task === "maximalKPlex"}
                <p>No node of the external candidate domain can be added while keeping the property; inclusion-maximality does not claim that this is the largest k-plex.</p>
                {#if selectedKplexMaximality}
                  {#if selectedKplexMaximality.candidateNodeIds.length > 0}
                    <strong>One constraint blocking the addition of each candidate</strong>
                    <ul>
                      {#each visibleMaximalityCandidateIds as candidateNodeId}
                        {@const blocker = selectedKplexMaximality.blockers.find((item) => item.candidateNodeId === candidateNodeId)}
                        <li>
                          <strong>{resultNodeLabel(candidateNodeId)}</strong>
                          {#if blocker}
                            <ul>
                              {#if blocker.reason === "candidate_degree"}
                                <li>has {blocker.candidateMissingDegree} non-neighbors in the selected group (fewer than {parameter} would be needed).</li>
                              {:else}
                                <li>is not adjacent to {resultNodeLabel(blocker.blockingNodeId)}, which already has {blocker.blockingNodeMissingDegree} non-neighbors (the limit is {Math.max(0, Number(parameter) - 1)}).</li>
                              {/if}
                            </ul>
                          {/if}
                        </li>
                      {/each}
                    </ul>
                    <ResultListPager
                      total={selectedKplexMaximality.candidateNodeIds.length}
                      visible={visibleMaximalityCandidateIds.length}
                      pageSize={certificatePageSize}
                      label="excluded candidates"
                      showMore={() => visibleMaximalityCandidateLimit += certificatePageSize}
                    />
                  {:else}
                    <small>There are no other eligible nodes in the search domain: maximality holds with respect to this domain.</small>
                  {/if}
                {/if}
              {/if}
              <p>The following pairs are not adjacent; each node appears in no more than {Math.max(0, Number(parameter) - 1)} {countForm(Math.max(0, Number(parameter) - 1), "pair", "pairs")}.</p>
              {#if selectedKplexMissingPairs.length > 0}
                <ul>
                  {#each visibleSelectedKplexMissingPairs as [first, second]}
                    <li>{resultNodeLabel(first)} — {resultNodeLabel(second)}</li>
                  {/each}
                </ul>
                <ResultListPager
                  total={selectedKplexMissingPairs.length}
                  visible={visibleSelectedKplexMissingPairs.length}
                  pageSize={certificatePageSize}
                  label="non-adjacent pairs"
                  showMore={() => visibleSelectedKplexMissingPairLimit += certificatePageSize}
                />
              {:else}
                <small>There are no missing pairs: this solution is a clique.</small>
              {/if}
              {#if task === "maximalKPlex" && !selectedKplexMaximality}
                <small id="kplex-maximality-export-blocker" class="field-note scenario-readiness-note" role="status">The maximality of this solution is not verified; the CSV explanation is not available.</small>
              {/if}
              <button type="button" aria-describedby={task === "maximalKPlex" && !selectedKplexMaximality ? "kplex-maximality-export-blocker" : undefined} disabled={task === "maximalKPlex" && !selectedKplexMaximality} on:click={exportKplexExplanation}>Export explanation CSV</button>
              <StructuralCompletionCounterfactualPanel
                bind:target={kPlexCompletionTargetS}
                running={running}
                contextText={`Fixes the nodes of this solution and looks for hypothetical edges to make it a t-plex.`}
                targetLabel="Required value t"
                minimumTarget={1}
                maximumTarget={Number(parameter)}
                targetHelp={`The current group is a ${parameter}-plex; the required value must be between 1 and ${parameter}. Both endpoints of each candidate edge must belong to the group. Type and validity intervals are ignored in this static check.`}
                unavailableReason={directedGraph ? "K-plex completion requires an undirected projection." : ""}
                candidateEnabled={kPlexCounterfactualEnabled && !directedGraph}
                candidateCount={kPlexCounterfactualCandidateCount}
                proposals={kPlexCounterfactualProposals}
                whyNot={kPlexCounterfactualWhyNot}
                whyNotMessage={kPlexCounterfactualWhyNotMessage}
                hasRun={kPlexCounterfactualHasRun}
                error={kPlexCounterfactualError}
                timeMs={kPlexCounterfactualTimeMs}
                excludedCandidateCount={kPlexCounterfactualExcludedCandidateCount}
                cohortNodeIds={selectedKplexSignature.split("\u0000")}
                sourceIdByNodeId={sourceIdByNodeId}
                nodeLabelById={nodeLabelById}
                enumerateAllOptima={task === "kPlex" && enumerateAllOptima}
                showEnumeration={true}
                on:criteriaChange={() => dispatch("kPlexCohortChange")}
                on:openData={() => dispatch("openData")}
                on:run={(event) => dispatch("kPlexCompletion", { targetS: event.detail.target, cohortNodeIds: event.detail.cohortNodeIds, enumerateAllOptima: event.detail.enumerateAllOptima })}
                on:highlight={(event) => dispatch("highlight", event.detail)}
                on:highlightCounterfactual={(event) => dispatch("highlightCounterfactual", event.detail)}
              />
            </div>
          {/if}
          {#if task === "kCore" && selectedKcoreSignature}
            <div class="kcore-explanation" aria-live="polite">
              <strong>Degree certificate for the {parameter}-core</strong>
              <label>
                Node to check
                <SearchableNodeSelect
                  id="kcore-certificate-node"
                  bind:value={selectedKcoreNodeId}
                  options={selectedKcoreSearchOptions}
                  ariaLabel="Search for the node to check in the k-core"
                  placeholder="Search for a node in the k-core…"
                />
              </label>
              {#if Number(parameter) === 0}
                <p>With k=0 the degree constraint is satisfied by every candidate node; the result includes all candidates to maximize cardinality.</p>
              {:else}
                <p>The node has {selectedKcoreNeighborIds.length} distinct {countForm(selectedKcoreNeighborIds.length, kCoreNeighborSingularLabel, kCoreNeighborLabel)} in the core; the requirement is at least {parameter}.</p>
              {/if}
              {#if selectedKcoreNeighborIds.length > 0}
                <ul>
                  {#each visibleSelectedKcorePairs as pair}
                    {@const neighborId = pair.sourceNodeId === selectedKcoreNodeId ? pair.targetNodeId : pair.sourceNodeId}
                    {@const visibleKcoreRecords = visibleKcoreSupportRecords(pair)}
                    <li>
                      {resultNodeLabel(neighborId)}: {#if pair.supportingRecords.length > 0}
                        {#each visibleKcoreRecords as record, recordIndex}{recordIndex > 0 ? ", " : ""}{edgeRecordDescription(record)}{/each}
                        <ResultListPager
                          total={pair.supportingRecords.length}
                          visible={visibleKcoreRecords.length}
                          pageSize={certificatePageSize}
                          label="edge records"
                          showMore={() => showMoreKcoreSupportRecords(pair)}
                        />
                      {:else}
                        pair verified, source record not resolved
                      {/if}
                    </li>
                  {/each}
                </ul>
                <ResultListPager
                  total={selectedKcoreNodePairs.length}
                  visible={visibleSelectedKcorePairs.length}
                  pageSize={certificatePageSize}
                  label="neighbors"
                  showMore={() => visibleSelectedKcorePairLimit += certificatePageSize}
                />
              {:else}
                <small>This node has no neighbors in the result; it is valid only with k=0.</small>
              {/if}
              <small>The witness verifies the degree constraint for the selected node.  {explainKCoreExclusions ? "The removal certificate separately explains the exclusions in the candidate domain." : "By default, no explanation of excluded nodes is computed."} It is not a causal explanation of the edges.</small>
              <button type="button" on:click={exportKcoreExplanation}>Export certificate CSV</button>
              <button type="button" on:click={exportCompactKcoreExplanation}>Export CSV compatto (v2)</button>
              <small>Format v2 records core membership only once; the previous CSV remains available in the legacy format.</small>
              {#if explainKCoreExclusions}
                <div class="kcore-peeling" aria-live="polite">
                  <strong>Successive removals of nodes outside the {parameter}-core</strong>
                  <p>In each simultaneous round, the candidate nodes with fewer than {parameter} {countForm(parameter, kCoreNeighborSingularLabel, kCoreNeighborLabel)} still active are removed. The order and the neighbors listed match the independent peeling.</p>
                  {#if !Object.prototype.hasOwnProperty.call(kCorePeelingBySet, selectedKcoreSignature)}
                    <small>The certificate was not requested for this result. Run the k-core again with the option turned on.</small>
                  {:else if selectedKcorePeeling.length > 0}
                    <ol>
                      {#each visibleSelectedKcorePeeling as step}
                        <li>
                          <button type="button" aria-pressed={isCurrentHighlightedWitness([step.nodeId, ...step.survivingNeighborIds])} on:click={() => highlightKCorePeelingStep(step)}>
                            Round {step.round}:  {resultNodeLabel(step.nodeId)} ({step.survivingNeighborIds.length} &lt; {parameter})
                          </button>
                          {#if step.survivingNeighborIds.length > 0}
                            <div class="kcore-supporting-pair-list">
                              <ProgressiveList items={step.supportingPairs} resetKey={step} pageSize={certificatePageSize} label={`neighbors in round ${step.round}`} let:item={pair}>
                                {@const neighborId = pair.sourceNodeId === step.nodeId ? pair.targetNodeId : pair.sourceNodeId}
                                {@const visibleKcoreRecords = visibleKcoreSupportRecords(pair)}
                                <div class="kcore-supporting-pair">
                                  <span>{resultNodeLabel(neighborId)}: </span>{#if pair.supportingRecords.length > 0}
                                    {#each visibleKcoreRecords as record, recordIndex}{recordIndex > 0 ? ", " : ""}{edgeRecordDescription(record)}{/each}
                                    <ResultListPager
                                      total={pair.supportingRecords.length}
                                      visible={visibleKcoreRecords.length}
                                      pageSize={certificatePageSize}
                                      label="edge records"
                                      showMore={() => showMoreKcoreSupportRecords(pair)}
                                    />
                                  {:else}
                                    adjacency without a resolved source record
                                  {/if}
                                </div>
                              </ProgressiveList>
                            </div>
                          {:else}
                            <small>No distinct neighbor was still active.</small>
                          {/if}
                        </li>
                      {/each}
                    </ol>
                    <ResultListPager
                      total={selectedKcorePeeling.length}
                      visible={visibleSelectedKcorePeeling.length}
                      pageSize={certificatePageSize}
                      label="removal steps"
                      showMore={() => visibleSelectedKcorePeelingLimit += certificatePageSize}
                    />
                    <button type="button" on:click={exportKcorePeelingExplanation}>Export peeling CSV</button>
                  {:else}
                    <small>All candidate nodes belong to the core; there are no exclusions to explain.</small>
                  {/if}
                </div>
              {/if}
              <StructuralCompletionCounterfactualPanel
                title="Counterfactual completion of the k-core"
                bind:target={kCoreCompletionTarget}
                bind:enumerateAllOptima={kCoreCompletionEnumerateAllOptima}
                running={running}
                contextText="Keep the selected nodes fixed and look for hypothetical edges to bring each one's internal degree up to the threshold k."
                targetLabel="Threshold k"
                minimumTarget={Number(parameter)}
                maximumTarget={undefined}
                targetHelp={`The threshold must be at least ${parameter}. The group stays fixed and each node must have at least k distinct neighbors within it. The endpoints of candidate edges must belong to the group; type and validity intervals are ignored in this static check.`}
                unavailableReason={kCoreCounterfactualUnavailableReason}
                candidateEnabled={kCoreCounterfactualEnabled && !directedGraph}
                candidateCount={kCoreCounterfactualCandidateCount}
                proposals={kCoreCounterfactualProposals}
                kCoreWhyNot={kCoreCounterfactualWhyNot}
                kCoreWhyNotMessage={kCoreCounterfactualWhyNotMessage}
                hasRun={kCoreCounterfactualHasRun}
                error={kCoreCounterfactualError}
                timeMs={kCoreCounterfactualTimeMs}
                excludedCandidateCount={kCoreCounterfactualExcludedCandidateCount}
                cohortNodeIds={selectedKcoreSignature.split("\u0000")}
                sourceIdByNodeId={sourceIdByNodeId}
                nodeLabelById={nodeLabelById}
                showEnumeration={true}
                on:criteriaChange={() => dispatch("kCoreCohortChange")}
                on:openData={() => dispatch("openData")}
                on:run={(event) => dispatch("kCoreCompletion", { targetK: event.detail.target, cohortNodeIds: event.detail.cohortNodeIds, enumerateAllOptima: event.detail.enumerateAllOptima })}
                on:highlight={(event) => dispatch("highlight", event.detail)}
                on:highlightCounterfactual={(event) => dispatch("highlightCounterfactual", event.detail)}
              />
            </div>
          {/if}
          {#if task === "dominatingSet" && selectedDominatingSignature}
            <div class="dominating-explanation" aria-live="polite">
              <strong>Coverage of the selected target</strong>
              <label>
                Target node
                <SearchableNodeSelect
                  id="dominating-set-target-node"
                  bind:value={selectedDominatingTargetId}
                  options={selectedDominatingTargetSearchOptions}
                  ariaLabel="Search for the target node to inspect"
                  placeholder="Search for a target node…"
                  on:change={highlightDominatingTarget}
                />
              </label>
              <ul>
                {#each visibleSelectedDominatingTargetCoverage as item (item.coveringNodeId)}
                  <li>
                    {#if item.targetNodeId === item.coveringNodeId}
                      Covered by itself because it is selected.
                    {:else}
                      Covered by the selected node {resultNodeLabel(item.coveringNodeId)} through
                      {#if item.supportingRecords.length > 0}
                        {@const visibleSupportingRecords = item.supportingRecords.slice(0, visibleDominatingSupportRecordLimits[item.coveringNodeId] ?? certificatePageSize)}
                        {#each visibleSupportingRecords as record, recordIndex}{recordIndex > 0 ? ", " : ""}{edgeRecordDescription(record)}{/each}.
                        <ResultListPager
                          total={item.supportingRecords.length}
                          visible={visibleSupportingRecords.length}
                          pageSize={certificatePageSize}
                          label={`edge records for ${resultNodeLabel(item.coveringNodeId)}`}
                          showMore={() => showMoreDominatingSupportRecords(item.coveringNodeId)}
                        />
                      {:else}
                        an adjacency without a resolved source record.
                      {/if}
                    {/if}
                  </li>
                {/each}
              </ul>
              <ResultListPager
                total={selectedDominatingTargetCoverage.length}
                visible={visibleSelectedDominatingTargetCoverage.length}
                pageSize={certificatePageSize}
                label="coverage relationships"
                showMore={showMoreDominatingTargetCoverage}
              />
              <small>The detail shows why the target node is covered. The minimum number of nodes depends on the analysis criterion; this list explains its coverage.</small>
              <button type="button" on:click={exportDominatingSetExplanation}>Export certificate CSV</button>
            </div>
          {/if}
        </div>
      {/if}
    {/if}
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
    gap: 12px;
    width: var(--solver-width);
    max-height: var(--solver-max-height);
    overflow: auto;
    box-sizing: border-box;
    padding: var(--solver-padding);
    border-radius: var(--solver-radius);
    background: var(--solver-bg);
    box-shadow: var(--solver-shadow);
    color: #0f172a;
    font: 13px/1.45 Arial, Helvetica, sans-serif;
  }

  .structural-panel > * {
    flex-shrink: 0;
  }

  .panel-description { margin: 5px 0 0; color: #58687b; font-size: 12px; line-height: 1.4; }
  .panel-context { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
  .panel-context span { padding: 4px 7px; border: 1px solid #dbe5ea; border-radius: 999px; background: #f5f8fa; color: #536273; font-size: 10px; line-height: 1.2; }

  header,
  .results-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }

  h3,
  header p {
    margin: 0;
  }

  header p,
  .summary small {
    display: block;
    color: #475569;
  }

  .close {
    border: 0;
    background: transparent;
    color: inherit;
    cursor: pointer;
    font-size: 22px;
  }

  .task-controls {
    display: grid;
    gap: 8px;
    min-inline-size: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  .task-contract {
    padding: 7px 9px;
    border: 1px solid #dbe3ee;
    border-radius: 6px;
    background: #f8fafc;
    color: #334155;
    font-size: 0.82rem;
    line-height: 1.35;
  }

  .task-contract summary {
    cursor: pointer;
    font-weight: 600;
  }

  .optional-task-options {
    display: grid;
    gap: 8px;
    padding: 8px 9px;
    border: 1px solid #dbe3ee;
    border-radius: 6px;
    background: #f8fafc;
  }

  .optional-task-options summary {
    color: #334155;
    cursor: pointer;
    font-weight: 600;
  }

  .optional-task-options .field-note {
    margin: 0;
  }

  .task-contract p {
    margin: 6px 0 0;
  }

  .task-contract small {
    display: block;
    margin-top: 6px;
    overflow-wrap: anywhere;
  }

  .task-readiness-card {
    display: grid;
    gap: 7px;
    padding: 9px 10px;
    border: 1px solid #f1c77a;
    border-radius: 8px;
    background: #fffbeb;
    color: #713f12;
    font-size: 12px;
  }

  .scenario-readiness-note {
    display: block;
    margin: 0;
    padding: 6px 8px;
    border-radius: 6px;
    background: #fff7e6;
    color: #75542d;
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
    min-height: 32px;
    padding: 5px 9px;
    border: 1px solid #d6a746;
    border-radius: 6px;
    background: #fff;
    color: #713f12;
    font: inherit;
    font-weight: 650;
    cursor: pointer;
  }

  .task-readiness-card button:focus-visible {
    outline: 3px solid #0284c7;
    outline-offset: 2px;
  }

  label {
    display: grid;
    grid-template-columns: 90px 1fr;
    align-items: center;
    gap: 8px;
  }

  .community-count-field {
    grid-template-columns: minmax(120px, 132px) 1fr;
  }

  .checkbox-label {
    grid-template-columns: 90px 1fr;
  }

  input,
  select,
  button {
    font: inherit;
  }

  input,
  select {
    box-sizing: border-box;
    min-width: 0;
    padding: 5px 7px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    background: #fff;
    color: #172033;
  }

  input:not([type="checkbox"]),
  select {
    min-height: 34px;
    padding: 6px 9px;
  }

  input[type="checkbox"] {
    width: 16px;
    height: 16px;
    margin: 0;
    accent-color: #1e645d;
    vertical-align: middle;
  }

  .results-heading button,
  .readiness-action {
    min-height: 32px;
    padding: 6px 9px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    background: #fff;
    color: #0f172a;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .run {
    min-height: 36px;
    padding: 8px 11px;
    border: 1px solid #1e645d;
    border-radius: 8px;
    background: #1e645d;
    color: #fff;
    font: inherit;
    font-weight: 650;
    cursor: pointer;
  }

  .run:hover:not(:disabled) {
    border-color: #174d47;
    background: #174d47;
  }

  .run:disabled {
    cursor: not-allowed;
    opacity: 0.58;
  }

  button:disabled {
    cursor: wait;
    opacity: 0.6;
  }

  .readiness-action { justify-self: start; color: #1e4d68; }

  .field-error {
    color: #991b1b;
    font-weight: 600;
  }

  .error {
    padding: 8px;
    border-radius: 6px;
    background: #fef2f2;
    color: #991b1b;
  }

  .analysis-outcome {
    display: grid;
    gap: 4px;
    padding: 9px;
    border: 1px solid #cbdedb;
    border-radius: 7px;
    background: #eff7f5;
    color: #24423e;
  }

  .analysis-outcome p { margin: 0; line-height: 1.45; }

  .summary {
    padding: 9px;
    border-radius: 7px;
    background: #eff6ff;
  }

  .summary small {
    margin-top: 5px;
  }

  .scenario-status,
  .scenario-summary,
  .scenario-comparison {
    display: grid;
    gap: 7px;
    padding: 8px;
    border-radius: 6px;
    background: #f1f5f9;
  }

  .scenario-summary {
    display: block;
    background: #eff6ff;
  }

  .scenario-run {
    margin-top: 2px;
    border-color: #9abbb5;
    background: #fff;
    color: #174d47;
  }

  .scenario-run:hover:not(:disabled) {
    border-color: #1e645d;
    background: #eff7f5;
  }

  .scenario-run.running:disabled {
    background: #e6f1ef;
    color: #174d47;
    opacity: 1;
  }

  .scenario-list,
  .scenario-memberships {
    display: grid;
    gap: 5px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .scenario-row,
  .scenario-memberships button {
    display: grid;
    gap: 2px;
    width: 100%;
    box-sizing: border-box;
    padding: 6px;
    border-radius: 5px;
    background: #ffffff;
  }

  .scenario-membership-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .scenario-membership-heading button,
  .scenario-memberships button {
    border: 0;
    color: inherit;
    text-align: left;
    font: inherit;
  }

  .scenario-membership-heading button {
    padding: 5px 7px;
    border-radius: 5px;
    background: #e2e8f0;
    cursor: pointer;
  }

  .scenario-memberships button {
    cursor: pointer;
    overflow-wrap: anywhere;
  }

  .scenario-memberships button:hover {
    background: #e0f2fe;
  }

  .scenario-memberships button.stable {
    background: #dcfce7;
  }

  .scenario-membership-evidence {
    margin: 3px 6px 6px;
    color: #475569;
    font-size: 0.82rem;
  }

  .scenario-membership-evidence summary {
    width: fit-content;
    cursor: pointer;
    font-weight: 600;
  }

  .scenario-membership-evidence,
  .membership-witness,
  .result-evidence,
  .scenario-source-evidence {
    min-width: 0;
    margin: 3px 6px 6px;
    color: #475569;
    font-size: 0.82rem;
  }

  .membership-witness summary,
  .result-evidence summary,
  .scenario-source-evidence summary {
    width: fit-content;
    cursor: pointer;
    font-weight: 600;
  }

  .scenario-semantics {
    color: #475569;
    overflow-wrap: anywhere;
  }

  .results {
    display: grid;
    gap: 6px;
  }

  .community-partition,
  .community-explanation {
    display: grid;
    gap: 6px;
    padding: 8px;
    border-radius: 6px;
    background: #f1f5f9;
  }

  .community-result {
    display: grid;
    gap: 4px;
    min-width: 0;
  }

  .community-result > details {
    padding: 0 8px 5px;
    color: #475569;
    font-size: 0.78rem;
  }

  .community-result > details > summary {
    width: fit-content;
    cursor: pointer;
    font-weight: 600;
  }

  .community-node-list {
    display: grid;
    gap: 3px;
    margin-top: 5px;
    overflow-wrap: anywhere;
  }

  .community-attribute-bounds {
    display: grid;
    gap: 3px;
    max-height: 150px;
    overflow: auto;
    overflow-wrap: anywhere;
  }

  .selected-edit-list,
  .kcore-supporting-pair-list {
    display: grid;
    gap: 5px;
    max-height: 180px;
    overflow: auto;
    overflow-wrap: anywhere;
  }

  .selected-edit-item,
  .kcore-supporting-pair {
    min-width: 0;
    padding: 2px 0;
  }

  .community-optimum-stability {
    display: grid;
    gap: 7px;
    min-width: 0;
    padding: 10px;
    border: 1px solid #94a3b8;
    border-radius: 6px;
    background: #f8fafc;
  }

  .community-topology-counterfactual,
  .community-topology-result {
    display: grid;
    gap: 7px;
    min-width: 0;
    padding: 10px;
    border: 1px solid #7c8ca3;
    border-radius: 6px;
    background: #f8fafc;
    overflow-wrap: anywhere;
  }

  .community-topology-counterfactual h3,
  .community-topology-counterfactual p,
  .community-topology-result :global(.analysis-completion-status) {
    margin: 0;
  }

  .community-topology-result details.field-note {
    margin: 0;
  }

  .community-topology-result details.field-note summary {
    color: #334155;
    cursor: pointer;
    font-weight: 600;
  }

  .community-topology-result details.field-note summary:focus-visible {
    border-radius: 2px;
    outline: 2px solid #0284c7;
    outline-offset: 2px;
  }

  .community-topology-result details.field-note p {
    margin: 5px 0 0;
  }

  .scenario-comparison-details {
    margin: 0;
    color: #475569;
    font-size: 0.82rem;
  }

  .scenario-comparison-details summary {
    width: fit-content;
    cursor: pointer;
    font-weight: 600;
  }

  .scenario-comparison-details summary:focus-visible {
    border-radius: 2px;
    outline: 2px solid #0284c7;
    outline-offset: 2px;
  }

  .scenario-comparison-details p {
    margin: 5px 0 0;
  }

  .separator-certificate-details {
    margin: 0;
    color: #475569;
    font-size: 0.82rem;
  }

  .separator-certificate-details summary {
    width: fit-content;
    cursor: pointer;
    font-weight: 600;
  }

  .separator-certificate-details summary:focus-visible {
    border-radius: 2px;
    outline: 2px solid #0284c7;
    outline-offset: 2px;
  }

  .separator-certificate-details p {
    margin: 5px 0 0;
  }

  .separator-configuration-details {
    margin: 0;
    color: #475569;
    font-size: 0.82rem;
  }

  .separator-configuration-details summary {
    width: fit-content;
    cursor: pointer;
    font-weight: 600;
  }

  .separator-configuration-details summary:focus-visible {
    border-radius: 2px;
    outline: 2px solid #0284c7;
    outline-offset: 2px;
  }

  .separator-configuration-details p {
    margin: 5px 0 0;
  }

  .community-constraint-diagnosis {
    display: grid;
    gap: 8px;
    min-width: 0;
    padding: 10px;
    border: 1px solid #c0841a;
    border-radius: 6px;
    background: #fffbeb;
  }

  .community-constraint-diagnosis h3,
  .community-constraint-diagnosis p {
    margin: 0;
  }

  .community-constraint-diagnosis p,
  .community-constraint-diagnosis li {
    overflow-wrap: anywhere;
  }

  .community-constraint-diagnosis ul,
  .community-constraint-diagnosis ol {
    max-height: 180px;
    margin: 4px 0;
    overflow: auto;
    padding-left: 22px;
  }

  .community-constraint-diagnosis-item {
    display: grid;
    gap: 5px;
    min-width: 0;
    padding: 8px;
    border-radius: 5px;
    background: #ffffff;
  }

  .community-constraint-diagnosis-item button {
    justify-self: start;
    max-width: 100%;
    padding: 4px 6px;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .community-constraint-diagnosis-item details {
    overflow-wrap: anywhere;
  }

  .community-optimum-stability h3,
  .community-optimum-stability p {
    margin: 0;
  }

  .community-optimum-stability p,
  .community-optimum-stability li {
    overflow-wrap: anywhere;
  }

  .community-optimum-stability ul {
    max-height: 160px;
    margin: 4px 0 0;
    overflow: auto;
    padding-left: 22px;
  }

  .community-stability-node {
    display: grid;
    gap: 4px;
    min-width: 0;
  }

  .community-pair-controls {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
    align-items: end;
    gap: 8px;
    min-width: 0;
  }

  .community-pair-controls label {
    display: grid;
    gap: 4px;
    min-width: 0;
  }

  .community-pair-controls button {
    justify-self: start;
    max-width: 100%;
  }

  .community-explanation ul {
    max-height: 200px;
    margin: 0;
    overflow: auto;
    padding-left: 22px;
  }

  .community-explanation button {
    justify-self: start;
    padding: 6px 8px;
  }

  .kcore-profile {
    display: grid;
    gap: 6px;
    margin-top: 8px;
  }

  .kcore-profile-level {
    display: grid;
    gap: 3px;
    padding: 6px;
    border-radius: 5px;
    background: #ffffff;
  }

  .kcore-profile-level-heading {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }

  .kcore-profile-level-heading button {
    padding: 4px 7px;
    font-size: 0.85em;
  }

  .kcore-profile-level span {
    overflow-wrap: anywhere;
  }

  .community-explanation details {
    overflow-wrap: anywhere;
  }

  .path-type-sequence {
    display: grid;
    gap: 7px;
    padding: 8px;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: #f8fafc;
  }

  .path-type-step {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 7px;
  }

  .path-type-step button {
    padding: 4px 7px;
  }

  .path-type-sequence small,
  .path-edge-witnesses {
    color: #475569;
  }

  .path-edge-witnesses {
    margin: 0;
    padding-left: 28px;
    overflow-wrap: anywhere;
  }

  .kplex-explanation,
  .kcore-explanation,
  .dominating-explanation,
  .separator-explanation,
  .path-minimality-explanation,
  .kcore-peeling {
    display: grid;
    gap: 5px;
    padding: 8px;
    border-radius: 6px;
    background: #f1f5f9;
  }

  .kplex-explanation p,
  .kplex-explanation ul,
  .kcore-explanation p,
  .kcore-explanation ul,
  .dominating-explanation ul,
  .separator-explanation p,
  .separator-explanation ul,
  .path-minimality-explanation p,
  .path-minimality-explanation ol,
  .kcore-peeling p,
  .kcore-peeling ol {
    margin: 0;
  }

  .kplex-explanation ul,
  .kcore-explanation ul {
    max-height: 160px;
    overflow: auto;
    padding-left: 22px;
  }

  .dominating-explanation ul {
    max-height: 160px;
    overflow: auto;
    padding-left: 22px;
  }

  .separator-explanation ul {
    max-height: 160px;
    overflow: auto;
    padding-left: 22px;
  }

  .path-minimality-explanation ol {
    max-height: 200px;
    overflow: auto;
    padding-left: 22px;
    overflow-wrap: anywhere;
  }

  .kcore-peeling ol {
    max-height: 220px;
    overflow: auto;
    padding-left: 24px;
  }

  .kplex-explanation button,
  .kcore-explanation button,
  .dominating-explanation button,
  .separator-explanation button,
  .path-minimality-explanation button,
  .kcore-peeling button {
    justify-self: start;
    padding: 6px 8px;
  }

  .kplex-membership-diagnosis {
    display: grid;
    gap: 8px;
    margin: 12px 0;
    padding: 10px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    background: #f8fafc;
  }

  .kplex-membership-diagnosis summary,
  .kplex-membership-diagnosis p {
    margin: 0;
  }

  .kplex-membership-diagnosis summary {
    color: #334155;
    font-weight: 700;
    cursor: pointer;
  }

  .membership-diagnosis-result {
    display: grid;
    gap: 6px;
  }

  .membership-diagnosis-result ul {
    max-height: 140px;
    overflow: auto;
    margin: 0;
    padding-left: 22px;
    overflow-wrap: anywhere;
  }

  .result {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    padding: 7px;
    border: 0;
    border-radius: 5px;
    background: #e0f2fe;
    color: inherit;
    text-align: left;
    cursor: pointer;
    overflow-wrap: anywhere;
  }

  .result:hover {
    background: #bae6fd;
  }

  .result[aria-pressed="true"] {
    background: #ccfbf1;
    outline: 2px solid #0f766e;
    outline-offset: 1px;
  }

  .kcore-profile-level-heading button[aria-pressed="true"],
  .kcore-peeling li > button[aria-pressed="true"] {
    border-color: #0f766e;
    background: #ccfbf1;
    color: #134e4a;
    outline: 2px solid #0f766e;
    outline-offset: 1px;
  }

  .size {
    flex: none;
    font-weight: 650;
  }

  .empty {
    margin: 0;
    color: #475569;
  }

  .empty-next-step {
    display: block;
    margin-top: 4px;
    color: #334155;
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
