<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatItalianNumber } from "../graph/formatItalianNumber.ts";
  import { displayNodeResultLabel } from "../graph/nodeResultLabel.ts";
  import { displayMappedGraphTime } from "../graph/temporalDisplay.ts";
  import ResultListPager from "./ResultListPager.svelte";
  import ProgressiveList from "./ProgressiveList.svelte";
  import ProvenanceReferences from "./ProvenanceReferences.svelte";
  import SearchableNodeSelect from "./SearchableNodeSelect.svelte";
  import { csvCell, downloadCsvText } from "../csvExport";
import AnalysisErrorMessage from "./AnalysisErrorMessage.svelte";
import AnalysisCompletionStatus from "./AnalysisCompletionStatus.svelte";
  import GraphFilterSummary from "./GraphFilterSummary.svelte";
  import AnalysisProjectionScopeSummary from "./AnalysisProjectionScopeSummary.svelte";
  import { DEFAULT_ANALYSIS_PROJECTION_SCOPE, type AnalysisProjectionScope } from "../graph/analysisProjectionScope.ts";
  import CounterfactualConfigHint from "./CounterfactualConfigHint.svelte";
import SolverDiagnosticsDetails from "./SolverDiagnosticsDetails.svelte";
  import ContextualCliquePanel from "./ContextualCliquePanel.svelte";
  import type { ClingoInvocationStats, ClingoInvocationTiming, WorkerWasmMemoryStats } from "../workerDiagnostics";
  import type { GraphContextualCliqueConfig, GraphJsonScalar, GraphMotifTemplate } from "../graph/graphModel";
  import type { ContextualCliqueResult } from "../graph/contextualCliqueTask";
  import type { TypedMotifMatch, TypedMotifNearMatch, TypedMotifCounterfactual } from "../graph/motifTask";
  import {
    type TypedMotifCountPartitionProgress
  } from "../graph/motifCountTask";
import { summarizeSignedTriads, type SignedTriadDyad, type SignedTriadResult } from "../graph/signedTriadTask";
  import { buildSignedTriadCsv } from "../graph/signedTriadCsvExport";
  import {
    buildSignedTriadScenarioCsv,
    type SignedTriadScenarioComparison,
    type SignedTriadScenarioMembership,
    type SignedTriadScenarioStability
  } from "../graph/signedTriadScenarioAnalysis";
  import { summarizeEdgeProvenance } from "../graph/structuralTasks";
  import { getOwnRecordValue } from "../graph/recordUtils";
  import { getMotifPanelHeading } from "./motifPanelHeading";
  import { getGraphTaskContract, getTaskEnumerationDescription } from "../graph/graphTaskContracts";
  import {
    buildProvenanceScenarioMotifCsv,
    type ProvenanceMotifMembership,
    type ProvenanceMotifScenarioComparison
  } from "../graph/motifScenarioAnalysis";

  export let open = false;
  export let compactModal = false;
  export let running = false;
  export let analysisScope: AnalysisProjectionScope = DEFAULT_ANALYSIS_PROJECTION_SCOPE;
  export let completionLabel = "";
  export let error = "";
  export let hasRun = false;
  export let templates: GraphMotifTemplate[] = [];
  export let selectedTemplateIndex = "0";
  export let selectedGroup = "";
  export let availableGroups: string[] = [];
  export let matches: TypedMotifMatch[] = [];
  export let scenarioComparisonAvailable = false;
  export let scenarioComparisonRequirementReason = "";
  export let provenanceScenarioCount = 0;
  export let scenarioComparisonProgress = "";
  export let scenarioComparisonError = "";
  export let scenarioComparison: ProvenanceMotifScenarioComparison | null = null;
  export let scenarioComparisonTimeMs: number | undefined;
  export let motifCount: string | undefined = undefined;
  export let motifCountHasRun = false;
  export let motifCountError = "";
  export let motifCountTimeMs: number | undefined;
  export let motifCountMaxDurationMs: number | undefined;
  export let motifCountProgress: TypedMotifCountPartitionProgress | undefined;
  export let motifCountNotice = "";
  export let nearMatches: TypedMotifNearMatch[] = [];
  export let nearMatchHasRun = false;
  export let nearMatchError = "";
  export let nearMatchTimeMs: number | undefined;
  export let counterfactualEnabled = false;
  export let counterfactuals: TypedMotifCounterfactual[] = [];
  export let counterfactualHasRun = false;
  export let counterfactualError = "";
  export let counterfactualTimeMs: number | undefined;
  export let counterfactualExcludedCandidateCount = 0;
  export let counterfactualCandidateCount = 0;
  export let timeMs: number | undefined;
  export let requirementsAvailable = false;
  export let requirementReasons: string[] = [];
  export let temporalRequirementsAvailable = false;
  export let temporalRequirementReasons: string[] = [];
  export let graphNodesCount = 0;
  export let graphEdgesCount = 0;
  export let edgeProvenanceBySourceId: Record<string, string> = {};
  export let edgeProvenanceReferencesBySourceId: Record<string, string[]> = {};
  export let workerWasmMemoryStats: WorkerWasmMemoryStats | null = null;
  export let clingoTiming: ClingoInvocationTiming | null = null;
  export let showClingoTiming: boolean = false;
  export let clingoStats: ClingoInvocationStats | null = null;
  export let showClingoStats: boolean = false;
  export let signedTriadsEnabled = false;
  export let signedTriadAttribute = "";
  export let signedTriadPositiveValues: GraphJsonScalar[] = [];
  export let signedTriadNegativeValues: GraphJsonScalar[] = [];
  export let signedTriadEdgeTypes: string[] = [];
  export let signedTriadRequirementsAvailable = false;
  export let signedTriadRequirementReasons: string[] = [];
  export let signedTriadGroup = "";
  export let signedTriadResults: SignedTriadResult[] = [];
  export let signedTriadHasRun = false;
  export let signedTriadError = "";
  export let signedTriadTimeMs: number | undefined;
  export let signedTriadFocusedKey = "";
  export let signedTriadScenarioComparisonAvailable = false;
  export let signedTriadScenarioComparisonRequirementReason = "";
  export let signedTriadScenarioComparison: SignedTriadScenarioComparison | null = null;
  export let signedTriadScenarioComparisonError = "";
  export let signedTriadScenarioComparisonProgress = "";
  export let signedTriadScenarioComparisonTimeMs: number | undefined;
  export let sourceIdByNodeId: Record<string, string> = {};
  export let nodeLabelById: Record<string, string> = {};
  export let contextualCliqueConfig: GraphContextualCliqueConfig | undefined = undefined;
  export let contextualCliqueAvailable = false;
  export let contextualCliqueRequirementReasons: string[] = [];
  export let contextualCliqueGroup = "";
  export let contextualCliqueEnumerateAllOptima = false;
  export let contextualCliqueResults: ContextualCliqueResult[] = [];
  export let contextualCliqueHasRun = false;
  export let contextualCliqueError = "";
  export let contextualCliqueTimeMs: number | undefined;
  export let activeAnalysisKind = "";

  $: panelHeading = getMotifPanelHeading({
    activeAnalysisKind,
    hasMotifTemplates: templates.length > 0,
    signedTriadsEnabled,
    contextualCliqueConfigured: Boolean(contextualCliqueConfig)
  });

  const scenarioDetailPageSize = 20;
  const templateConstraintPageSize = 20;
  let visibleLimit = 100;
  let visibleMotifScenarioLimit = scenarioDetailPageSize;
  let visibleScenarioMembershipLimit = 100;
  let visibleSignedTriadScenarioSummaryLimit = scenarioDetailPageSize;
  let visibleSignedTriadLimit = 100;
  let visibleSignedTriadScenarioLimit = 100;
  let visibleMotifScenarioEvidenceLimits: Record<string, number> = {};
  let visibleSignedTriadWorldLimits: Record<string, number> = {};
  let visibleSignedTriadEdgeRecordLimits: Record<string, number> = {};
  let visibleCounterfactualLimit = 100;
  let visibleNearMatchLimit = 100;
  let expandedResultEvidence: { kind: "counterfactual" | "match" | "nearMatch"; index: number } | null = null;
  let selectedMatchIndex: number | null = null;
  let selectedCounterfactualIndex: number | null = null;
  let selectedNearMatchIndex: number | null = null;
  let selectedSignedTriadKey = "";
  let previousMatches = matches;
  let previousCounterfactuals = counterfactuals;
  let previousNearMatches = nearMatches;
  let previousSignedTriadResults = signedTriadResults;
  let previousScenarioComparison = scenarioComparison;
  let previousSignedTriadScenarioComparison = signedTriadScenarioComparison;
  $: if (counterfactuals !== previousCounterfactuals) {
    previousCounterfactuals = counterfactuals;
    visibleCounterfactualLimit = 100;
    selectedCounterfactualIndex = null;
    if (expandedResultEvidence?.kind === "counterfactual") expandedResultEvidence = null;
  }
  $: if (nearMatches !== previousNearMatches) {
    previousNearMatches = nearMatches;
    visibleNearMatchLimit = 100;
    selectedNearMatchIndex = null;
    if (expandedResultEvidence?.kind === "nearMatch") expandedResultEvidence = null;
  }
  $: if (signedTriadResults !== previousSignedTriadResults) {
    previousSignedTriadResults = signedTriadResults;
    visibleSignedTriadLimit = 100;
    selectedSignedTriadKey = "";
  }
  $: if (scenarioComparison !== previousScenarioComparison) {
    previousScenarioComparison = scenarioComparison;
    visibleMotifScenarioLimit = scenarioDetailPageSize;
    visibleScenarioMembershipLimit = 100;
    visibleMotifScenarioEvidenceLimits = {};
  }
  $: if (signedTriadScenarioComparison !== previousSignedTriadScenarioComparison) {
    previousSignedTriadScenarioComparison = signedTriadScenarioComparison;
    visibleSignedTriadScenarioSummaryLimit = scenarioDetailPageSize;
    visibleSignedTriadScenarioLimit = 100;
    visibleSignedTriadWorldLimits = {};
    visibleSignedTriadEdgeRecordLimits = {};
  }
  const dispatch = createEventDispatcher();
  let pendingScenarioComparison: "motif" | "signedTriads" | null = null;
  $: if (!running && pendingScenarioComparison !== null) pendingScenarioComparison = null;
  const signedTriadContract = getGraphTaskContract("signedTriads");
  $: selectedTemplate = templates[Number(selectedTemplateIndex)];
  $: selectedTemplateEdgeAttributeSummaries = selectedTemplate?.edges
    .filter((edge) => Boolean(edge.attributes))
    .map((edge) => `${edge.sourceRole} —${edge.edgeType}→ ${edge.targetRole}: ${formatAttributeConstraints(edge.attributes)}`) ?? [];
  $: selectedTemplateNodeAttributeSummaries = selectedTemplate
    ? Object.entries(selectedTemplate.roles)
        .filter(([, role]) => Boolean(role.attributes))
        .map(([role, roleConfig]) => `${role}: ${formatAttributeConstraints(roleConfig.attributes)}`)
    : [];
  $: visibleMatches = matches.slice(0, visibleLimit);
  $: if (matches !== previousMatches) {
    previousMatches = matches;
    visibleLimit = 100;
    selectedMatchIndex = null;
    if (expandedResultEvidence?.kind === "match") expandedResultEvidence = null;
  }
  $: searchableGroupOptions = availableGroups.map((group) => ({ value: group, label: group }));
  $: searchableTemplateOptions = templates.map((template, index) => ({
    value: String(index),
    label: template.label ?? template.id
  }));
  $: visibleCounterfactuals = counterfactuals.slice(0, visibleCounterfactualLimit);
  $: visibleNearMatches = nearMatches.slice(0, visibleNearMatchLimit);
  $: visibleSignedTriads = signedTriadResults.slice(0, visibleSignedTriadLimit);
  $: visibleMotifScenarioSummaries = scenarioComparison?.scenarios.slice(0, visibleMotifScenarioLimit) ?? [];
  $: visibleSignedTriadScenarioSummaries = signedTriadScenarioComparison?.scenarios.slice(0, visibleSignedTriadScenarioSummaryLimit) ?? [];
  $: signedTriadSummary = summarizeSignedTriads(signedTriadResults);
  $: visibleSignedTriadScenarioMemberships = signedTriadScenarioComparison?.memberships.slice(0, visibleSignedTriadScenarioLimit) ?? [];
  $: stableBalancedScenarioTriadCount = signedTriadScenarioComparison?.memberships.filter((entry) => entry.stability === "stable-balanced").length ?? 0;
  $: stableUnbalancedScenarioTriadCount = signedTriadScenarioComparison?.memberships.filter((entry) => entry.stability === "stable-unbalanced").length ?? 0;
  $: variableScenarioTriadCount = (signedTriadScenarioComparison?.memberships.length ?? 0) - stableBalancedScenarioTriadCount - stableUnbalancedScenarioTriadCount;
  $: scenarioComparisonCautiousCount = scenarioComparison?.memberships.filter((entry) => entry.status === "brave-and-cautious").length ?? 0;
  $: scenarioComparisonBraveOnlyCount = scenarioComparison?.memberships.filter((entry) => entry.status === "brave-only").length ?? 0;
  $: selectedTemporalSemantics = selectedTemplate?.temporal?.semantics;
  $: selectedStrictTemporalOrder = selectedTemplate?.temporal?.semantics === "orderedByStart" &&
    selectedTemplate.temporal.strict === true;
  $: selectedIsTemporal = selectedTemporalSemantics !== undefined;
  $: selectedInducedEdgeTypes = selectedTemplate?.inducedEdgeTypes ?? [];

  function motifScenarioMembershipKey(membership: ProvenanceMotifMembership): string {
    return JSON.stringify(Object.entries(membership.roleAssignments).sort(([left], [right]) => left.localeCompare(right)));
  }

  function visibleMotifScenarioEvidence(membership: ProvenanceMotifMembership): ProvenanceMotifMembership["evidenceByScenario"] {
    const key = motifScenarioMembershipKey(membership);
    return membership.evidenceByScenario.slice(0, visibleMotifScenarioEvidenceLimits[key] ?? scenarioDetailPageSize);
  }

  function showMoreMotifScenarioEvidence(membership: ProvenanceMotifMembership) {
    const key = motifScenarioMembershipKey(membership);
    visibleMotifScenarioEvidenceLimits = {
      ...visibleMotifScenarioEvidenceLimits,
      [key]: (visibleMotifScenarioEvidenceLimits[key] ?? scenarioDetailPageSize) + scenarioDetailPageSize
    };
  }

  function signedTriadMembershipKey(membership: SignedTriadScenarioMembership): string {
    return membership.nodeIds.join("\u0000");
  }

  function visibleSignedTriadWorlds(membership: SignedTriadScenarioMembership): SignedTriadScenarioMembership["worlds"] {
    const key = signedTriadMembershipKey(membership);
    return membership.worlds.slice(0, visibleSignedTriadWorldLimits[key] ?? scenarioDetailPageSize);
  }

  function showMoreSignedTriadWorlds(membership: SignedTriadScenarioMembership) {
    const key = signedTriadMembershipKey(membership);
    visibleSignedTriadWorldLimits = {
      ...visibleSignedTriadWorldLimits,
      [key]: (visibleSignedTriadWorldLimits[key] ?? scenarioDetailPageSize) + scenarioDetailPageSize
    };
  }

  function signedTriadDyadEvidenceKey(nodeIds: readonly string[], scenarioId: string, dyad: SignedTriadDyad): string {
    return `${[...nodeIds].sort().join("\u0000")}\u0000${scenarioId}\u0000${dyad.sourceNodeId}\u0000${dyad.targetNodeId}`;
  }

  function visibleSignedTriadEdgeRecords(key: string, records: SignedTriadDyad["edgeRecords"]): SignedTriadDyad["edgeRecords"] {
    return records.slice(0, visibleSignedTriadEdgeRecordLimits[key] ?? scenarioDetailPageSize);
  }

  function showMoreSignedTriadEdgeRecords(key: string) {
    visibleSignedTriadEdgeRecordLimits = {
      ...visibleSignedTriadEdgeRecordLimits,
      [key]: (visibleSignedTriadEdgeRecordLimits[key] ?? scenarioDetailPageSize) + scenarioDetailPageSize
    };
  }
  $: selectedHasAbsenceConditions = Boolean(selectedTemplate?.absentEdges?.length || selectedInducedEdgeTypes.length);
  $: selectedHasInducedConditions = selectedInducedEdgeTypes.length > 0;
  $: selectedAbsenceSemanticsUnsupported = selectedHasAbsenceConditions && selectedIsTemporal;
  $: selectedRequirementsAvailable = requirementsAvailable &&
    (!selectedIsTemporal || temporalRequirementsAvailable) && !selectedAbsenceSemanticsUnsupported;
  $: selectedRequirementReasons = !requirementsAvailable
    ? requirementReasons
    : selectedAbsenceSemanticsUnsupported
      ? ["Absence constraints are available only for non-temporal motifs; temporal motifs require a condition specifying when the relationship must be missing."]
    : selectedIsTemporal && !temporalRequirementsAvailable
      ? temporalRequirementReasons
      : [];
  $: motifAnalysisActionDescriptionIds = [
    running ? "analysis-in-progress-status" : "",
    !selectedRequirementsAvailable ? "motif-analysis-readiness" : ""
  ].filter(Boolean).join(" ") || undefined;
  $: signedTriadActionDescriptionIds = [
    running ? "analysis-in-progress-status" : "",
    !signedTriadRequirementsAvailable ? "signed-triad-readiness" : ""
  ].filter(Boolean).join(" ") || undefined;
  $: motifScenarioDescriptionIds = [
    running ? "analysis-in-progress-status" : "",
    !selectedRequirementsAvailable ? "motif-analysis-readiness" : "",
    !scenarioComparisonAvailable ? "motif-scenario-readiness" : ""
  ].filter(Boolean).join(" ") || undefined;
  $: signedTriadScenarioDescriptionIds = [
    running ? "analysis-in-progress-status" : "",
    !signedTriadRequirementsAvailable ? "signed-triad-readiness" : "",
    !signedTriadScenarioComparisonAvailable ? "signed-triad-scenario-readiness" : ""
  ].filter(Boolean).join(" ") || undefined;

  function formatAttributeConstraints(attributes?: Record<string, GraphJsonScalar>): string {
    if (!attributes) return "";
    return Object.entries(attributes).map(([alias, value]) => `${alias}=${JSON.stringify(value)}`).join(", ");
  }

  function provenanceForEdges(edgeIds: string[]): string {
    return summarizeEdgeProvenance(edgeIds, edgeProvenanceBySourceId);
  }

  function provenanceForEdge(edgeId: string): string {
    return getOwnRecordValue<string>(edgeProvenanceBySourceId, edgeId) ?? "";
  }

  function provenanceReferencesForEdge(edgeId: string): string[] {
    return getOwnRecordValue<string[]>(edgeProvenanceReferencesBySourceId, edgeId) ?? [];
  }

  function structuredEdgeEvidence(edgeIds: string[]) {
    return edgeIds.map((edgeId) => ({
      edge_id: edgeId,
      provenance_references: getOwnRecordValue<string[]>(edgeProvenanceReferencesBySourceId, edgeId) ?? []
    }));
  }

  function structuredRoles(roles: Record<string, { nodeId: string; sourceId: string; requiredAttributes?: Record<string, GraphJsonScalar> }>) {
    return Object.fromEntries(Object.entries(roles).map(([role, node]) => [role, node.sourceId]));
  }

  function structuredRoleAttributeConstraints(roles: Record<string, { requiredAttributes?: Record<string, GraphJsonScalar> }>) {
    const constraints = Object.fromEntries(Object.entries(roles)
      .filter(([, node]) => node.requiredAttributes)
      .map(([role, node]) => [role, node.requiredAttributes]));
    return Object.keys(constraints).length > 0 ? constraints : undefined;
  }

  function structuredTemplateRoleAttributeConstraints(roles: GraphMotifTemplate["roles"]) {
    const constraints = Object.fromEntries(Object.entries(roles)
      .filter(([, role]) => role.attributes)
      .map(([name, role]) => [name, role.attributes]));
    return Object.keys(constraints).length > 0 ? constraints : undefined;
  }

  function structuredSupportingEdges(edges: Array<{
    sourceRole: string;
    targetRole: string;
    edgeType: string;
    attributes?: Record<string, GraphJsonScalar>;
    edgeIds: string[];
    startTimeValue?: number;
  }>) {
    return edges.map((edge) => ({
      source_role: edge.sourceRole,
      target_role: edge.targetRole,
      edge_type: edge.edgeType,
      ...(edge.attributes ? { required_edge_attributes: edge.attributes } : {}),
      edge_ids: edge.edgeIds,
      source_edge_evidence: structuredEdgeEvidence(edge.edgeIds),
      ...(edge.startTimeValue === undefined ? {} : { start_time_value: edge.startTimeValue })
    }));
  }

  function run() {
    visibleLimit = 100;
    expandedResultEvidence = null;
    selectedMatchIndex = null;
    dispatch("run", {
      templateIndex: Number(selectedTemplateIndex),
      group: selectedGroup
    });
  }

  function compareScenarios() {
    visibleScenarioMembershipLimit = 100;
    pendingScenarioComparison = "motif";
    dispatch("compareScenarios", {
      templateIndex: Number(selectedTemplateIndex),
      group: selectedGroup
    });
  }

  function inspectScenarioMatch(scenarioId: string, match: TypedMotifMatch) {
    dispatch("inspectScenarioMatch", { scenarioId, match });
  }

  function count() {
    dispatch("count", {
      templateIndex: Number(selectedTemplateIndex),
      group: selectedGroup
    });
  }

  function runSignedTriads() {
    visibleSignedTriadLimit = 100;
    selectedSignedTriadKey = "";
    dispatch("runSignedTriads", { group: signedTriadGroup });
  }

  function compareSignedTriadScenarios() {
    visibleSignedTriadScenarioLimit = 100;
    pendingScenarioComparison = "signedTriads";
    dispatch("compareSignedTriadScenarios", { group: signedTriadGroup });
  }

  function clearSignedTriadResults() {
    visibleSignedTriadLimit = 100;
    selectedSignedTriadKey = "";
    dispatch("clearSignedTriads");
  }

  function signedTriadResultKey(triad: SignedTriadResult): string {
    return JSON.stringify([
      triad.nodeIds,
      triad.dyads.map((dyad) => [
        dyad.sourceNodeId,
        dyad.targetNodeId,
        dyad.polarity,
        dyad.edgeRecords.map((record) => record.id)
      ])
    ]);
  }

  function highlightSignedTriadResult(triad: SignedTriadResult) {
    selectedSignedTriadKey = signedTriadResultKey(triad);
    dispatch("highlightSignedTriad", triad);
  }

  function focusSignedTriad(triad: SignedTriadResult) {
    selectedSignedTriadKey = signedTriadResultKey(triad);
    dispatch("focusSignedTriad", triad);
  }

  function clearSignedTriadFocus() {
    selectedSignedTriadKey = "";
    dispatch("clearSignedTriadFocus");
  }

  function signedTriadNodeDisplay(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabelById, sourceIdByNodeId);
  }

  function exportSignedTriads() {
    downloadCsvText("signed_triad_balance.csv", buildSignedTriadCsv(signedTriadResults, sourceIdByNodeId));
  }

  function exportSignedTriadScenarioComparison() {
    if (!signedTriadScenarioComparison) return;
    downloadCsvText("signed_triad_scenario_comparison.csv", buildSignedTriadScenarioCsv(signedTriadScenarioComparison));
  }

  function inspectSignedTriadScenarioWitness(scenarioId: string, triad?: SignedTriadResult) {
    if (!triad) return;
    dispatch("inspectSignedTriadScenarioWitness", { scenarioId, triad });
  }

  function signedTriadStabilityLabel(stability: SignedTriadScenarioStability): string {
    switch (stability) {
      case "stable-balanced": return "Balanced in all scenarios";
      case "stable-unbalanced": return "Unbalanced in all scenarios";
      case "balance-varies": return "Balance varies across scenarios";
      case "classification-varies": return "Classifiable only in some scenarios";
      case "balance-and-classification-vary": return "Classifiability and balance vary";
    }
  }

  function signedTriadWorldStatusLabel(status: "balanced" | "unbalanced" | "not-classified"): string {
    if (status === "balanced") return "balanced";
    if (status === "unbalanced") return "unbalanced";
    return "unclassified";
  }

  function diagnose() {
    visibleLimit = 100;
    expandedResultEvidence = null;
    selectedNearMatchIndex = null;
    dispatch("diagnose", {
      templateIndex: Number(selectedTemplateIndex),
      group: selectedGroup
    });
  }

  function proposeCounterfactual() {
    visibleCounterfactualLimit = 100;
    expandedResultEvidence = null;
    selectedCounterfactualIndex = null;
    dispatch("counterfactual", {
      templateIndex: Number(selectedTemplateIndex),
      group: selectedGroup
    });
  }

  function clearResults() {
    expandedResultEvidence = null;
    selectedMatchIndex = null;
    selectedNearMatchIndex = null;
    selectedCounterfactualIndex = null;
    dispatch("clear");
  }

  function highlightMatch(match: TypedMotifMatch, index: number) {
    selectedMatchIndex = index;
    dispatch("highlight", match);
  }

  function highlightNearMatch(nearMatch: TypedMotifNearMatch, index: number) {
    selectedNearMatchIndex = index;
    dispatch("highlightNearMatch", nearMatch);
  }

  function highlightCounterfactual(proposal: TypedMotifCounterfactual, index: number) {
    selectedCounterfactualIndex = index;
    dispatch("highlightCounterfactual", proposal);
  }

  function resultEvidenceIsOpen(kind: "counterfactual" | "match" | "nearMatch", index: number): boolean {
    return expandedResultEvidence?.kind === kind && expandedResultEvidence.index === index;
  }

  function setResultEvidenceOpen(kind: "counterfactual" | "match" | "nearMatch", index: number, open: boolean) {
    if (open) expandedResultEvidence = { kind, index };
    else if (resultEvidenceIsOpen(kind, index)) expandedResultEvidence = null;
  }

  function exportResults() {
    if (!matches.length) return;
    const rows: unknown[][] = [["motif_id", "time_value", "maximum_span", "role_assignments", "supporting_edges", "supporting_edge_provenance", "closed_world_scope", "induced_edge_types", "required_absences", "structured_witness_json"]];
    for (const match of matches) {
      rows.push([
        match.templateId,
        match.timeValue === undefined ? "" : displayMappedGraphTime(match.timeValue),
        match.maximumSpan ? `${match.maximumSpan.value} ${match.maximumSpan.unit}` : "",
        Object.entries(match.roles).map(([role, node]) => `${role}=${node.sourceId}`).join(" | "),
        match.supportingEdges.map((edge) => {
          const edgeIds = edge.edgeIds.map((edgeId) => edge.startTimeValue === undefined
            ? edgeId
            : `${edgeId}@${displayMappedGraphTime(edge.startTimeValue)}`);
          return `${edge.sourceRole}-${edge.edgeType}-${edge.targetRole}: ${edgeIds.join("|")}`;
        }).join(" ; "),
        provenanceForEdges(match.supportingEdges.flatMap((edge) => edge.edgeIds)),
        match.absenceConditions?.length ? "visible_projection" : "",
        match.inducedEdgeTypes?.join(" | ") ?? "",
        match.absenceConditions?.map((edge) => `${edge.sourceRole}-${edge.edgeType}-${edge.targetRole}`).join(" | ") ?? "",
        JSON.stringify({
          role_assignments: structuredRoles(match.roles),
          ...(structuredRoleAttributeConstraints(match.roles)
            ? { required_role_attributes: structuredRoleAttributeConstraints(match.roles) }
            : {}),
          maximum_span: match.maximumSpan ?? null,
          supporting_edges: structuredSupportingEdges(match.supportingEdges),
          absence_conditions: match.absenceConditions ?? [],
          induced_edge_types: match.inducedEdgeTypes ?? []
        })
      ]);
    }
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");
    const fileStem = (selectedTemplate?.id ?? "typed_motif").replace(/[^a-zA-Z0-9_-]+/g, "_");
    downloadCsvText(`${fileStem}_matches.csv`, csv);
  }

  function exportScenarioComparison() {
    if (!scenarioComparison) return;
    const fileStem = scenarioComparison.templateId.replace(/[^a-zA-Z0-9_-]+/g, "_");
    downloadCsvText(`${fileStem}_finite_world_membership.csv`, buildProvenanceScenarioMotifCsv(scenarioComparison));
  }

  function exportNearMatches() {
    if (!nearMatches.length) return;
    const rows: unknown[][] = [[
      "motif_id", "assigned_roles", "missing_roles", "missing_patterns", "unresolved_patterns",
      "violated_absence_patterns", "violated_absence_provenance", "unresolved_absence_patterns",
        "supporting_edge_records", "supporting_edge_provenance", "temporal_semantics", "temporal_maximum_span", "temporal_span_violation", "selected_time", "temporal_unavailable_patterns",
      "temporal_inactive_patterns", "temporal_order_violations", "temporal_support_records", "temporal_support_provenance", "induced_edge_types",
      "structured_diagnostic_json"
    ]];
    for (const match of nearMatches) {
      rows.push([
        match.templateId,
        Object.entries(match.roles).map(([role, node]) => `${role}=${node.sourceId}`).join(" | "),
        match.missingRoles.join(" | "),
        match.missingPatterns.map((pattern) => `${pattern.sourceRole}-${pattern.edgeType}-${pattern.targetRole}`).join(" | "),
        match.unresolvedPatterns.map((pattern) => `${pattern.sourceRole}-${pattern.edgeType}-${pattern.targetRole}`).join(" | "),
        match.violatedAbsencePatterns.map((pattern) => `${pattern.sourceRole}-${pattern.edgeType}-${pattern.targetRole}: ${pattern.edgeIds.join("|")}`).join(" | "),
        provenanceForEdges(match.violatedAbsencePatterns.flatMap((pattern) => pattern.edgeIds)),
        match.unresolvedAbsencePatterns.map((pattern) => `${pattern.sourceRole}-${pattern.edgeType}-${pattern.targetRole}`).join(" | "),
        match.supportingEdges.map((edge) => `${edge.sourceRole}-${edge.edgeType}-${edge.targetRole}: ${edge.edgeIds.join("|")}`).join(" ; "),
        provenanceForEdges(match.supportingEdges.flatMap((edge) => edge.edgeIds)),
        match.temporalEvidence?.semantics ?? "",
        match.temporalEvidence?.maximumSpan
          ? `${match.temporalEvidence.maximumSpan.value} ${match.temporalEvidence.maximumSpan.unit}`
          : "",
        match.temporalEvidence?.spanViolation === undefined ? "" : match.temporalEvidence.spanViolation,
        match.temporalEvidence?.timeValue === undefined ? "" : displayMappedGraphTime(match.temporalEvidence.timeValue),
        match.temporalEvidence?.unavailablePatterns.map((pattern) => `${pattern.sourceRole}-${pattern.edgeType}-${pattern.targetRole}`).join(" | ") ?? "",
        match.temporalEvidence?.inactivePatterns.map((pattern) => `${pattern.sourceRole}-${pattern.edgeType}-${pattern.targetRole}`).join(" | ") ?? "",
        match.temporalEvidence?.orderViolations.map((pair) => `${pair.firstIndex}->${pair.secondIndex}`).join(" | ") ?? "",
        match.temporalEvidence?.supportingEdges.map((edge) => {
          const records = edge.edgeIds.map((edgeId) => edge.startTimeValue === undefined
            ? edgeId
            : `${edgeId}@${displayMappedGraphTime(edge.startTimeValue)}`);
          return `${edge.sourceRole}-${edge.edgeType}-${edge.targetRole}: ${records.join("|")}`;
        }).join(" ; ") ?? "",
        provenanceForEdges(match.temporalEvidence?.supportingEdges.flatMap((edge) => edge.edgeIds) ?? []),
        selectedTemplate?.inducedEdgeTypes?.join(" | ") ?? "",
        JSON.stringify({
          role_assignments: structuredRoles(match.roles),
          ...(selectedTemplate && structuredTemplateRoleAttributeConstraints(selectedTemplate.roles)
            ? { required_role_attributes: structuredTemplateRoleAttributeConstraints(selectedTemplate.roles) }
            : {}),
          missing_roles: match.missingRoles,
          missing_patterns: match.missingPatterns,
          unresolved_patterns: match.unresolvedPatterns,
          violated_absence_patterns: match.violatedAbsencePatterns.map((pattern) => ({
            ...pattern,
            supporting_edge_evidence: structuredEdgeEvidence(pattern.edgeIds)
          })),
          unresolved_absence_patterns: match.unresolvedAbsencePatterns,
          supporting_edges: structuredSupportingEdges(match.supportingEdges),
          temporal_evidence: match.temporalEvidence ? {
            ...match.temporalEvidence,
            supporting_edges: structuredSupportingEdges(match.temporalEvidence.supportingEdges),
            supporting_edge_evidence: match.temporalEvidence.supportingEdges.map((edge) => structuredEdgeEvidence(edge.edgeIds))
          } : null,
          induced_edge_types: selectedTemplate?.inducedEdgeTypes ?? []
        })
      ]);
    }
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");
    const fileStem = (selectedTemplate?.id ?? "typed_motif").replace(/[^a-zA-Z0-9_-]+/g, "_");
    downloadCsvText(`${fileStem}_near_matches.csv`, csv);
  }

  function exportCounterfactuals() {
    if (!counterfactuals.length) return;
    const rows: unknown[][] = [[
      "motif_id", "total_cost", "role_assignments", "observed_support_edges", "observed_support_provenance", "hypothetical_additions", "candidate_validity", "closed_world_scope", "induced_edge_types", "required_absences",
      "structured_counterfactual_json"
    ]];
    for (const proposal of counterfactuals) {
      rows.push([
        proposal.templateId,
        proposal.totalCost,
        Object.entries(proposal.match.roles).map(([role, node]) => `${role}=${node.sourceId}`).join(" | "),
        proposal.match.supportingEdges.map((edge) =>
          `${edge.sourceRole}-${edge.edgeType}-${edge.targetRole}: ${edge.edgeIds.join("|")}`
        ).join(" ; "),
        provenanceForEdges(proposal.match.supportingEdges.flatMap((edge) => edge.edgeIds)),
        proposal.addedEdges.map((edge) =>
          `${edge.id}: ${edge.sourceNodeId}-${edge.edgeType}->${edge.targetNodeId} (cost=${edge.cost}; patterns=${edge.patternIndexes.join("|")})`
        ).join(" ; "),
        proposal.addedEdges.filter((edge) => edge.validity).map((edge) =>
          `${edge.id}: ${displayMappedGraphTime(edge.validity!.from)}..${displayMappedGraphTime(edge.validity!.to)}`
        ).join(" ; "),
        proposal.match.absenceConditions?.length ? "visible_projection" : "",
        proposal.match.inducedEdgeTypes?.join(" | ") ?? "",
        proposal.match.absenceConditions?.map((edge) => `${edge.sourceRole}-${edge.edgeType}-${edge.targetRole}`).join(" | ") ?? "",
        JSON.stringify({
          role_assignments: structuredRoles(proposal.match.roles),
          ...(structuredRoleAttributeConstraints(proposal.match.roles)
            ? { required_role_attributes: structuredRoleAttributeConstraints(proposal.match.roles) }
            : {}),
          observed_support_edges: structuredSupportingEdges(proposal.match.supportingEdges),
          hypothetical_additions: proposal.addedEdges.map((edge) => ({
            id: edge.id,
            source_node_id: edge.sourceNodeId,
            target_node_id: edge.targetNodeId,
            edge_type: edge.edgeType,
            attributes: edge.attributes ?? {},
            cost: edge.cost,
            pattern_indexes: edge.patternIndexes,
            validity: edge.validity ?? null
          })),
          absence_conditions: proposal.match.absenceConditions ?? [],
          induced_edge_types: proposal.match.inducedEdgeTypes ?? []
        })
      ]);
    }
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");
    const fileStem = (selectedTemplate?.id ?? "typed_motif").replace(/[^a-zA-Z0-9_-]+/g, "_");
    downloadCsvText(`${fileStem}_counterfactual_proposals.csv`, csv);
  }
</script>

{#if open}
  <section
    class="motif-panel"
    role={compactModal ? "dialog" : undefined}
    aria-modal={compactModal ? "true" : undefined}
    aria-labelledby="motif-analysis-heading"
    tabindex="-1"
  >
    <header>
      <div>
        <h3 id="motif-analysis-heading">{panelHeading}</h3>
        {#if templates.length > 0}
          <p>
            {selectedHasInducedConditions
            ? `Required relationships and induced checks on ${selectedInducedEdgeTypes.length} ${selectedInducedEdgeTypes.length === 1 ? "edge type" : "edge types"} in the filtered projection.`
            : selectedHasAbsenceConditions
            ? "Required relationships and absences are evaluated in the filtered projection."
            : selectedTemporalSemantics === "coValid"
            ? "The instance's relationships must share an instant of validity."
            : selectedTemporalSemantics === "orderedByStart"
              ? `Compares validity start times in the declared edge order${selectedStrictTemporalOrder ? ", strictly" : ", allowing ties"}.`
              : "Role assignments and motif relationships in the filtered projection."}
          </p>
          {#if selectedHasInducedConditions}
            <details class="induced-edge-types">
              <summary>Edge types checked ·  {selectedInducedEdgeTypes.length}</summary>
              <ProgressiveList items={selectedInducedEdgeTypes} label="edge types" let:item>
                <span class="induced-edge-type"><code>{item}</code></span>
              </ProgressiveList>
            </details>
          {/if}
        {/if}
      </div>
      <button type="button" class="close" aria-label="Close relational analysis" title="Close relational analysis" on:click={() => dispatch("close")}>×</button>
    </header>

    <AnalysisProjectionScopeSummary scope={analysisScope} />
    <AnalysisCompletionStatus label={completionLabel} />

    <SolverDiagnosticsDetails
      {workerWasmMemoryStats}
      {clingoTiming}
      {showClingoTiming}
      {clingoStats}
      {showClingoStats}
    />

    {#if templates.length > 0}
    <p class="motif-configuration-note">Available motifs and groups depend on the configuration.</p>
    <div class="controls">
      <label>
        Motif
        <SearchableNodeSelect
          id="motif-analysis-template"
          bind:value={selectedTemplateIndex}
          options={searchableTemplateOptions}
          ariaLabel="Search for a configured motif"
          placeholder="Search for a motif..."
          emptyMessage="No motif configured."
          noResultsMessage="No motifs match the search."
          singularResultLabel="motif found"
          pluralResultLabel="motifs found"
          disabledDescriptionId={running ? "analysis-in-progress-status" : undefined}
          disabled={running || templates.length === 0}
          on:change={clearResults}
        />
      </label>
      <label>
        Group
        <SearchableNodeSelect
          id="motif-analysis-group"
          bind:value={selectedGroup}
          options={searchableGroupOptions}
          ariaLabel="Search for a group for motif analysis"
          placeholder="All nodes"
          disabledDescriptionId={running ? "analysis-in-progress-status" : undefined}
          disabled={running}
          on:change={clearResults}
        />
      </label>
      <button type="button" class="run" on:click={run} aria-describedby={motifAnalysisActionDescriptionIds} disabled={running || !selectedTemplate || !selectedRequirementsAvailable}>
        {running && activeAnalysisKind === "typedMotif" ? "Search in progress…" : "Run motif"}
      </button>
      <button type="button" on:click={count} aria-describedby={motifAnalysisActionDescriptionIds} disabled={running || !selectedTemplate || !selectedRequirementsAvailable}>
        {running && activeAnalysisKind === "motifCount" ? "Counting in progress…" : "Count instances"}
      </button>
      <details class="scenario-comparison-options" open={scenarioComparison !== null || pendingScenarioComparison === "motif"}>
        <summary>
          <span>Scenario comparison</span>
          <span class="scenario-comparison-status">{provenanceScenarioCount === 0 ? "not configured" : `${provenanceScenarioCount} ${provenanceScenarioCount === 1 ? "scenario" : "scenarios"}`}</span>
        </summary>
        <div class="scenario-comparison-body">
          {#if provenanceScenarioCount > 0}
            <button type="button" class="scenario-run" class:running={pendingScenarioComparison === "motif"} on:click={compareScenarios} aria-describedby={motifScenarioDescriptionIds} disabled={running || !scenarioComparisonAvailable || !selectedTemplate || !selectedRequirementsAvailable}>
              {pendingScenarioComparison === "motif" ? "Comparison in progress…" : "Compare instances across scenarios"}
            </button>
            {#if !scenarioComparisonAvailable}
              <small id="motif-scenario-readiness" class="field-note scenario-readiness-note" role="status" aria-live="polite">{scenarioComparisonRequirementReason}</small>
              <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Open Data and scenario configuration</button>
            {/if}
          {:else}
            <small class="field-note scenario-readiness-note">Define at least one scenario to compare instances.</small>
            <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Configure scenarios</button>
          {/if}
        </div>
      </details>
    </div>

    <div id="motif-analysis-readiness" class="readiness" role="status">
      <strong>{selectedRequirementsAvailable ? "Prerequisites met" : "Missing data prerequisites"}</strong>
      <span>{graphNodesCount} nodes · {graphEdgesCount} visible edges</span>
      {#if selectedRequirementReasons.length > 0}
        <div class="readiness-reasons">
          <ProgressiveList items={selectedRequirementReasons} label="missing prerequisites" let:item>
            <div>{item}</div>
          </ProgressiveList>
        </div>
        {#if !requirementsAvailable || (selectedIsTemporal && !temporalRequirementsAvailable)}
          <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Open Data and mapping</button>
        {/if}
      {/if}
      {#if selectedTemplateEdgeAttributeSummaries.length > 0}
        <span>Exact filters on mapped edge attributes ·  {selectedTemplateEdgeAttributeSummaries.length}:</span>
        <div class="configured-constraint-list">
          <ProgressiveList
            items={selectedTemplateEdgeAttributeSummaries}
            pageSize={templateConstraintPageSize}
            resetKey={selectedTemplate}
            label="edge constraints"
            let:item
          >
            <div>{item}</div>
          </ProgressiveList>
        </div>
      {/if}
      {#if selectedTemplateNodeAttributeSummaries.length > 0}
        <span>Exact filters on mapped node attributes ·  {selectedTemplateNodeAttributeSummaries.length}:</span>
        <div class="configured-constraint-list">
          <ProgressiveList
            items={selectedTemplateNodeAttributeSummaries}
            pageSize={templateConstraintPageSize}
            resetKey={selectedTemplate}
            label="node constraints"
            let:item
          >
            <div>{item}</div>
          </ProgressiveList>
        </div>
      {/if}
    </div>

    {#if selectedHasAbsenceConditions}
      <div class="readiness absence-semantics" role="note">
        <strong>Absent relationships</strong>
        <span>The current filters define the scope; data are assumed to be complete for these types.</span>
        <details>
          <summary>Semantics of absence constraints</summary>
          <p>A relationship configured as absent must not appear in the filtered projection. If the dataset is incomplete for the relationship type, the observed absence is not enough to conclude that the relationship is missing in the real case. The graph focus does not restrict the analysis.</p>
          {#if selectedHasInducedConditions}
            <p>For induced types, all pairs of roles are checked in the direction of the graph, including a role's relationships with itself. Types not listed are ignored, except for positive edges explicitly required.</p>
          {/if}
        </details>
      </div>
    {/if}
    {#if !hasRun && !error}
      <details class="motif-enumeration-details">
        <summary>Details on counting and enumeration</summary>
        <p>{selectedTemporalSemantics === "orderedByStart"
          ? "All valid sequences are listed; parallel edges can produce several sequences for the same role assignment."
          : "All role assignments compatible with the configured motif are listed."}</p>
        <p>Counting returns the exact total without listing instances; on dense graphs it may take longer.</p>
      </details>
    {/if}
    {#if motifCountMaxDurationMs !== undefined}
      <small>
        Overall counting budget:  {motifCountMaxDurationMs?.toLocaleString("en-US")} ms.
      </small>
    {/if}

    {#if motifCountProgress}
      <div class="readiness">
        <div role="progressbar" aria-label="Motif counting progress"
          aria-valuemin="0" aria-valuemax={motifCountProgress.total} aria-valuenow={motifCountProgress.completed}>
          <strong>{motifCountProgress.completed}/{motifCountProgress.total} steps completed</strong>
        </div>
        {#if motifCountProgress.completed < motifCountProgress.total && running}
          <button
            type="button"
            on:click={() => dispatch("cancelCount")}
            aria-describedby={motifCountNotice.startsWith("Cancellation") ? "motif-count-cancel-status" : undefined}
            disabled={motifCountNotice.startsWith("Cancellation")}
          >
            {motifCountNotice.startsWith("Cancellation") ? "Cancellation in progress…" : "Stop count"}
          </button>
        {/if}
      </div>
    {/if}

    {#if motifCountNotice}
      <div id="motif-count-cancel-status" class="readiness" role="status">{motifCountNotice}</div>
    {/if}

    {#if motifCountError}
      <AnalysisErrorMessage message={motifCountError} />
    {/if}

    {#if motifCountHasRun && motifCount !== undefined}
      <div class="summary" role="status">
        <strong>{motifCount}</strong>
        {selectedTemporalSemantics === "orderedByStart"
          ? motifCount === "1" ? " valid temporal sequence" : " valid temporal sequences"
          : motifCount === "1" ? " motif instance" : " motif instances"}
        {#if motifCountTimeMs !== undefined}<span> · {formatItalianNumber(motifCountTimeMs, 1)} ms</span>{/if}
        <p>Exact count for the current motif and visible projection. The individual nodes and edges of each instance are not shown; if the computation is interrupted, no partial total appears.</p>
      </div>
    {/if}

    {#if error}
      <AnalysisErrorMessage message={error} />
    {/if}

    {#if scenarioComparisonProgress}
      <div class="readiness" role="status">{scenarioComparisonProgress}</div>
    {/if}
    {#if scenarioComparisonError}
      <AnalysisErrorMessage message={scenarioComparisonError} />
    {/if}
    {#if scenarioComparison}
      <div class="summary" role="status" aria-label="Comparison of motif presence across scenarios">
        <strong>{scenarioComparison.memberships.length}</strong>
        {scenarioComparison.memberships.length === 1 ? " distinct role assignment" : " distinct role assignments"}
        · {scenarioComparisonCautiousCount} present in all scenarios · {scenarioComparisonBraveOnlyCount} present in some scenarios
        {#if scenarioComparisonTimeMs !== undefined}<span> · {formatItalianNumber(scenarioComparisonTimeMs, 1)} ms in total</span>{/if}
        <div class="results-heading">
          <strong>Presence by role assignment</strong>
          <button type="button" on:click={exportScenarioComparison}>Export CSV</button>
        </div>
        <div class="readiness">
          {#each visibleMotifScenarioSummaries as scenario (scenario.scenarioId)}
            <span>{scenario.scenarioLabel}: {scenario.distinctRoleAssignments} {scenario.distinctRoleAssignments === 1 ? "assignment" : "assignments"} · {scenario.nodesCount} nodes ·  {scenario.linksCount} {scenario.linksCount === 1 ? "edge" : "edges"} · complete enumeration · {formatItalianNumber(scenario.timeMs, 1)} ms</span>
          {/each}
        </div>
        <ResultListPager
          total={scenarioComparison.scenarios.length}
          visible={visibleMotifScenarioSummaries.length}
          pageSize={scenarioDetailPageSize}
          label="motif scenarios"
          showMore={() => visibleMotifScenarioLimit += scenarioDetailPageSize}
        />
        <div class="readiness">
          <strong>Comparison scope</strong>
          <span>Group:  {scenarioComparison.queryScope.selectedGroup || "all nodes"} · direction:  {scenarioComparison.queryScope.graphDirection}</span>
          <span>Time window:  {scenarioComparison.queryScope.timelineWindow || "inactive"} · minimum confidence:  {scenarioComparison.queryScope.minimumEdgeConfidence ?? "not applied"}</span>
          <GraphFilterSummary
            types={scenarioComparison.queryScope.viewFilters.types}
            groups={scenarioComparison.queryScope.viewFilters.groups}
            degreeFilters={scenarioComparison.queryScope.viewFilters.degreeFilters}
          />
        </div>
        {#if scenarioComparison.memberships.length > 0}
          <ul class="results">
            {#each scenarioComparison.memberships.slice(0, visibleScenarioMembershipLimit) as membership, index}
              {@const visibleEvidence = visibleMotifScenarioEvidence(membership)}
              <li class="match scenario-membership">
                <strong>{index + 1}. {membership.status === "brave-and-cautious" ? "Present in all scenarios" : "Present in some scenarios"}</strong>
                <details class="role-assignment-details">
                  <summary>Role assignment ·  {scenarioComparison.roleNames.length}</summary>
                  <div class="role-assignment-list">
                    <ProgressiveList items={scenarioComparison.roleNames} resetKey={membership} label="assigned roles" let:item={role}>
                      <span><strong>{role}</strong>: {membership.roleAssignments[role] ?? "unassigned"}</span>
                    </ProgressiveList>
                  </div>
                </details>
                <span>Present in {membership.scenariosPresent}/{membership.totalScenarios} scenarios</span>
                <div class="world-witnesses">
                  {#each visibleEvidence as evidence (evidence.scenarioId)}
                    <button type="button" aria-describedby={running ? "analysis-in-progress-status" : undefined} disabled={running} on:click={() => inspectScenarioMatch(evidence.scenarioId, evidence.match)}>
                      Show an instance in  {evidence.scenarioLabel}
                    </button>
                  {/each}
                </div>
                <ResultListPager
                  total={membership.evidenceByScenario.length}
                  visible={visibleEvidence.length}
                  pageSize={scenarioDetailPageSize}
                  label="scenarios with an instance"
                  showMore={() => showMoreMotifScenarioEvidence(membership)}
                />
              </li>
            {/each}
          </ul>
          <ResultListPager
            total={scenarioComparison.memberships.length}
            visible={Math.min(scenarioComparison.memberships.length, visibleScenarioMembershipLimit)}
            pageSize={100}
            label="assegnamenti"
            showMore={() => visibleScenarioMembershipLimit += 100}
          />
        {:else}
          <p>No role assignment realizes the motif in any of the declared scenarios.</p>
          <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Review motif and scenarios in Data</button>
        {/if}
        <small>Presence follows the role assignment; supporting edges may vary across scenarios.</small>
        <details class="scenario-interpretation">
          <summary>How to read presence and identity</summary>
          <p>
            An instance's identity is the ordered assignment of all roles, including context roles, to node source IDs. Different edges or times can support the same instance in different scenarios; the comparison does not claim that the same edge or the same instant persists. The buttons open the scenario and show a graphical example of the instance.
            {#if selectedHasAbsenceConditions} Absence and induced constraints are re-evaluated separately on each scenario's closed projection.{/if}
            “Present in some scenarios” means at least one, “present in all” requires every listed scenario. The comparison appears only when the computation finishes for all scenarios; if it is interrupted, no partial result is shown. This reading assumes the list is exhaustive and assigns no probabilities to the scenarios. Each motif is evaluated on its own projection, keeping the current group, filters, confidence threshold, and time window.
          </p>
        </details>
      </div>
    {/if}

    {#if hasRun && matches.length === 0 && !error}
      <div class="near-match-controls">
          <button type="button" on:click={diagnose} aria-describedby={motifAnalysisActionDescriptionIds} disabled={running || !selectedRequirementsAvailable}>
          {running && activeAnalysisKind === "motifNearMatch" ? "Search in progress…" : selectedIsTemporal ? "Analyze the closest structure" : "Explain the missed match"}
        </button>
        <small>
          Looks for an assignment that fills the largest number of roles and then minimizes violated structural constraints.
          This is an additional check and may take time on large graphs.
          {#if selectedIsTemporal}
            {#if selectedTemporalSemantics === "coValid"}
              With structural ties, it chooses the instant that makes more required relationships temporally active; it distinguishes relationships without valid intervals from those inactive at the chosen instant.
            {:else}
              With structural ties, it chooses the records with fewer inversions between consecutive start times; it distinguishes relationships without valid intervals.
            {/if}
          {:else}
            With equal assigned roles, it minimizes both the missing required relationships and the present edges that violate an absence constraint.
          {/if}
        </small>
      </div>
    {/if}

    {#if hasRun && matches.length === 0 && !error && counterfactualEnabled}
      <div class="counterfactual-controls">
        <button type="button" on:click={proposeCounterfactual} aria-describedby={motifAnalysisActionDescriptionIds} disabled={running || !selectedRequirementsAvailable}>
          {running && activeAnalysisKind === "motifCounterfactual" ? "Search in progress…" : "Find minimum hypothetical additions"}
        </button>
        <small>
          Evaluates only the {counterfactualCandidateCount} edges explicitly configured with a positive cost.
          The proposal is not applied to the graph; the cost orders the declared scenarios and does not express probability or causality.
          {#if selectedIsTemporal} Each candidate must declare a validity interval.{/if}
        </small>
      </div>
    {/if}

    {#if hasRun && matches.length === 0 && !error && !counterfactualEnabled}
      <CounterfactualConfigHint
        description="You can search for a hypothetical completion by adding candidate edges and their costs to the graph configuration."
        actionLabel="Configure candidates"
        on:openData={() => dispatch("openData")}
      />
    {/if}

    {#if counterfactualError}
      <AnalysisErrorMessage message={counterfactualError} />
    {/if}

    {#if counterfactualHasRun}
      <div class="summary" role="status">
        {#if counterfactuals.length > 0}
          <strong>{counterfactuals.length}</strong> optimal proposal{counterfactuals.length === 1 ? "" : "s"} at minimum cost
        {:else}
          No combination of the configured candidates completes the motif.
        {/if}
        {#if counterfactualTimeMs !== undefined}<span> · {formatItalianNumber(counterfactualTimeMs, 1)} ms</span>{/if}
        {#if counterfactualExcludedCandidateCount > 0}
          <p>{counterfactualExcludedCandidateCount} candidates excluded because they are outside the visible projection or the selected group.</p>
        {/if}
      </div>
    {/if}
    {#if counterfactualHasRun && counterfactuals.length === 0}
      <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Review candidates and motif constraints</button>
    {/if}

    {#if counterfactuals.length > 0}
      <div class="results-heading">
        <strong>Hypothetical proposals · total cost {counterfactuals[0].totalCost}</strong>
        <button type="button" on:click={exportCounterfactuals}>Export CSV</button>
      </div>
      <ul class="results">
        {#each visibleCounterfactuals as proposal, index}
          <li>
            <button type="button" class="match" aria-pressed={selectedCounterfactualIndex === index} on:click={() => highlightCounterfactual(proposal, index)}>
              <strong>{index + 1}. {proposal.label} · cost {proposal.totalCost}</strong>
              <span>{Object.keys(proposal.match.roles).length} roles · {proposal.addedEdges.length} hypothetical edges · {proposal.match.supportingEdges.length} observed relationships</span>
            </button>
            <details
              class="result-evidence"
              open={resultEvidenceIsOpen("counterfactual", index)}
              on:toggle={(event) => setResultEvidenceOpen("counterfactual", index, event.currentTarget.open)}
            >
              <summary>Proposal details</summary>
              {#if resultEvidenceIsOpen("counterfactual", index)}
                <div class="result-evidence-content">
                  <ProgressiveList items={Object.entries(proposal.match.roles)} resetKey={proposal} label="roles" let:item>
                    <span>{item[0]}: {item[1].sourceId}</span>
                    {#if item[1].requiredAttributes}<span>Required attributes for  {item[0]}: {formatAttributeConstraints(item[1].requiredAttributes)}</span>{/if}
                  </ProgressiveList>
                  <ProgressiveList items={proposal.addedEdges} resetKey={proposal} label="hypothetical edges" let:item>
                    <span>
                      {#if formatAttributeConstraints(item.attributes)}Hypothesized attributes:  {formatAttributeConstraints(item.attributes)} · {/if}
                      Hypothetical addition {item.id}: {item.sourceNodeId} —{item.edgeType}→ {item.targetNodeId} · cost {item.cost} · {item.patternIndexes.length} motif relationships
                      {#if item.validity} · validity {displayMappedGraphTime(item.validity.from)}–{displayMappedGraphTime(item.validity.to)}{/if}
                    </span>
                    <details class="edge-record-evidence">
                      <summary>Associated motif relationships ·  {item.patternIndexes.length}</summary>
                      <ProgressiveList items={item.patternIndexes} resetKey={item} label="motif relationships" let:item={patternIndex}>
                        <span>Relationship {patternIndex + 1}</span>
                      </ProgressiveList>
                    </details>
                  </ProgressiveList>
                  <ProgressiveList items={proposal.match.supportingEdges} resetKey={proposal} label="observed relationships" let:item>
                    {#if item.edgeIds.length > 0}
                    <span>
                      {#if formatAttributeConstraints(item.attributes)}Required attributes:  {formatAttributeConstraints(item.attributes)} · {/if}
                      Observed support {item.sourceRole} —{item.edgeType}→ {item.targetRole} · {item.edgeIds.length} edge records
                    </span>
                    <details class="edge-record-evidence">
                      <summary>Show record IDs and sources</summary>
                      <ProgressiveList items={item.edgeIds} resetKey={item} label="edge records" let:item={edgeId}>
                        <span><code>{edgeId}</code></span>
                        <ProvenanceReferences
                          references={provenanceReferencesForEdge(edgeId)}
                          fallback={provenanceForEdge(edgeId)}
                          resetKey={edgeId}
                        />
                      </ProgressiveList>
                    </details>
                    {/if}
                  </ProgressiveList>
                  <ProgressiveList items={proposal.match.absenceConditions ?? []} resetKey={proposal} label="required absences" let:item>
                    <span>Relationship absent in the visible projection:  {item.sourceRole} —{item.edgeType}→ {item.targetRole}</span>
                  </ProgressiveList>
                </div>
              {/if}
            </details>
          </li>
        {/each}
      </ul>
      <ResultListPager
        total={counterfactuals.length}
        visible={visibleCounterfactuals.length}
        pageSize={100}
        label="proposals"
        showMore={() => visibleCounterfactualLimit += 100}
      />
      <small>Highlights show only the observed support; hypothetical edges remain separate.</small>
      <details class="counterfactual-evidence-details">
        <summary>Evidence details</summary>
        <p>Hypothetical edges do not enter the graph view. Optimality depends on the candidate edges, the costs, the motif, and the current projection.</p>
      </details>
    {/if}

    {#if nearMatchError}
      <AnalysisErrorMessage message={nearMatchError} />
    {/if}

    {#if hasRun && !error}
      <div class="summary" role="status">
        <strong>{matches.length}</strong>
        {selectedTemporalSemantics === "orderedByStart"
          ? matches.length === 1 ? " valid sequence" : " valid sequences"
          : matches.length === 1 ? " motif instance" : " motif instances"}
        {#if timeMs !== undefined}<span> · {formatItalianNumber(timeMs, 1)} ms</span>{/if}
        {#if matches.length === 0}
          <p>
            {selectedTemporalSemantics === "orderedByStart"
              ? "No sequence of observed relationships respects the required order of validity start times."
              : selectedTemporalSemantics === "coValid"
                ? "No assignment has all the required relationships at the same instant."
                : "No assignment realizes the motif with the required types and relationships."}
          </p>
        {/if}
      </div>
    {/if}

    {#if matches.length > 0}
      <div class="results-heading">
        <strong>Roles and relationships present</strong>
        <button type="button" on:click={exportResults}>Export CSV</button>
      </div>
      <ul class="results">
        {#each visibleMatches as match, index}
          <li>
            <button type="button" class="match" aria-pressed={selectedMatchIndex === index} on:click={() => highlightMatch(match, index)}>
              <strong>{index + 1}. {match.label}</strong>
              {#if match.timeValue !== undefined}<span>Common instant of validity:  {displayMappedGraphTime(match.timeValue)}</span>{/if}
              {#if match.maximumSpan}<span>Maximum span between the first and the last start:  {match.maximumSpan.value} {match.maximumSpan.unit}</span>{/if}
              <span>{Object.keys(match.roles).length} roles · {match.supportingEdges.length} relationships · {match.nodeIds.length} nodes</span>
            </button>
            <details
              class="result-evidence"
              open={resultEvidenceIsOpen("match", index)}
              on:toggle={(event) => setResultEvidenceOpen("match", index, event.currentTarget.open)}
            >
              <summary>Instance details</summary>
              {#if resultEvidenceIsOpen("match", index)}
                <div class="result-evidence-content">
                  <ProgressiveList items={Object.entries(match.roles)} resetKey={match} label="roles" let:item>
                    <span>{item[0]}: {item[1].sourceId}</span>
                    {#if item[1].requiredAttributes}<span>Required attributes for  {item[0]}: {formatAttributeConstraints(item[1].requiredAttributes)}</span>{/if}
                  </ProgressiveList>
                  <ProgressiveList items={match.supportingEdges} resetKey={match} label="relationships" let:item>
                    <span>
                      {#if formatAttributeConstraints(item.attributes)}Required attributes:  {formatAttributeConstraints(item.attributes)} · {/if}
                      {item.sourceRole} —{item.edgeType}→ {item.targetRole} · {item.edgeIds.length} edge records
                      {#if item.startTimeValue !== undefined} · inizio {displayMappedGraphTime(item.startTimeValue)}{/if}
                    </span>
                    {#if item.edgeIds.length > 0}
                      <details class="edge-record-evidence">
                        <summary>Show record IDs and sources</summary>
                        <ProgressiveList items={item.edgeIds} resetKey={item} label="edge records" let:item={edgeId}>
                          <span><code>{edgeId}</code></span>
                          <ProvenanceReferences
                            references={provenanceReferencesForEdge(edgeId)}
                            fallback={provenanceForEdge(edgeId)}
                            resetKey={edgeId}
                          />
                        </ProgressiveList>
                      </details>
                    {/if}
                  </ProgressiveList>
                  <ProgressiveList items={match.absenceConditions ?? []} resetKey={match} label="required absences" let:item>
                    <span>Relationship absent in the visible projection:  {item.sourceRole} —{item.edgeType}→ {item.targetRole}</span>
                  </ProgressiveList>
                </div>
              {/if}
            </details>
          </li>
        {/each}
      </ul>
      <ResultListPager
        total={matches.length}
        visible={visibleMatches.length}
        pageSize={100}
        label="instances"
        showMore={() => visibleLimit += 100}
      />
      <small>
        Each instance assigns distinct nodes to the roles and shows at least one edge record for every required relationship.
        {#if selectedHasAbsenceConditions} Absent relationships are evaluated in the visible projection and require complete data for the types indicated.{/if}
      </small>
      <details class="instance-interpretation">
        <summary>Check details</summary>
        <p>
        For co-validity it also shows the common instant; for temporal order it shows the record and validity start used at each step.
        Types and intervals follow the mapping and the motif schema; the check proves structural compatibility, not causality or historical truth.
        </p>
      </details>
    {/if}

    {#if nearMatchHasRun && nearMatches.length > 0}
      <div class="summary" role="status">
        <strong>{nearMatches.length}</strong> {nearMatches.length === 1 ? "closest configuration" : "closest configurations"} {nearMatches[0].temporalEvidence ? "temporal" : "structural"}
        {#if nearMatchTimeMs !== undefined}<span> · {formatItalianNumber(nearMatchTimeMs, 1)} ms</span>{/if}
        {#if nearMatches[0].temporalEvidence}
          <p>First the assigned roles are maximized, then the existing relationships; finally the temporal incompatibilities are reduced.</p>
        {:else}
          <p>First the number of assigned roles is maximized; then the total number of missing required relationships and violated absence constraints is minimized.</p>
        {/if}
        <p>The best score is proven; the list may not include all tied configurations.</p>
      </div>
      <div class="results-heading">
        <strong>{nearMatches[0].temporalEvidence ? "Closest temporal matches" : "Closest structural matches"}</strong>
        <button type="button" on:click={exportNearMatches}>Export CSV</button>
      </div>
      <ul class="near-matches">
        {#each visibleNearMatches as nearMatch, index}
          <li class="near-match">
            <button type="button" class="match" aria-pressed={selectedNearMatchIndex === index} on:click={() => highlightNearMatch(nearMatch, index)}>
              <strong>{index + 1}. {nearMatch.label}</strong>
              <span>Assigned roles:  {Object.keys(nearMatch.roles).length} / {Object.keys(selectedTemplate?.roles ?? {}).length} · missing relationships:  {nearMatch.missingPatterns.length} · violated absences:  {nearMatch.violatedAbsencePatterns.length}</span>
            </button>
            <details
              class="result-evidence"
              open={resultEvidenceIsOpen("nearMatch", index)}
              on:toggle={(event) => setResultEvidenceOpen("nearMatch", index, event.currentTarget.open)}
            >
              <summary>Diagnosis details</summary>
              {#if resultEvidenceIsOpen("nearMatch", index)}
                <div class="result-evidence-content">
              <ProgressiveList items={Object.entries(nearMatch.roles)} resetKey={nearMatch} label="assigned roles" let:item>
                <span>{item[0]}: {item[1].sourceId}</span>
                {#if item[1].requiredAttributes}<span>Required attributes for  {item[0]}: {formatAttributeConstraints(item[1].requiredAttributes)}</span>{/if}
              </ProgressiveList>
              <ProgressiveList items={nearMatch.missingRoles} resetKey={nearMatch} label="roles without a candidate" let:item>
                <span>No candidate for the role in the current visible projection:  {item}</span>
                {#if selectedTemplate?.roles[item]?.attributes}
                  <span>Required filters for  {item}: {formatAttributeConstraints(selectedTemplate.roles[item].attributes)}</span>
                {/if}
              </ProgressiveList>
              <ProgressiveList items={nearMatch.missingPatterns} resetKey={nearMatch} label="missing relationships" let:item>
                {#if formatAttributeConstraints(item.attributes)}<span>Required filters:  {formatAttributeConstraints(item.attributes)}</span>{/if}
                <span>Relationship not found in the current visible projection:  {item.sourceRole} —{item.edgeType}→ {item.targetRole}</span>
              </ProgressiveList>
              <ProgressiveList items={nearMatch.unresolvedPatterns} resetKey={nearMatch} label="unevaluable relationships" let:item>
                {#if formatAttributeConstraints(item.attributes)}<span>Required filters:  {formatAttributeConstraints(item.attributes)}</span>{/if}
                <span>Relationship cannot be evaluated because a role is missing:  {item.sourceRole} —{item.edgeType}→ {item.targetRole}</span>
              </ProgressiveList>
              <ProgressiveList items={nearMatch.violatedAbsencePatterns} resetKey={nearMatch} label="violated absences" let:item>
                <span>
                  Relationship present but declared absent:  {item.sourceRole} —{item.edgeType}→ {item.targetRole} · {item.edgeIds.length} edge records
                </span>
                <details class="edge-record-evidence">
                  <summary>Show record IDs and sources</summary>
                  <ProgressiveList items={item.edgeIds} resetKey={item} label="edge records" let:item={edgeId}>
                    <span><code>{edgeId}</code></span>
                    <ProvenanceReferences
                      references={provenanceReferencesForEdge(edgeId)}
                      fallback={provenanceForEdge(edgeId)}
                      resetKey={edgeId}
                    />
                  </ProgressiveList>
                </details>
              </ProgressiveList>
              <ProgressiveList items={nearMatch.unresolvedAbsencePatterns} resetKey={nearMatch} label="unevaluable absences" let:item>
                <span>Absence cannot be evaluated because a role is missing:  {item.sourceRole} —{item.edgeType}→ {item.targetRole}</span>
              </ProgressiveList>
              <ProgressiveList items={nearMatch.supportingEdges} resetKey={nearMatch} label="present relationships" let:item>
                {#if item.edgeIds.length > 0}
                <span>
                  {#if formatAttributeConstraints(item.attributes)}Required attributes:  {formatAttributeConstraints(item.attributes)} · {/if}
                  Relationship present:  {item.sourceRole} —{item.edgeType}→ {item.targetRole} · {item.edgeIds.length} edge records
                </span>
                <details class="edge-record-evidence">
                  <summary>Show record IDs and sources</summary>
                  <ProgressiveList items={item.edgeIds} resetKey={item} label="edge records" let:item={edgeId}>
                    <span><code>{edgeId}</code></span>
                    <ProvenanceReferences
                      references={provenanceReferencesForEdge(edgeId)}
                      fallback={provenanceForEdge(edgeId)}
                      resetKey={edgeId}
                    />
                  </ProgressiveList>
                </details>
                {/if}
              </ProgressiveList>
              {#if nearMatch.temporalEvidence}
                {#if nearMatch.temporalEvidence.maximumSpan}
                  <span>
                    Maximum window {nearMatch.temporalEvidence.maximumSpan.value} {nearMatch.temporalEvidence.maximumSpan.unit}:
                    {nearMatch.temporalEvidence.spanViolation ? "exceeded" : "respected"}
                  </span>
                {/if}
                {#if nearMatch.temporalEvidence.timeValue !== undefined}
                  <span>Chosen instant that makes several relationships active simultaneously:  {displayMappedGraphTime(nearMatch.temporalEvidence.timeValue)}</span>
                {/if}
                <ProgressiveList items={nearMatch.temporalEvidence.unavailablePatterns} resetKey={nearMatch} label="unavailable intervals" let:item>
                  <span>Temporal interval missing or invalid:  {item.sourceRole} —{item.edgeType}→ {item.targetRole}</span>
                </ProgressiveList>
                <ProgressiveList items={nearMatch.temporalEvidence.inactivePatterns} resetKey={nearMatch} label="inactive relationships" let:item>
                  <span>No record active at the chosen instant:  {item.sourceRole} —{item.edgeType}→ {item.targetRole}</span>
                </ProgressiveList>
                <ProgressiveList items={nearMatch.temporalEvidence.orderViolations} resetKey={nearMatch} label="temporal inversions" let:item>
                  <span>Order reversed between relationships {item.firstIndex} and {item.secondIndex}</span>
                </ProgressiveList>
                <ProgressiveList items={nearMatch.temporalEvidence.supportingEdges} resetKey={nearMatch} label="temporal relationships" let:item>
                  {#if item.edgeIds.length > 0}
                  <span>
                    Temporal support {item.sourceRole} —{item.edgeType}→ {item.targetRole} · {item.edgeIds.length} edge records
                    {#if item.startTimeValue !== undefined} · inizio {displayMappedGraphTime(item.startTimeValue)}{/if}
                  </span>
                  <details class="edge-record-evidence">
                    <summary>Show record IDs and sources</summary>
                    <ProgressiveList items={item.edgeIds} resetKey={item} label="edge records" let:item={edgeId}>
                      <span><code>{edgeId}</code></span>
                      <ProvenanceReferences
                        references={provenanceReferencesForEdge(edgeId)}
                        fallback={provenanceForEdge(edgeId)}
                        resetKey={edgeId}
                      />
                    </ProgressiveList>
                  </details>
                  {/if}
                </ProgressiveList>
              {/if}
                </div>
              {/if}
            </details>
          </li>
        {/each}
      </ul>
      <ResultListPager
        total={nearMatches.length}
        visible={visibleNearMatches.length}
        pageSize={100}
        label="diagnosi"
        showMore={() => visibleNearMatchLimit += 100}
      />
      <small>
        This is a structural explanation ordered by the declared criterion: it does not propose adding edges and does not attribute causal meaning to them.
        {#if nearMatches[0].temporalEvidence}
          For co-validity, the time is chosen among the endpoints of the mapped intervals; for ordering, the sequences found reduce consecutive inversions. The temporal optimum describes a realization of the motif, not a causal intervention.
        {/if}
      </small>
    {/if}
    {:else if ["typedMotif", "motifScenarioComparison", "motifCount", "motifNearMatch", "motifCounterfactual"].includes(activeAnalysisKind) || (!activeAnalysisKind && !signedTriadsEnabled && !contextualCliqueConfig)}
      <div class="readiness empty-motif-configuration" role="status">
        <p>No typed motif is configured. To start a motif analysis, add a template in Data.</p>
        <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Configure motifs in Data</button>
      </div>
    {/if}

    {#if contextualCliqueConfig}
      <ContextualCliquePanel
        config={contextualCliqueConfig}
        running={running}
        available={contextualCliqueAvailable}
        requirementReasons={contextualCliqueRequirementReasons}
        bind:selectedGroup={contextualCliqueGroup}
        bind:enumerateAllOptima={contextualCliqueEnumerateAllOptima}
        results={contextualCliqueResults}
        hasRun={contextualCliqueHasRun}
        error={contextualCliqueError}
        timeMs={contextualCliqueTimeMs}
        graphNodesCount={graphNodesCount}
        graphEdgesCount={graphEdgesCount}
        {availableGroups}
        {nodeLabelById}
        on:run={(event) => dispatch("runContextualClique", event.detail)}
        on:clear={() => dispatch("clearContextualClique")}
        on:criteriaChange={() => dispatch("clearContextualClique")}
        on:highlight={(event) => dispatch("highlightContextualClique", event.detail)}
        on:openData={() => dispatch("openData")}
      />
    {/if}

    {#if signedTriadsEnabled}
      <section class="signed-triad-section" aria-label="Balance of signed triads">
        <div class="signed-triad-heading">
          <div>
            <h4>Balance of signed triads</h4>
            <small>
              Attribute: <code>{signedTriadAttribute}</code>; positive values: <code>{JSON.stringify(signedTriadPositiveValues)}</code>; negative values: <code>{JSON.stringify(signedTriadNegativeValues)}</code>; edge types: <code>{signedTriadEdgeTypes.length ? JSON.stringify(signedTriadEdgeTypes) : "all"}</code>. A triad is balanced when it contains an even number of negative dyads; the classification describes the configured structure and does not infer sentiments or causality.
            </small>
          </div>
        </div>
        {#if signedTriadContract}
          <details class="signed-triad-contract">
            <summary>Classification rules</summary>
            <p>{signedTriadContract.querySemantics}</p>
            <small>
              {getTaskEnumerationDescription("signedTriads")} · encoding: {signedTriadContract.aspEncoding} v{signedTriadContract.encodingVersion} ·
              input data:  {signedTriadContract.inputPredicates.join(", ")} · result:  {signedTriadContract.witnessPredicates.join(", ")} ·
              parser: {signedTriadContract.parser}.
            </small>
          </details>
        {/if}
        <div class="controls">
          <label>
            Group
            <SearchableNodeSelect
              id="signed-triad-group"
              bind:value={signedTriadGroup}
              options={searchableGroupOptions}
              ariaLabel="Search for a group for signed triads"
              placeholder="All nodes"
              disabledDescriptionId={running ? "analysis-in-progress-status" : undefined}
              disabled={running}
              on:change={clearSignedTriadResults}
            />
          </label>
          <button type="button" class="run" on:click={runSignedTriads} aria-describedby={signedTriadActionDescriptionIds} disabled={running || !signedTriadRequirementsAvailable}>
            {running && activeAnalysisKind === "signedTriads" ? "Classification in progress…" : "Classify triads"}
          </button>
          <details class="scenario-comparison-options" open={signedTriadScenarioComparison !== null || pendingScenarioComparison === "signedTriads"}>
            <summary>
              <span>Scenario comparison</span>
              <span class="scenario-comparison-status">{provenanceScenarioCount === 0 ? "not configured" : `${provenanceScenarioCount} ${provenanceScenarioCount === 1 ? "scenario" : "scenarios"}`}</span>
            </summary>
            <div class="scenario-comparison-body">
              {#if provenanceScenarioCount > 0}
                <button type="button" class="run scenario-run" class:running={pendingScenarioComparison === "signedTriads"} on:click={compareSignedTriadScenarios} aria-describedby={signedTriadScenarioDescriptionIds} disabled={running || !signedTriadScenarioComparisonAvailable}>
                  {pendingScenarioComparison === "signedTriads" ? "Comparison in progress…" : "Compare triads across scenarios"}
                </button>
                {#if !signedTriadScenarioComparisonAvailable}
                  <small id="signed-triad-scenario-readiness" class="field-note scenario-readiness-note" role="status" aria-live="polite">{signedTriadScenarioComparisonRequirementReason}</small>
                  <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Open Data and scenario configuration</button>
                {/if}
              {:else}
                <small class="field-note scenario-readiness-note">Define at least two scenarios to compare triads.</small>
                <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Configure scenarios</button>
              {/if}
            </div>
          </details>
        </div>
        <div id="signed-triad-readiness" class="readiness" role="status">
          <strong>{signedTriadRequirementsAvailable ? "Prerequisites met" : "Prerequisites not met"}</strong>
          <span>{graphNodesCount} nodes · {graphEdgesCount} visible edges</span>
          {#if signedTriadRequirementReasons.length > 0}
            <div class="readiness-reasons">
              <ProgressiveList items={signedTriadRequirementReasons} label="triad prerequisites" let:item>
                <div>{item}</div>
              </ProgressiveList>
            </div>
            <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Open Data and mapping</button>
          {/if}
        </div>
        <small>Concordant parallel records count as one dyad; discordant records or missing signs prevent the computation.</small>
        <details class="triad-record-details">
          <summary>Details on records and projection</summary>
          <p>Concordant records keep all source IDs. Self-loops are excluded from triangles and the current filters define the graph examined.</p>
        </details>

        {#if signedTriadError}
          <AnalysisErrorMessage message={signedTriadError} />
        {/if}
        {#if signedTriadHasRun}
          <div class="summary" role="status">
            <strong>{signedTriadSummary.completeTriadCount}</strong> complete triads ·  {signedTriadSummary.balancedTriadCount} balanced ·  {signedTriadSummary.unbalancedTriadCount} unbalanced · balanced share: 
            {#if signedTriadSummary.balancedShare === null}
              n/d
            {:else}
              {formatItalianNumber(signedTriadSummary.balancedShare * 100, 1)}%
            {/if}
            <small>The share is computed only over the complete triangles classified in the current projection.</small>
            {#if signedTriadTimeMs !== undefined}<span> · {formatItalianNumber(signedTriadTimeMs, 1)} ms</span>{/if}
            {#if signedTriadResults.length === 0}<p>The current projection contains no complete triangles.</p>{/if}
          </div>
        {/if}
        {#if signedTriadHasRun && !signedTriadError && signedTriadResults.length === 0}
          <div class="signed-triad-next-step">
            <p>If you expected triads, check the current filters and the mapping of polarity and edge types.</p>
            <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Review Data and mapping</button>
          </div>
        {/if}
        {#if signedTriadResults.length > 0}
          <div class="results-heading">
            <strong>Triads classified by polarity</strong>
            <button type="button" on:click={exportSignedTriads}>Export CSV</button>
          </div>
          {#if signedTriadFocusedKey}
            <div class="signed-triad-focus-status" role="status">
              3D focus active: nodes and links outside the selected triad are hidden only in the view; data and results remain unchanged.
              <button type="button" on:click={clearSignedTriadFocus}>Show full network</button>
            </div>
          {/if}
          <ul class="results">
            {#each visibleSignedTriads as triad, index (`${triad.nodeIds.join("|")}-${index}`)}
              <li class="signed-triad-item">
                <button type="button" class="match signed-triad-match" aria-pressed={selectedSignedTriadKey === signedTriadResultKey(triad)} on:click={() => highlightSignedTriadResult(triad)}>
                  <strong>{index + 1}. {triad.balanced ? "Balanced" : "Unbalanced"} · {triad.negativeDyadCount} negative dyads</strong>
                  <span>{triad.nodeIds.map(signedTriadNodeDisplay).join(" · ")}</span>
                  {#each triad.dyads as dyad}
                    {@const evidenceKey = signedTriadDyadEvidenceKey(triad.nodeIds, "current", dyad)}
                    {@const visibleEdgeRecords = visibleSignedTriadEdgeRecords(evidenceKey, dyad.edgeRecords)}
                    <span>{signedTriadNodeDisplay(dyad.sourceNodeId)} — {dyad.polarity} — {signedTriadNodeDisplay(dyad.targetNodeId)}: {visibleEdgeRecords.map((record) => record.id).join(", ")}</span>
                  {/each}
                </button>
                <button
                  type="button"
                  class="signed-triad-focus"
                  class:active={signedTriadFocusedKey !== "" && signedTriadFocusedKey === triad.nodeIds.join("\u0000")}
                  aria-pressed={signedTriadFocusedKey !== "" && signedTriadFocusedKey === triad.nodeIds.join("\u0000")}
                  on:click={() => signedTriadFocusedKey !== "" && signedTriadFocusedKey === triad.nodeIds.join("\u0000")
                    ? clearSignedTriadFocus()
                    : focusSignedTriad(triad)}
                >
                  {signedTriadFocusedKey !== "" && signedTriadFocusedKey === triad.nodeIds.join("\u0000")
                    ? "Restore network in 3D"
                    : "Isolate triad in 3D"}
                </button>
                {#each triad.dyads as dyad}
                  {@const evidenceKey = signedTriadDyadEvidenceKey(triad.nodeIds, "current", dyad)}
                  {@const visibleEdgeRecords = visibleSignedTriadEdgeRecords(evidenceKey, dyad.edgeRecords)}
                  <ResultListPager
                    total={dyad.edgeRecords.length}
                    visible={visibleEdgeRecords.length}
                    pageSize={scenarioDetailPageSize}
                    label="edge records of the relationship"
                    showMore={() => showMoreSignedTriadEdgeRecords(evidenceKey)}
                  />
                {/each}
              </li>
            {/each}
          </ul>
          <ResultListPager
            total={signedTriadResults.length}
            visible={visibleSignedTriads.length}
            pageSize={100}
            label="triads"
            showMore={() => visibleSignedTriadLimit += 100}
          />
          <small>Select a triad to highlight its three nodes and the records supporting each dyad. The export includes all results, even those beyond the visible list.</small>
        {/if}

        {#if signedTriadScenarioComparisonProgress}
          <div class="status" role="status">{signedTriadScenarioComparisonProgress}</div>
        {/if}
        {#if signedTriadScenarioComparisonError}
          <AnalysisErrorMessage message={signedTriadScenarioComparisonError} />
        {/if}
        {#if signedTriadScenarioComparison}
          <section class="signed-triad-scenario-comparison" aria-label="Stability of signed triads across scenarios">
            <div class="summary" role="status">
              <strong>{stableBalancedScenarioTriadCount}</strong> balanced in all scenarios · 
              <strong>{stableUnbalancedScenarioTriadCount}</strong> unbalanced in all scenarios · 
              <strong>{variableScenarioTriadCount}</strong> with a variable outcome<br />
              {signedTriadScenarioComparison.scenarios.length} scenarios compared · 
              {signedTriadScenarioComparison.memberships.length} triads classified in at least one scenario
              {#if signedTriadScenarioComparisonTimeMs !== undefined}<span> · {formatItalianNumber(signedTriadScenarioComparisonTimeMs, 1)} ms</span>{/if}
            </div>
            <GraphFilterSummary
              types={signedTriadScenarioComparison.queryScope.viewFilters.types}
              groups={signedTriadScenarioComparison.queryScope.viewFilters.groups}
              degreeFilters={signedTriadScenarioComparison.queryScope.viewFilters.degreeFilters}
            />
            <div class="results-heading">
              <strong>Stability and classifications per scenario</strong>
              <button type="button" on:click={exportSignedTriadScenarioComparison}>Export CSV</button>
            </div>
            <div class="signed-triad-world-summaries" aria-label="Balance summary per scenario">
              {#each visibleSignedTriadScenarioSummaries as scenario (scenario.scenarioId)}
                <div class="signed-triad-world-summary">
                  <strong>{scenario.scenarioLabel}</strong>
                  <span>{scenario.classifiedTriads} complete triangles · {scenario.balancedTriads} balanced · {scenario.unbalancedTriads} unbalanced</span>
                  <span>Balanced share: 
                    {#if scenario.balancedShare === null}
                      n/d
                    {:else}
                      {formatItalianNumber(scenario.balancedShare * 100, 1)}%
                    {/if}
                  </span>
                  <span>{scenario.commonTriads} triangles classified in all scenarios · balanced share on the common core: 
                    {#if scenario.balancedCommonShare === null}
                      n/d
                    {:else}
                      {formatItalianNumber(scenario.balancedCommonShare * 100, 1)}%
                    {/if}
                  </span>
                </div>
              {/each}
            </div>
            <ResultListPager
              total={signedTriadScenarioComparison.scenarios.length}
              visible={visibleSignedTriadScenarioSummaries.length}
              pageSize={scenarioDetailPageSize}
              label="scenario summaries"
              showMore={() => visibleSignedTriadScenarioSummaryLimit += scenarioDetailPageSize}
            />
            <small>“Unclassified” does not mean “unbalanced”.</small>
            {#if signedTriadScenarioComparison.memberships.length === 0}
              <div class="signed-triad-next-step">
                <p>No complete triad was classified in any scenario.</p>
                <small>If the result is unexpected, review the edge types and polarity, scenarios, and filters in Data.</small>
                <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Review types, polarity, and scenarios in Data</button>
              </div>
            {:else}
              <ul class="results signed-triad-scenario-results">
                {#each visibleSignedTriadScenarioMemberships as membership (membership.nodeIds.join("\u0000"))}
                  {@const visibleWorlds = visibleSignedTriadWorlds(membership)}
                  <li class="signed-triad-scenario-item">
                    <strong>{signedTriadStabilityLabel(membership.stability)}</strong>
                    <span>{membership.nodeIds.map(signedTriadNodeDisplay).join(" · ")}</span>
                    <details>
                      <summary>Outcome and relationships present per scenario</summary>
                      <ul>
                        {#each visibleWorlds as world (world.scenarioId)}
                          <li>
                            <strong>{world.scenarioLabel}: {signedTriadWorldStatusLabel(world.classification)}</strong>
                            {#if world.evidence}
                              <div class="signed-triad-world-evidence">
                                {#each world.evidence.dyads as dyad}
                                  {@const evidenceKey = signedTriadDyadEvidenceKey(membership.nodeIds, world.scenarioId, dyad)}
                                  {@const visibleEdgeRecords = visibleSignedTriadEdgeRecords(evidenceKey, dyad.edgeRecords)}
                                  <div class="signed-triad-dyad-evidence">
                                    <span>{signedTriadNodeDisplay(dyad.sourceNodeId)} — {dyad.polarity} — {signedTriadNodeDisplay(dyad.targetNodeId)}: {visibleEdgeRecords.map((record) => record.id).join(", ")}</span>
                                    <ResultListPager
                                      total={dyad.edgeRecords.length}
                                      visible={visibleEdgeRecords.length}
                                      pageSize={scenarioDetailPageSize}
                                      label="edge records of the relationship"
                                      showMore={() => showMoreSignedTriadEdgeRecords(evidenceKey)}
                                    />
                                  </div>
                                {/each}
                              </div>
                              <button
                                type="button"
                                class="inspect-signed-triad-scenario"
                                aria-describedby={running ? "analysis-in-progress-status" : undefined}
                                disabled={running}
                                on:click={() => inspectSignedTriadScenarioWitness(world.scenarioId, world.evidence)}
                              >
                                Show this triad in the scenario
                              </button>
                            {/if}
                          </li>
                        {/each}
                      </ul>
                      <ResultListPager
                        total={membership.worlds.length}
                        visible={visibleWorlds.length}
                        pageSize={scenarioDetailPageSize}
                        label="scenarios for this triad"
                        showMore={() => showMoreSignedTriadWorlds(membership)}
                      />
                    </details>
                  </li>
                {/each}
              </ul>
              <ResultListPager
                total={signedTriadScenarioComparison.memberships.length}
                visible={visibleSignedTriadScenarioMemberships.length}
                pageSize={100}
                label="triads"
                showMore={() => visibleSignedTriadScenarioLimit += 100}
              />
            {/if}
            <small>Shares describe the configured scenarios, not probability or reliability of the sources.</small>
            <details class="scenario-interpretation">
              <summary>How to read shares and classifications</summary>
              <p>
                The first share uses the complete triangles classified in each scenario. The share on the common core uses only the same triad IDs, classified in all scenarios; n/a indicates an empty intersection. Triads absent from the observed union remain unclassified.
                A triad is compared through its three source IDs regardless of order. “Unclassified” means the scenario did not produce a classification for that triple. Only triads classified in at least one scenario are listed. The outcome presupposes that the configured scenarios include all the cases to consider.
              </p>
            </details>
          </section>
        {/if}
      </section>
    {/if}
  </section>
{/if}

<style>
  .motif-panel {
    position: absolute;
    top: var(--solver-top);
    right: var(--solver-right);
    z-index: var(--solver-z);
    display: flex;
    flex-direction: column;
    gap: 10px;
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

  header,
  .results-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }

  h3,
  header p,
  .summary p {
    margin: 0;
  }

  .induced-edge-types {
    margin-top: 5px;
    color: #475569;
  }

  .induced-edge-types summary {
    cursor: pointer;
    font-size: 12px;
  }

  .induced-edge-type {
    display: block;
    margin-top: 4px;
  }

  header p,
  small {
    color: #475569;
  }

  .motif-configuration-note {
    margin: 0;
    color: #64748b;
    font-size: 11px;
    line-height: 1.35;
  }

  .close {
    border: 0;
    background: transparent;
    color: inherit;
    cursor: pointer;
    font-size: 22px;
  }

  .controls {
    display: grid;
    gap: 8px;
  }

  .scenario-comparison-options {
    grid-column: 1 / -1;
    display: grid;
    gap: 8px;
    padding: 8px 10px;
    border: 1px solid #dbe3ed;
    border-radius: 8px;
    background: #f8fafc;
  }

  .scenario-comparison-options > summary {
    display: flex;
    min-height: 28px;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    color: #334155;
    cursor: pointer;
    font-size: 11px;
    font-weight: 700;
    list-style-position: inside;
  }

  .scenario-comparison-options > summary:focus-visible {
    outline: 2px solid #0284c7;
    outline-offset: 2px;
    border-radius: 4px;
  }

  .scenario-comparison-status {
    color: #64748b;
    font-size: 10px;
    font-weight: 550;
  }

  .scenario-comparison-body {
    display: grid;
    gap: 8px;
  }

  .scenario-readiness-note {
    display: block;
    margin: 0;
    padding: 6px 8px;
    border-radius: 6px;
    background: #fff7e6;
    color: #75542d;
  }

  .signed-triad-section {
    display: grid;
    gap: 9px;
    padding-top: 12px;
    border-top: 1px solid #cbd5e1;
  }

  .signed-triad-scenario-comparison {
    display: grid;
    gap: 8px;
    padding-top: 10px;
    border-top: 1px solid #cbd5e1;
  }

  .signed-triad-scenario-item {
    display: grid;
    gap: 5px;
    min-width: 0;
    padding: 8px;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: #f8fafc;
    overflow-wrap: anywhere;
  }

  .signed-triad-world-summaries {
    display: grid;
    gap: 5px;
  }

  .signed-triad-world-summary {
    display: grid;
    gap: 2px;
    min-width: 0;
    padding: 7px;
    border: 1px solid #cbd5e1;
    border-radius: 5px;
    background: #f8fafc;
    overflow-wrap: anywhere;
  }

  .signed-triad-scenario-item details > ul {
    display: grid;
    gap: 5px;
    margin: 5px 0 0;
    padding-left: 18px;
  }

  .signed-triad-scenario-item details summary {
    cursor: pointer;
    color: #334155;
  }

  .signed-triad-world-evidence {
    display: grid;
    gap: 3px;
    margin-top: 3px;
  }

  .signed-triad-dyad-evidence > span {
    display: block;
    overflow-wrap: anywhere;
  }

  .inspect-signed-triad-scenario {
    justify-self: start;
    margin-top: 4px;
    padding: 4px 6px;
    border: 1px solid #a5b4fc;
    border-radius: 4px;
    background: #fff;
    color: #1e3a8a;
    cursor: pointer;
  }

  .signed-triad-contract {
    padding: 7px 9px;
    border: 1px solid #cbd5e1;
    border-radius: 7px;
    background: #f8fafc;
  }

  .signed-triad-contract summary {
    cursor: pointer;
    font-weight: 650;
  }

  .signed-triad-contract p {
    margin: 5px 0;
  }

  .signed-triad-contract small {
    color: #475569;
  }

  .signed-triad-heading h4 {
    margin: 0 0 3px;
  }

  .signed-triad-heading small,
  .signed-triad-section > small {
    color: #475569;
  }

  .signed-triad-match {
    background: #f0fdf4;
  }

  .signed-triad-item {
    display: grid;
    gap: 4px;
  }

  .signed-triad-focus,
  .signed-triad-focus-status button {
    justify-self: start;
    padding: 5px 8px;
    border: 1px solid #94a3b8;
    border-radius: 5px;
    background: #f8fafc;
    color: #0f172a;
    cursor: pointer;
  }

  .signed-triad-focus.active {
    border-color: #7c3aed;
    background: #ede9fe;
  }

  .signed-triad-focus-status {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 6px;
    padding: 7px;
    border-radius: 5px;
    background: #f5f3ff;
    color: #4c1d95;
  }

  label {
    display: grid;
    grid-template-columns: 90px 1fr;
    align-items: center;
    gap: 8px;
  }

  button {
    font: inherit;
  }

  .run {
    min-height: 36px;
    padding: 7px 10px;
    border: 1px solid #1e645d;
    border-radius: 8px;
    background: #1e645d;
    color: #fff;
    font-weight: 650;
    cursor: pointer;
  }

  .run:hover:not(:disabled) {
    border-color: #174f49;
    background: #174f49;
  }

  .run.scenario-run {
    border-color: #9abbb5;
    background: #fff;
    color: #174d47;
  }

  .scenario-run {
    min-height: 36px;
    padding: 7px 10px;
    border: 1px solid #9abbb5;
    border-radius: 8px;
    background: #fff;
    color: #174d47;
    cursor: pointer;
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

  .results-heading button {
    padding: 7px 9px;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: #f8fafc;
    color: #0f172a;
    cursor: pointer;
  }

  button:disabled {
    cursor: wait;
    opacity: 0.6;
  }

  .readiness {
    display: grid;
    gap: 3px;
    padding: 8px;
    border-radius: 6px;
    background: #f1f5f9;
  }

  .empty-motif-configuration p { margin: 0; }

  .readiness span {
    color: #475569;
  }

  .readiness-reasons {
    display: grid;
    gap: 3px;
    max-height: 140px;
    overflow: auto;
    overflow-wrap: anywhere;
  }

  .configured-constraint-list {
    display: grid;
    gap: 4px;
    color: #475569;
    font-size: 0.82rem;
  }

  .readiness-action {
    justify-self: start;
    min-height: 30px;
    padding: 5px 8px;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: #fff;
    color: #0f172a;
    font: inherit;
    font-weight: 650;
  }

  .signed-triad-next-step {
    display: grid;
    justify-items: start;
    gap: 7px;
    margin: 8px 0;
    padding: 9px;
    border: 1px solid #e2e8f0;
    border-radius: 7px;
    background: #fff;
  }

  .signed-triad-next-step p {
    margin: 0;
    color: #475569;
    font-size: 0.84rem;
    line-height: 1.45;
  }

  .readiness-action:focus-visible {
    outline: 3px solid #0284c7;
    outline-offset: 2px;
  }

  .summary {
    padding: 9px;
    border-radius: 7px;
    background: #eff6ff;
  }

  .results {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .near-match-controls {
    display: grid;
    gap: 5px;
    padding: 8px;
    border-radius: 6px;
    background: #fefce8;
  }

  .counterfactual-controls {
    display: grid;
    gap: 5px;
    padding: 8px;
    border-radius: 6px;
    background: #f0fdf4;
  }

  .counterfactual-controls button {
    justify-self: start;
    padding: 6px 8px;
  }

  .near-match-controls button {
    justify-self: start;
    padding: 6px 8px;
  }

  .near-matches {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .results > li,
  .near-match {
    overflow: hidden;
    border: 1px solid #dbe3ee;
    border-radius: 7px;
    background: #fff;
  }

  .match {
    display: grid;
    gap: 3px;
    width: 100%;
    padding: 8px;
    border: 0;
    border-radius: 5px;
    background: #eef2ff;
    color: inherit;
    text-align: left;
    cursor: pointer;
    overflow-wrap: anywhere;
  }

  .scenario-membership {
    cursor: default;
  }

  .world-witnesses {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 3px;
  }

  .world-witnesses button {
    padding: 4px 6px;
    border: 1px solid #a5b4fc;
    border-radius: 4px;
    background: #fff;
    color: #1e3a8a;
    cursor: pointer;
  }

  .role-assignment-details {
    min-width: 0;
    font-size: 0.82rem;
  }

  .role-assignment-details > summary {
    width: fit-content;
    cursor: pointer;
    font-weight: 600;
  }

  .scenario-interpretation {
    color: #475569;
    font-size: 0.78rem;
  }

  .scenario-interpretation > summary {
    width: fit-content;
    cursor: pointer;
    font-weight: 600;
  }

  .scenario-interpretation > summary:focus-visible {
    outline: 2px solid #176b80;
    outline-offset: 2px;
    border-radius: 3px;
  }

  .scenario-interpretation > p {
    margin: 5px 0 0;
  }

  .instance-interpretation {
    color: #475569;
    font-size: 0.78rem;
  }

  .instance-interpretation > summary {
    width: fit-content;
    cursor: pointer;
    font-weight: 600;
  }

  .instance-interpretation > summary:focus-visible {
    outline: 2px solid #176b80;
    outline-offset: 2px;
    border-radius: 3px;
  }

  .instance-interpretation > p {
    margin: 5px 0 0;
  }

  .triad-record-details {
    color: #475569;
    font-size: 0.78rem;
  }

  .triad-record-details > summary {
    width: fit-content;
    cursor: pointer;
    font-weight: 600;
  }

  .triad-record-details > summary:focus-visible {
    outline: 2px solid #176b80;
    outline-offset: 2px;
    border-radius: 3px;
  }

  .triad-record-details > p {
    margin: 5px 0 0;
  }

  .counterfactual-evidence-details {
    color: #475569;
    font-size: 0.78rem;
  }

  .counterfactual-evidence-details > summary {
    width: fit-content;
    cursor: pointer;
    font-weight: 600;
  }

  .counterfactual-evidence-details > summary:focus-visible {
    outline: 2px solid #176b80;
    outline-offset: 2px;
    border-radius: 3px;
  }

  .counterfactual-evidence-details > p {
    margin: 5px 0 0;
  }

  .role-assignment-list {
    display: grid;
    gap: 3px;
    max-height: 140px;
    overflow: auto;
    padding: 5px 0;
    overflow-wrap: anywhere;
  }

  .match:hover {
    background: #e0e7ff;
  }

  .match[aria-pressed="true"] {
    background: #ccfbf1;
    outline: 2px solid #0f766e;
    outline-offset: -2px;
  }

  .result-evidence {
    margin: 0 8px 7px;
    color: #334155;
    font-size: 0.78rem;
  }

  .result-evidence summary {
    width: fit-content;
    color: #334155;
    cursor: pointer;
    font-weight: 600;
  }

  .result-evidence summary:focus-visible {
    outline: 2px solid #176b80;
    outline-offset: 2px;
  }

  .edge-record-evidence {
    margin: 3px 0 2px 12px;
    color: #475569;
  }

  .edge-record-evidence summary {
    width: fit-content;
    cursor: pointer;
  }

  .edge-record-evidence code {
    overflow-wrap: anywhere;
  }

  .result-evidence-content {
    display: grid;
    gap: 4px;
    margin-top: 7px;
    padding: 8px;
    border-radius: 5px;
    background: #f8fafc;
    overflow-wrap: anywhere;
  }

  @media (max-width: 1280px) {
    .motif-panel {
      right: 12px;
      width: min(var(--solver-width), calc(100vw - 24px));
      top: calc(var(--toolbar-top) + var(--toolbar-height, 180px) + 10px);
      max-height: calc(100vh - var(--toolbar-height, 180px) - var(--toolbar-top) - 20px - var(--mobile-status-reserve, 48px));
    }
  }
</style>
