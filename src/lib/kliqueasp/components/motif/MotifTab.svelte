<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "../../graph/formatNumber.ts";
  import { displayMappedGraphTime } from "../../graph/temporalDisplay.ts";
  import ResultListPager from "../ResultListPager.svelte";
  import ProgressiveList from "../ProgressiveList.svelte";
  import ProvenanceReferences from "../ProvenanceReferences.svelte";
  import SearchableNodeSelect from "../SearchableNodeSelect.svelte";
  import { csvCell, downloadCsvText } from "../../csvExport";
  import AnalysisErrorMessage from "../AnalysisErrorMessage.svelte";
  import GraphFilterSummary from "../GraphFilterSummary.svelte";
  import CounterfactualConfigHint from "../CounterfactualConfigHint.svelte";
  import ResultStatus from "../analysis/ResultStatus.svelte";
  import ResultActions from "../analysis/ResultActions.svelte";
  import MethodDetails from "../analysis/MethodDetails.svelte";
  import StatTiles from "../charts/StatTiles.svelte";
  import BarList from "../charts/BarList.svelte";
  import type { GraphJsonScalar, GraphMotifTemplate } from "../../graph/graphModel";
  import type { TypedMotifMatch, TypedMotifNearMatch, TypedMotifCounterfactual } from "../../graph/motifTask";
  import type { TypedMotifCountPartitionProgress } from "../../graph/motifCountTask";
  import { summarizeEdgeProvenance } from "../../graph/structuralTasks";
  import { getOwnRecordValue } from "../../graph/recordUtils";
  import {
    buildProvenanceScenarioMotifCsv,
    type ProvenanceMotifMembership,
    type ProvenanceMotifScenarioComparison
  } from "../../graph/motifScenarioAnalysis";
  import {
    buildMotifScenarioInstanceItems,
    buildNearMatchCoverageItems,
    scenarioPresenceShare
  } from "../../graph/motifResultCharts.ts";

  export let running = false;
  export let activeAnalysisKind = "";
  /** False when another tab of the panel owns the current graph highlight. */
  export let highlightActive = true;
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

  const dispatch = createEventDispatcher();
  const scenarioDetailPageSize = 20;
  const templateConstraintPageSize = 20;
  let visibleLimit = 100;
  let visibleMotifScenarioLimit = scenarioDetailPageSize;
  let visibleScenarioMembershipLimit = 100;
  let visibleMotifScenarioEvidenceLimits: Record<string, number> = {};
  let visibleCounterfactualLimit = 100;
  let visibleNearMatchLimit = 100;
  let expandedResultEvidence: { kind: "counterfactual" | "match" | "nearMatch"; index: number } | null = null;
  let selectedMatchIndex: number | null = null;
  let selectedCounterfactualIndex: number | null = null;
  let selectedNearMatchIndex: number | null = null;
  /** Which list of this tab drew the current graph highlight: the 2D actions follow it. */
  let lastHighlightKind: "match" | "nearMatch" | "counterfactual" | "scenario" | null = null;
  /** Role assignment and scenario of the instance shown from the scenario comparison. */
  let inspectedScenarioKey = "";
  let previousMatches = matches;
  let previousCounterfactuals = counterfactuals;
  let previousNearMatches = nearMatches;
  let previousScenarioComparison = scenarioComparison;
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
  $: if (scenarioComparison !== previousScenarioComparison) {
    previousScenarioComparison = scenarioComparison;
    visibleMotifScenarioLimit = scenarioDetailPageSize;
    visibleScenarioMembershipLimit = 100;
    visibleMotifScenarioEvidenceLimits = {};
  }
  let pendingScenarioComparison: "motif" | null = null;
  $: if (!running && pendingScenarioComparison !== null) pendingScenarioComparison = null;
  $: selectedTemplate = templates[Number(selectedTemplateIndex)];
  $: selectedTemplateRoleCount = Object.keys(selectedTemplate?.roles ?? {}).length;
  $: selectedTemplateEdgeAttributeSummaries = selectedTemplate?.edges
    .filter((edge) => Boolean(edge.attributes))
    .map((edge) => `${edge.sourceRole} —${edge.edgeType}→ ${edge.targetRole}: ${formatAttributeConstraints(edge.attributes)}`) ?? [];
  $: selectedTemplateNodeAttributeSummaries = selectedTemplate
    ? Object.entries(selectedTemplate.roles)
        .filter(([, role]) => Boolean(role.attributes))
        .map(([role, roleConfig]) => `${role}: ${formatAttributeConstraints(roleConfig.attributes)}`)
    : [];
  $: selectedTemplateAttributeFilterCount = selectedTemplateEdgeAttributeSummaries.length + selectedTemplateNodeAttributeSummaries.length;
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
  $: visibleMotifScenarioSummaries = scenarioComparison?.scenarios.slice(0, visibleMotifScenarioLimit) ?? [];
  $: scenarioComparisonCautiousCount = scenarioComparison?.memberships.filter((entry) => entry.status === "brave-and-cautious").length ?? 0;
  $: scenarioComparisonBraveOnlyCount = scenarioComparison?.memberships.filter((entry) => entry.status === "brave-only").length ?? 0;
  $: motifScenarioInstanceItems = scenarioComparison ? buildMotifScenarioInstanceItems(scenarioComparison) : [];
  $: nearMatchCoverageItems = buildNearMatchCoverageItems(nearMatches, selectedTemplateRoleCount);
  $: selectedTemporalSemantics = selectedTemplate?.temporal?.semantics;
  $: selectedStrictTemporalOrder = selectedTemplate?.temporal?.semantics === "orderedByStart" &&
    selectedTemplate.temporal.strict === true;
  $: selectedIsTemporal = selectedTemporalSemantics !== undefined;
  $: selectedInducedEdgeTypes = selectedTemplate?.inducedEdgeTypes ?? [];
  $: resultNoun = selectedTemporalSemantics === "orderedByStart" ? "valid sequence" : "motif instance";
  $: runRunning = running && activeAnalysisKind === "typedMotif";
  $: countRunning = running && activeAnalysisKind === "motifCount";
  $: nearMatchRunning = running && activeAnalysisKind === "motifNearMatch";
  $: counterfactualRunning = running && activeAnalysisKind === "motifCounterfactual";
  $: noMatchFound = hasRun && matches.length === 0 && !error;
  $: anyResult = hasRun || matches.length > 0 || motifCountHasRun || nearMatchHasRun || counterfactualHasRun || scenarioComparison !== null;

  function motifScenarioMembershipKey(membership: ProvenanceMotifMembership): string {
    return JSON.stringify(Object.entries(membership.roleAssignments).sort(([left], [right]) => left.localeCompare(right)));
  }

  function scenarioMembershipPrefix(membership: ProvenanceMotifMembership): string {
    return `${motifScenarioMembershipKey(membership)}|scenario:`;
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
  $: motifScenarioDescriptionIds = [
    running ? "analysis-in-progress-status" : "",
    !selectedRequirementsAvailable ? "motif-analysis-readiness" : "",
    !scenarioComparisonAvailable ? "motif-scenario-readiness" : ""
  ].filter(Boolean).join(" ") || undefined;

  function formatAttributeConstraints(attributes?: Record<string, GraphJsonScalar>): string {
    if (!attributes) return "";
    return Object.entries(attributes).map(([alias, value]) => `${alias}=${JSON.stringify(value)}`).join(", ");
  }

  /** Exact counts arrive as decimal strings (they may exceed the safe integer range). */
  function formatCount(value: string): string {
    if (!/^\d+$/.test(value)) return value;
    try {
      return BigInt(value).toLocaleString("en-US");
    } catch {
      return value;
    }
  }

  function formatMs(value: number | undefined): string {
    return value === undefined ? "n/a" : `${formatNumber(value, 1)} ms`;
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

  function inspectScenarioMatch(scenarioId: string, match: TypedMotifMatch, membership: ProvenanceMotifMembership) {
    lastHighlightKind = "scenario";
    inspectedScenarioKey = scenarioMembershipPrefix(membership) + scenarioId;
    dispatch("inspectScenarioMatch", { scenarioId, match });
  }

  function count() {
    dispatch("count", {
      templateIndex: Number(selectedTemplateIndex),
      group: selectedGroup
    });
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
    lastHighlightKind = null;
    dispatch("clear");
  }

  function highlightMatch(match: TypedMotifMatch, index: number) {
    selectedMatchIndex = index;
    lastHighlightKind = "match";
    expandedResultEvidence = { kind: "match", index };
    dispatch("highlight", match);
  }

  function highlightNearMatch(nearMatch: TypedMotifNearMatch, index: number) {
    selectedNearMatchIndex = index;
    lastHighlightKind = "nearMatch";
    expandedResultEvidence = { kind: "nearMatch", index };
    if (index >= visibleNearMatchLimit) visibleNearMatchLimit = index + 1;
    dispatch("highlightNearMatch", nearMatch);
  }

  function highlightCounterfactual(proposal: TypedMotifCounterfactual, index: number) {
    selectedCounterfactualIndex = index;
    lastHighlightKind = "counterfactual";
    expandedResultEvidence = { kind: "counterfactual", index };
    dispatch("highlightCounterfactual", proposal);
  }

  function selectNearMatchBar(id: string) {
    const index = Number(id);
    const nearMatch = nearMatches[index];
    if (nearMatch) highlightNearMatch(nearMatch, index);
  }

  function resultEvidenceIsOpen(kind: "counterfactual" | "match" | "nearMatch", index: number): boolean {
    return expandedResultEvidence?.kind === kind && expandedResultEvidence.index === index;
  }

  function setResultEvidenceOpen(kind: "counterfactual" | "match" | "nearMatch", index: number, open: boolean) {
    if (open) expandedResultEvidence = { kind, index };
    else if (resultEvidenceIsOpen(kind, index)) expandedResultEvidence = null;
  }

  function forwardExport2D(event: CustomEvent<{ format: "svg" | "png" | "customize" }>) {
    dispatch("export2D", event.detail);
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

<div class="motif-tab">
  <div class="tab-intro motif-semantics">
    <p class="tab-question">
      {selectedHasInducedConditions
      ? `Required relationships and induced checks on ${selectedInducedEdgeTypes.length} ${selectedInducedEdgeTypes.length === 1 ? "edge type" : "edge types"} in the filtered graph.`
      : selectedHasAbsenceConditions
      ? "Required relationships and absences are evaluated in the filtered graph."
      : selectedTemporalSemantics === "coValid"
      ? "The instance's relationships must share an instant of validity."
      : selectedTemporalSemantics === "orderedByStart"
        ? `Compares validity start times in the declared edge order${selectedStrictTemporalOrder ? ", strictly" : ", allowing ties"}.`
        : "Where does the motif occur? Role assignments and motif relationships in the filtered graph."}
    </p>
    {#if selectedHasInducedConditions}
      <details class="induced-edge-types">
        <summary>Edge types checked · {selectedInducedEdgeTypes.length}</summary>
        <ProgressiveList items={selectedInducedEdgeTypes} label="edge types" let:item>
          <span class="induced-edge-type"><code>{item}</code></span>
        </ProgressiveList>
      </details>
    {/if}
  </div>

  <section class="tab-section" aria-labelledby="motif-configure-heading">
    <h4 id="motif-configure-heading" class="section-heading">Configure</h4>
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
      <small class="field-hint">Available motifs and groups depend on the configuration.</small>
    </div>

    {#if selectedTemplateAttributeFilterCount > 0}
      <details class="motif-constraints">
        <summary>Attribute filters of this motif · {selectedTemplateAttributeFilterCount}</summary>
        {#if selectedTemplateEdgeAttributeSummaries.length > 0}
          <span>Exact filters on mapped edge attributes · {selectedTemplateEdgeAttributeSummaries.length}:</span>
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
          <span>Exact filters on mapped node attributes · {selectedTemplateNodeAttributeSummaries.length}:</span>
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
      </details>
    {/if}

    {#if selectedHasAbsenceConditions}
      <p class="absence-note" role="note">This motif requires some relationships to be absent: data are assumed to be complete for those types.</p>
    {/if}

    {#if !selectedRequirementsAvailable}
      <div id="motif-analysis-readiness" class="readiness" role="status">
        <strong>Missing data prerequisites</strong>
        <span>{graphNodesCount} nodes · {graphEdgesCount} edges in the filtered graph</span>
        {#if selectedRequirementReasons.length > 0}
          <div class="readiness-reasons">
            <ProgressiveList items={selectedRequirementReasons} label="missing prerequisites" let:item>
              <div>{item}</div>
            </ProgressiveList>
          </div>
        {/if}
        {#if !requirementsAvailable || (selectedIsTemporal && !temporalRequirementsAvailable)}
          <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Open Data and configuration</button>
        {/if}
      </div>
    {/if}

    <div class="actions">
      <button type="button" class="run" on:click={run} aria-describedby={motifAnalysisActionDescriptionIds} disabled={running || !selectedTemplate || !selectedRequirementsAvailable}>
        {running && activeAnalysisKind === "typedMotif" ? "Search in progress…" : "Run motif"}
      </button>
      <button type="button" class="secondary" on:click={count} aria-describedby={motifAnalysisActionDescriptionIds} disabled={running || !selectedTemplate || !selectedRequirementsAvailable}>
        {running && activeAnalysisKind === "motifCount" ? "Counting in progress…" : "Count instances"}
      </button>
    </div>

    {#if countRunning || motifCountNotice || motifCountError || (motifCountHasRun && motifCount !== undefined)}
    <div class="count-result">
      {#if countRunning}
        <ResultStatus
          state="running"
          message="Counting instances…"
          progress={motifCountProgress && motifCountProgress.total > 0 ? motifCountProgress.completed / motifCountProgress.total : null}
          progressLabel={motifCountProgress ? `${motifCountProgress.completed}/${motifCountProgress.total} steps completed` : ""}
        >
          {#if motifCountProgress}
            {#if motifCountProgress.completed < motifCountProgress.total && running}
              <button
                type="button"
                on:click={() => dispatch("cancelCount")}
                aria-describedby={motifCountNotice.startsWith("Cancellation") ? "motif-count-cancel-status" : undefined}
                disabled={motifCountNotice.startsWith("Cancellation")}
                class="stop-count"
              >
                {motifCountNotice.startsWith("Cancellation") ? "Cancellation in progress…" : "Stop count"}
              </button>
            {/if}
          {/if}
        </ResultStatus>
      {/if}
      {#if motifCountNotice}
        <div id="motif-count-cancel-status" class="readiness" role="status">{motifCountNotice}</div>
      {/if}
      {#if motifCountError}
        <AnalysisErrorMessage message={motifCountError} />
      {:else if motifCountHasRun && motifCount !== undefined && !countRunning}
        <StatTiles
          ariaLabel="Exact count"
          items={[
            { label: "Exact count", value: formatCount(motifCount), hint: motifCount === "1" ? resultNoun : `${resultNoun}s`, emphasis: true },
            { label: "Time", value: formatMs(motifCountTimeMs) }
          ]}
        />
      {/if}
    </div>
    {/if}
  </section>

  <section class="tab-section" aria-labelledby="motif-result-heading">
    <div class="section-heading-row">
      <h4 id="motif-result-heading" class="section-heading">Result</h4>
      {#if anyResult}
        <button type="button" class="clear-results" aria-describedby={running ? "analysis-in-progress-status" : undefined} disabled={running} on:click={clearResults}>Clear results</button>
      {/if}
    </div>
    {#if runRunning}
      <ResultStatus state="running" message="Searching for motif instances…" />
    {:else if error}
      <AnalysisErrorMessage message={error} />
    {:else if !hasRun}
      <ResultStatus state="idle" message="Run the motif to list the role assignments that realize it." />
    {:else if matches.length === 0}
      <ResultStatus
        state="empty"
        message={selectedTemporalSemantics === "orderedByStart"
          ? "No sequence of observed relationships respects the required order of validity start times."
          : selectedTemporalSemantics === "coValid"
            ? "No assignment has all the required relationships at the same instant."
            : "No assignment realizes the motif with the required types and relationships."}
      >
        <small>Go further below to see the closest structure{counterfactualEnabled ? " or a hypothetical completion" : ""}.{#if timeMs !== undefined} Search time: {formatMs(timeMs)}.{/if}</small>
      </ResultStatus>
    {/if}

    {#if hasRun && !error && matches.length > 0}
      <StatTiles
        ariaLabel="Motif result summary"
        items={[
          { label: selectedTemporalSemantics === "orderedByStart" ? "Valid sequences" : "Instances", value: formatNumber(matches.length, 0), hint: matches.length === 1 ? resultNoun : `${resultNoun}s`, emphasis: true },
          { label: "Roles", value: formatNumber(selectedTemplateRoleCount, 0) },
          { label: "Time", value: formatMs(timeMs) }
        ]}
      />
      <div class="results-heading">
        <strong>Roles and relationships present</strong>
        <button type="button" class="csv-button" aria-label="Download all motif instances as CSV" title="Download all motif instances as CSV" on:click={exportResults}>CSV</button>
      </div>
      <ul class="results">
        {#each visibleMatches as match, index}
          <li class:selected={selectedMatchIndex === index}>
            <button type="button" class="match" aria-pressed={selectedMatchIndex === index} on:click={() => highlightMatch(match, index)}>
              <strong>{index + 1}. {match.label}</strong>
              {#if match.timeValue !== undefined}<span>Common instant of validity: {displayMappedGraphTime(match.timeValue)}</span>{/if}
              {#if match.maximumSpan}<span>Maximum span between the first and the last start: {match.maximumSpan.value} {match.maximumSpan.unit}</span>{/if}
              <span>{Object.keys(match.roles).length} roles · {match.supportingEdges.length} relationships · {match.nodeIds.length} nodes</span>
            </button>
            {#if selectedMatchIndex === index && highlightActive && lastHighlightKind === "match"}
              <div class="row-actions">
                <ResultActions resultName={`motif instance ${index + 1}`} disabled={running} on:export2D={forwardExport2D} />
              </div>
            {/if}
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
                    {#if item[1].requiredAttributes}<span>Required attributes for {item[0]}: {formatAttributeConstraints(item[1].requiredAttributes)}</span>{/if}
                  </ProgressiveList>
                  <ProgressiveList items={match.supportingEdges} resetKey={match} label="relationships" let:item>
                    <span>
                      {#if formatAttributeConstraints(item.attributes)}Required attributes: {formatAttributeConstraints(item.attributes)} · {/if}
                      {item.sourceRole} —{item.edgeType}→ {item.targetRole} · {item.edgeIds.length} edge records
                      {#if item.startTimeValue !== undefined} · start {displayMappedGraphTime(item.startTimeValue)}{/if}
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
                    <span>Relationship absent in the filtered graph: {item.sourceRole} —{item.edgeType}→ {item.targetRole}</span>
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
    {/if}
  </section>

  <section class="tab-section" aria-labelledby="motif-further-heading">
    <h4 id="motif-further-heading" class="section-heading">Go further</h4>

    {#if noMatchFound || nearMatchHasRun || nearMatchError || nearMatchRunning}
      <div class="further-card near-match-controls">
        <strong class="card-title">Why no match?</strong>
        {#if noMatchFound}
          <small>Finds the assignment that fills the most roles with the fewest violated constraints.</small>
          <button type="button" class="secondary" on:click={diagnose} aria-describedby={motifAnalysisActionDescriptionIds} disabled={running || !selectedRequirementsAvailable}>
            {running && activeAnalysisKind === "motifNearMatch" ? "Search in progress…" : selectedIsTemporal ? "Analyze the closest structure" : "Explain the missed match"}
          </button>
        {/if}

        {#if nearMatchRunning}
          <ResultStatus state="running" message="Searching for the closest structure…" />
        {:else if nearMatchError}
          <AnalysisErrorMessage message={nearMatchError} />
        {:else if nearMatchHasRun && nearMatches.length === 0}
          <ResultStatus state="empty" message="No partial assignment of the motif roles was found." />
        {:else if nearMatchHasRun && nearMatches.length > 0}
          <p class="card-summary" role="status">
            <strong>{nearMatches.length}</strong> {nearMatches.length === 1 ? "closest configuration" : "closest configurations"} {nearMatches[0].temporalEvidence ? "temporal" : "structural"}
            {#if nearMatchTimeMs !== undefined}<span> · {formatNumber(nearMatchTimeMs, 1)} ms</span>{/if}
          </p>
          <BarList
            items={nearMatchCoverageItems}
            ariaLabel="Roles assigned by each closest configuration"
            labelHeader="Configuration"
            valueHeader="Roles assigned"
            max={selectedTemplateRoleCount || null}
            selectable
            selectedId={selectedNearMatchIndex === null ? "" : String(selectedNearMatchIndex)}
            limit={10}
            on:select={(event) => selectNearMatchBar(event.detail.id)}
          />
          <div class="results-heading">
            <strong>{nearMatches[0].temporalEvidence ? "Closest temporal matches" : "Closest structural matches"}</strong>
            <button type="button" class="csv-button" aria-label="Download the closest configurations as CSV" title="Download the closest configurations as CSV" on:click={exportNearMatches}>CSV</button>
          </div>
          <ul class="results near-matches">
            {#each visibleNearMatches as nearMatch, index}
              <li class="near-match" class:selected={selectedNearMatchIndex === index}>
                <button type="button" class="match" aria-pressed={selectedNearMatchIndex === index} on:click={() => highlightNearMatch(nearMatch, index)}>
                  <strong>{index + 1}. {nearMatch.label}</strong>
                  <span>Assigned roles: {Object.keys(nearMatch.roles).length}/{selectedTemplateRoleCount} · missing relationships: {nearMatch.missingPatterns.length} · violated absences: {nearMatch.violatedAbsencePatterns.length}</span>
                </button>
                {#if selectedNearMatchIndex === index && highlightActive && lastHighlightKind === "nearMatch"}
                  <div class="row-actions">
                    <ResultActions resultName={`closest configuration ${index + 1}`} disabled={running} on:export2D={forwardExport2D} />
                  </div>
                {/if}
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
                        {#if item[1].requiredAttributes}<span>Required attributes for {item[0]}: {formatAttributeConstraints(item[1].requiredAttributes)}</span>{/if}
                      </ProgressiveList>
                      <ProgressiveList items={nearMatch.missingRoles} resetKey={nearMatch} label="roles without a candidate" let:item>
                        <span>No candidate for the role in the filtered graph: {item}</span>
                        {#if selectedTemplate?.roles[item]?.attributes}
                          <span>Required filters for {item}: {formatAttributeConstraints(selectedTemplate.roles[item].attributes)}</span>
                        {/if}
                      </ProgressiveList>
                      <ProgressiveList items={nearMatch.missingPatterns} resetKey={nearMatch} label="missing relationships" let:item>
                        {#if formatAttributeConstraints(item.attributes)}<span>Required filters: {formatAttributeConstraints(item.attributes)}</span>{/if}
                        <span>Relationship not found in the filtered graph: {item.sourceRole} —{item.edgeType}→ {item.targetRole}</span>
                      </ProgressiveList>
                      <ProgressiveList items={nearMatch.unresolvedPatterns} resetKey={nearMatch} label="unevaluable relationships" let:item>
                        {#if formatAttributeConstraints(item.attributes)}<span>Required filters: {formatAttributeConstraints(item.attributes)}</span>{/if}
                        <span>Relationship cannot be evaluated because a role is missing: {item.sourceRole} —{item.edgeType}→ {item.targetRole}</span>
                      </ProgressiveList>
                      <ProgressiveList items={nearMatch.violatedAbsencePatterns} resetKey={nearMatch} label="violated absences" let:item>
                        <span>
                          Relationship present but declared absent: {item.sourceRole} —{item.edgeType}→ {item.targetRole} · {item.edgeIds.length} edge records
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
                        <span>Absence cannot be evaluated because a role is missing: {item.sourceRole} —{item.edgeType}→ {item.targetRole}</span>
                      </ProgressiveList>
                      <ProgressiveList items={nearMatch.supportingEdges} resetKey={nearMatch} label="present relationships" let:item>
                        {#if item.edgeIds.length > 0}
                        <span>
                          {#if formatAttributeConstraints(item.attributes)}Required attributes: {formatAttributeConstraints(item.attributes)} · {/if}
                          Relationship present: {item.sourceRole} —{item.edgeType}→ {item.targetRole} · {item.edgeIds.length} edge records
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
                          <span>Chosen instant that makes several relationships active simultaneously: {displayMappedGraphTime(nearMatch.temporalEvidence.timeValue)}</span>
                        {/if}
                        <ProgressiveList items={nearMatch.temporalEvidence.unavailablePatterns} resetKey={nearMatch} label="unavailable intervals" let:item>
                          <span>Temporal interval missing or invalid: {item.sourceRole} —{item.edgeType}→ {item.targetRole}</span>
                        </ProgressiveList>
                        <ProgressiveList items={nearMatch.temporalEvidence.inactivePatterns} resetKey={nearMatch} label="inactive relationships" let:item>
                          <span>No record active at the chosen instant: {item.sourceRole} —{item.edgeType}→ {item.targetRole}</span>
                        </ProgressiveList>
                        <ProgressiveList items={nearMatch.temporalEvidence.orderViolations} resetKey={nearMatch} label="temporal inversions" let:item>
                          <span>Order reversed between relationships {item.firstIndex} and {item.secondIndex}</span>
                        </ProgressiveList>
                        <ProgressiveList items={nearMatch.temporalEvidence.supportingEdges} resetKey={nearMatch} label="temporal relationships" let:item>
                          {#if item.edgeIds.length > 0}
                          <span>
                            Temporal support {item.sourceRole} —{item.edgeType}→ {item.targetRole} · {item.edgeIds.length} edge records
                            {#if item.startTimeValue !== undefined} · start {displayMappedGraphTime(item.startTimeValue)}{/if}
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
            label="diagnoses"
            showMore={() => visibleNearMatchLimit += 100}
          />
        {/if}
      </div>
    {/if}

    {#if (noMatchFound && counterfactualEnabled) || counterfactualHasRun || counterfactualError || counterfactualRunning}
      <div class="further-card counterfactual-controls">
        <strong class="card-title">What would complete it?</strong>
        {#if noMatchFound && counterfactualEnabled}
          <small>Uses only the {counterfactualCandidateCount} candidate edges configured with a positive cost{selectedIsTemporal ? "; each must declare a validity interval" : ""}.</small>
          <button type="button" class="secondary" on:click={proposeCounterfactual} aria-describedby={motifAnalysisActionDescriptionIds} disabled={running || !selectedRequirementsAvailable}>
            {running && activeAnalysisKind === "motifCounterfactual" ? "Search in progress…" : "Find minimum hypothetical additions"}
          </button>
        {/if}

        {#if counterfactualRunning}
          <ResultStatus state="running" message="Searching for the minimum hypothetical additions…" />
        {:else if counterfactualError}
          <AnalysisErrorMessage message={counterfactualError} />
        {:else if counterfactualHasRun && counterfactuals.length === 0}
          <ResultStatus state="empty" message="No combination of the configured candidates completes the motif.">
            {#if counterfactualExcludedCandidateCount > 0}<small>{counterfactualExcludedCandidateCount} candidates are outside the filtered graph or the selected group.</small>{/if}
            {#if counterfactualTimeMs !== undefined}<small>Search time: {formatMs(counterfactualTimeMs)}.</small>{/if}
            <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Review candidates and motif constraints</button>
          </ResultStatus>
        {:else if counterfactualHasRun && counterfactuals.length > 0}
          <StatTiles
            ariaLabel="Hypothetical completion summary"
            items={[
              { label: "Minimum cost", value: String(counterfactuals[0].totalCost), emphasis: true },
              { label: "Optimal proposals", value: formatNumber(counterfactuals.length, 0) },
              ...(counterfactualExcludedCandidateCount > 0
                ? [{ label: "Excluded candidates", value: formatNumber(counterfactualExcludedCandidateCount, 0), hint: "outside the filtered graph or group" }]
                : []),
              { label: "Time", value: formatMs(counterfactualTimeMs) }
            ]}
          />
          <div class="results-heading">
            <strong>Hypothetical proposals · total cost {counterfactuals[0].totalCost}</strong>
            <button type="button" class="csv-button" aria-label="Download the hypothetical proposals as CSV" title="Download the hypothetical proposals as CSV" on:click={exportCounterfactuals}>CSV</button>
          </div>
          <ul class="results">
            {#each visibleCounterfactuals as proposal, index}
              <li class:selected={selectedCounterfactualIndex === index}>
                <button type="button" class="match" aria-pressed={selectedCounterfactualIndex === index} on:click={() => highlightCounterfactual(proposal, index)}>
                  <strong>{index + 1}. {proposal.label} · cost {proposal.totalCost}</strong>
                  <span>{Object.keys(proposal.match.roles).length} roles · {proposal.addedEdges.length} hypothetical edges · {proposal.match.supportingEdges.length} observed relationships</span>
                </button>
                {#if selectedCounterfactualIndex === index && highlightActive && lastHighlightKind === "counterfactual"}
                  <div class="row-actions">
                    <ResultActions resultName={`hypothetical proposal ${index + 1}`} disabled={running} on:export2D={forwardExport2D} />
                  </div>
                {/if}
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
                        {#if item[1].requiredAttributes}<span>Required attributes for {item[0]}: {formatAttributeConstraints(item[1].requiredAttributes)}</span>{/if}
                      </ProgressiveList>
                      <ProgressiveList items={proposal.addedEdges} resetKey={proposal} label="hypothetical edges" let:item>
                        <span>
                          {#if formatAttributeConstraints(item.attributes)}Hypothesized attributes: {formatAttributeConstraints(item.attributes)} · {/if}
                          Hypothetical addition {item.id}: {item.sourceNodeId} —{item.edgeType}→ {item.targetNodeId} · cost {item.cost} · {item.patternIndexes.length} motif relationships
                          {#if item.validity} · validity {displayMappedGraphTime(item.validity.from)}–{displayMappedGraphTime(item.validity.to)}{/if}
                        </span>
                        <details class="edge-record-evidence">
                          <summary>Associated motif relationships · {item.patternIndexes.length}</summary>
                          <ProgressiveList items={item.patternIndexes} resetKey={item} label="motif relationships" let:item={patternIndex}>
                            <span>Relationship {patternIndex + 1}</span>
                          </ProgressiveList>
                        </details>
                      </ProgressiveList>
                      <ProgressiveList items={proposal.match.supportingEdges} resetKey={proposal} label="observed relationships" let:item>
                        {#if item.edgeIds.length > 0}
                        <span>
                          {#if formatAttributeConstraints(item.attributes)}Required attributes: {formatAttributeConstraints(item.attributes)} · {/if}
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
                        <span>Relationship absent in the filtered graph: {item.sourceRole} —{item.edgeType}→ {item.targetRole}</span>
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
        {/if}
      </div>
    {/if}

    {#if noMatchFound && !counterfactualEnabled}
      <CounterfactualConfigHint
        description="You can search for a hypothetical completion by adding candidate edges and their costs to the graph configuration."
        actionLabel="Configure candidates"
        on:openData={() => dispatch("openData")}
      />
    {/if}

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
            <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Open Data and configuration</button>
          {/if}
        {:else}
          <small class="field-note scenario-readiness-note">Define at least one scenario to compare instances.</small>
          <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Configure scenarios</button>
        {/if}

        {#if scenarioComparisonProgress}
          <ResultStatus state="running" message={scenarioComparisonProgress} />
        {/if}
        {#if scenarioComparisonError}
          <AnalysisErrorMessage message={scenarioComparisonError} />
        {:else if scenarioComparison}
          <div class="scenario-comparison-result" role="status" aria-label="Comparison of motif presence across scenarios">
            <StatTiles
              ariaLabel="Scenario comparison summary"
              items={[
                { label: "Role assignments", value: formatNumber(scenarioComparison.memberships.length, 0), hint: "in at least one scenario" },
                { label: "In all scenarios", value: formatNumber(scenarioComparisonCautiousCount, 0), emphasis: true },
                { label: "In some scenarios", value: formatNumber(scenarioComparisonBraveOnlyCount, 0) },
                { label: "Time", value: formatMs(scenarioComparisonTimeMs) }
              ]}
            />
            <BarList
              items={motifScenarioInstanceItems}
              ariaLabel="Role assignments realizing the motif in each scenario"
              labelHeader="Scenario"
              valueHeader="Role assignments"
              limit={10}
            />
            <details class="scenario-figures">
              <summary>Figures per scenario · {scenarioComparison.scenarios.length}</summary>
              <div class="scenario-figure-list">
                {#each visibleMotifScenarioSummaries as scenario (scenario.scenarioId)}
                  <span>{scenario.scenarioLabel}: {scenario.distinctRoleAssignments} {scenario.distinctRoleAssignments === 1 ? "assignment" : "assignments"} · {scenario.nodesCount} nodes · {scenario.linksCount} {scenario.linksCount === 1 ? "edge" : "edges"} · {formatNumber(scenario.timeMs, 1)} ms</span>
                {/each}
              </div>
              <ResultListPager
                total={scenarioComparison.scenarios.length}
                visible={visibleMotifScenarioSummaries.length}
                pageSize={scenarioDetailPageSize}
                label="motif scenarios"
                showMore={() => visibleMotifScenarioLimit += scenarioDetailPageSize}
              />
            </details>
            <details class="scenario-figures">
              <summary>Comparison scope</summary>
              <div class="scenario-figure-list">
                <span>Group: {scenarioComparison.queryScope.selectedGroup || "all nodes"} · direction: {scenarioComparison.queryScope.graphDirection}</span>
                <span>Time window: {scenarioComparison.queryScope.timelineWindow || "inactive"} · minimum confidence: {scenarioComparison.queryScope.minimumEdgeConfidence ?? "not applied"}</span>
                <GraphFilterSummary
                  types={scenarioComparison.queryScope.viewFilters.types}
                  groups={scenarioComparison.queryScope.viewFilters.groups}
                  degreeFilters={scenarioComparison.queryScope.viewFilters.degreeFilters}
                />
              </div>
            </details>
            {#if scenarioComparison.memberships.length === 0}
              <div class="results-heading">
                <strong>Presence by role assignment</strong>
                <button type="button" class="csv-button" aria-label="Download the scenario comparison of the motif as CSV" title="Download the scenario comparison of the motif as CSV" on:click={exportScenarioComparison}>CSV</button>
              </div>
            {/if}
            {#if scenarioComparison.memberships.length > 0}
              <div class="results-heading">
                <strong>Presence by role assignment</strong>
                <button type="button" class="csv-button" aria-label="Download the scenario comparison of the motif as CSV" title="Download the scenario comparison of the motif as CSV" on:click={exportScenarioComparison}>CSV</button>
              </div>
              <ul class="results">
                {#each scenarioComparison.memberships.slice(0, visibleScenarioMembershipLimit) as membership, index}
                  {@const visibleEvidence = visibleMotifScenarioEvidence(membership)}
                  <li class="scenario-membership">
                    <strong>{index + 1}. {membership.status === "brave-and-cautious" ? "Present in all scenarios" : "Present in some scenarios"}</strong>
                    <div class="presence">
                      <span class="presence-meter" aria-hidden="true"><span style={`width: ${scenarioPresenceShare(membership.scenariosPresent, membership.totalScenarios) * 100}%`}></span></span>
                      <span>Present in {membership.scenariosPresent}/{membership.totalScenarios} scenarios</span>
                    </div>
                    <details class="role-assignment-details">
                      <summary>Role assignment · {scenarioComparison.roleNames.length}</summary>
                      <div class="role-assignment-list">
                        <ProgressiveList items={scenarioComparison.roleNames} resetKey={membership} label="assigned roles" let:item={role}>
                          <span><strong>{role}</strong>: {membership.roleAssignments[role] ?? "unassigned"}</span>
                        </ProgressiveList>
                      </div>
                    </details>
                    <div class="world-witnesses">
                      {#each visibleEvidence as evidence (evidence.scenarioId)}
                        <button type="button" aria-describedby={running ? "analysis-in-progress-status" : undefined} disabled={running} on:click={() => inspectScenarioMatch(evidence.scenarioId, evidence.match, membership)}>
                          Show an instance in {evidence.scenarioLabel}
                        </button>
                      {/each}
                    </div>
                    {#if highlightActive && lastHighlightKind === "scenario" && inspectedScenarioKey.startsWith(scenarioMembershipPrefix(membership))}
                      <ResultActions resultName="the instance shown in the scenario" disabled={running} on:export2D={forwardExport2D} />
                    {/if}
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
                label="role assignments"
                showMore={() => visibleScenarioMembershipLimit += 100}
              />
            {:else}
              <p>No role assignment realizes the motif in any of the declared scenarios.</p>
              <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Review motif and scenarios in Data</button>
            {/if}
          </div>
        {/if}
      </div>
    </details>
  </section>

  <MethodDetails>
    <p>
      <strong>How to read.</strong> Each instance assigns distinct nodes to the roles and shows at least one edge record for every required relationship.
      For co-validity it also shows the common instant; for temporal order it shows the record and validity start used at each step.
      Types and intervals follow the mapping and the motif schema: the check proves structural compatibility, not causality or historical truth.
      Diagnoses and hypothetical additions never modify the graph, and costs only order the alternatives: they are not probabilities.
    </p>
    <p>
      <strong>Listing and counting.</strong>
      {selectedTemporalSemantics === "orderedByStart"
        ? "All valid sequences are listed; parallel edges can produce several sequences for the same role assignment."
        : "All role assignments compatible with the configured motif are listed."}
      Counting returns the exact total without listing instances; on dense graphs it may take longer, and an interrupted count shows no partial total.
      {#if motifCountMaxDurationMs !== undefined}Overall counting budget: {motifCountMaxDurationMs.toLocaleString("en-US")} ms.{/if}
    </p>
    {#if selectedHasAbsenceConditions}
      <p>
        <strong>Absent relationships.</strong> A relationship configured as absent must not appear in the filtered graph, which is defined by the current filters; absent relationships require complete data for the types indicated.
        If the dataset is incomplete for a type, the observed absence does not prove that the relationship is missing in the real case. The graph focus does not restrict the analysis.
        {#if selectedHasInducedConditions}For induced types, all pairs of roles are checked in the direction of the graph, including a role's relationships with itself. Types not listed are ignored, except for positive edges explicitly required.{/if}
      </p>
    {/if}
    <p>
      <strong>Closest structure.</strong> First the number of assigned roles is maximized; then the missing required relationships and the present edges that violate an absence constraint are minimized.
      {#if selectedIsTemporal}
        {#if selectedTemporalSemantics === "coValid"}
          With structural ties, it chooses the instant that makes more required relationships temporally active, chosen among the endpoints of the mapped intervals; it distinguishes relationships without valid intervals from those inactive at the chosen instant.
        {:else}
          With structural ties, it chooses the records with fewer inversions between consecutive start times; it distinguishes relationships without valid intervals.
        {/if}
      {/if}
      The best score is proven; the list may not include all tied configurations. It is a structural explanation: it does not propose edges and does not attribute causal meaning.
    </p>
    <p>
      <strong>Hypothetical additions.</strong> Only candidate edges configured with a positive cost are evaluated{selectedIsTemporal ? ", each with a validity interval" : ""}.
      Hypothetical edges do not enter the graph view: the highlight shows only the observed support. Optimality depends on the candidate edges, the costs, the motif, and the current filtered graph.
    </p>
    <p>
      <strong>Scenario comparison.</strong> An instance's identity is the ordered assignment of all roles, including context roles, to node source IDs.
      Presence follows the role assignment; supporting edges may vary across scenarios, so the comparison does not claim that the same edge or instant persists.
      “Present in some scenarios” means at least one; “present in all scenarios” requires every listed scenario.
      {#if selectedHasAbsenceConditions}Absence and induced constraints are re-evaluated separately on each scenario's filtered graph.{/if}
      The comparison appears only when every scenario finishes. It assumes the list of scenarios is exhaustive and assigns no probabilities to them; each scenario keeps the current group, filters, confidence threshold, and time window.
    </p>
    <p>Graph examined: {graphNodesCount} nodes · {graphEdgesCount} edges in the filtered graph.</p>
    <slot name="diagnostics" />
  </MethodDetails>
</div>

<style>
  .motif-tab {
    display: grid;
    gap: var(--kq-space-3);
    min-width: 0;
  }

  .tab-intro {
    display: grid;
    gap: var(--kq-space-1);
  }

  .tab-question {
    margin: 0;
    color: var(--kq-ink-muted);
  }

  .induced-edge-types {
    color: var(--kq-ink-muted);
  }

  .induced-edge-types summary,
  .motif-constraints summary,
  .scenario-figures summary {
    width: fit-content;
    cursor: pointer;
    font-size: var(--kq-text-sm);
    font-weight: 600;
  }

  .induced-edge-type {
    display: block;
    margin-top: var(--kq-space-1);
  }

  .tab-section {
    display: grid;
    gap: var(--kq-space-2);
    min-width: 0;
  }

  .section-heading {
    margin: 0;
    color: var(--kq-ink-subtle);
    font: 700 var(--kq-text-xs)/1.3 var(--kq-font);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .section-heading-row,
  .results-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--kq-space-2);
  }

  .controls {
    display: grid;
    gap: var(--kq-space-2);
  }

  label {
    display: grid;
    grid-template-columns: 90px 1fr;
    align-items: center;
    gap: var(--kq-space-2);
  }

  .field-hint,
  small {
    color: var(--kq-ink-muted);
  }

  .field-hint {
    font-size: var(--kq-text-xs);
  }

  .motif-constraints {
    display: grid;
    gap: var(--kq-space-1);
    color: var(--kq-ink-muted);
  }

  .configured-constraint-list {
    display: grid;
    gap: var(--kq-space-1);
    font-size: var(--kq-text-sm);
  }

  .absence-note {
    margin: 0;
    padding: 6px var(--kq-space-2);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-status-warning-bg);
    color: var(--kq-status-warning);
    font-size: var(--kq-text-sm);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--kq-space-2);
  }

  button {
    font: inherit;
  }

  .run {
    min-height: 36px;
    padding: 7px 12px;
    border: 1px solid var(--kq-accent);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-accent);
    color: var(--kq-accent-ink);
    font-weight: 650;
    cursor: pointer;
  }

  .run:hover:not(:disabled) {
    border-color: var(--kq-accent-hover);
    background: var(--kq-accent-hover);
  }

  .secondary,
  .scenario-run {
    min-height: 36px;
    padding: 7px 12px;
    border: 1px solid var(--kq-border-strong);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: var(--kq-accent-hover);
    font-weight: 600;
    cursor: pointer;
  }

  .secondary:hover:not(:disabled),
  .scenario-run:hover:not(:disabled) {
    border-color: var(--kq-accent);
    background: var(--kq-accent-soft);
  }

  .scenario-run.running:disabled {
    background: var(--kq-accent-soft);
    color: var(--kq-accent-hover);
    opacity: 1;
  }

  .further-card .secondary,
  .scenario-run {
    justify-self: start;
  }

  .csv-button,
  .clear-results,
  .readiness-action,
  .stop-count {
    min-height: 28px;
    padding: 4px 10px;
    border: 1px solid var(--kq-border-strong);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: var(--kq-ink);
    font-weight: 600;
    cursor: pointer;
  }

  .readiness-action {
    justify-self: start;
  }

  .csv-button:hover:not(:disabled),
  .clear-results:hover:not(:disabled),
  .readiness-action:hover:not(:disabled) {
    background: var(--kq-surface-sunken);
  }

  .csv-button:focus-visible,
  .clear-results:focus-visible,
  .readiness-action:focus-visible,
  .stop-count:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: 2px;
  }

  button:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  .readiness {
    display: grid;
    gap: 3px;
    padding: var(--kq-space-2);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface-sunken);
    color: var(--kq-ink-muted);
  }

  #motif-analysis-readiness {
    background: var(--kq-status-warning-bg);
    color: var(--kq-status-warning);
  }

  .readiness span {
    color: var(--kq-ink-muted);
  }

  .readiness-reasons {
    display: grid;
    gap: 3px;
    max-height: 140px;
    overflow: auto;
    overflow-wrap: anywhere;
  }

  .count-result {
    display: grid;
    gap: var(--kq-space-2);
  }

  .further-card {
    display: grid;
    gap: var(--kq-space-2);
    padding: var(--kq-space-2) var(--kq-space-3);
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-md);
    background: var(--kq-surface-sunken);
  }

  .card-title {
    color: var(--kq-ink);
    font-size: var(--kq-text-md);
  }

  .card-summary {
    margin: 0;
  }

  .scenario-comparison-options {
    display: grid;
    gap: var(--kq-space-2);
    padding: var(--kq-space-2) var(--kq-space-3);
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-md);
    background: var(--kq-surface-sunken);
  }

  .scenario-comparison-options > summary {
    display: flex;
    min-height: 28px;
    align-items: center;
    justify-content: space-between;
    gap: var(--kq-space-2);
    color: var(--kq-ink);
    cursor: pointer;
    font-size: var(--kq-text-md);
    font-weight: 700;
    list-style-position: inside;
  }

  .scenario-comparison-options > summary:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: 2px;
    border-radius: 4px;
  }

  .scenario-comparison-status {
    color: var(--kq-ink-subtle);
    font-size: var(--kq-text-xs);
    font-weight: 550;
  }

  .scenario-comparison-body,
  .scenario-comparison-result {
    display: grid;
    gap: var(--kq-space-2);
    min-width: 0;
  }

  .scenario-readiness-note {
    display: block;
    margin: 0;
    padding: 6px var(--kq-space-2);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-status-warning-bg);
    color: var(--kq-status-warning);
  }

  .scenario-figures {
    color: var(--kq-ink-muted);
  }

  .scenario-figure-list {
    display: grid;
    gap: 3px;
    margin-top: var(--kq-space-1);
    font-size: var(--kq-text-sm);
    overflow-wrap: anywhere;
  }

  .results {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .results > li {
    overflow: hidden;
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
  }

  .results > li.selected {
    border-color: var(--kq-selected-border);
  }

  .match {
    display: grid;
    gap: 3px;
    width: 100%;
    padding: var(--kq-space-2);
    border: 0;
    border-radius: 5px;
    background: var(--kq-surface);
    color: inherit;
    text-align: left;
    cursor: pointer;
    overflow-wrap: anywhere;
  }

  .match:hover {
    background: var(--kq-surface-sunken);
  }

  .match:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: -2px;
  }

  .match[aria-pressed="true"] {
    background: var(--kq-selected-bg);
    outline: 2px solid var(--kq-selected-border);
    outline-offset: -2px;
  }

  .row-actions {
    padding: 6px var(--kq-space-2) 0;
  }

  .scenario-membership {
    display: grid;
    gap: var(--kq-space-1);
    padding: var(--kq-space-2);
    overflow-wrap: anywhere;
  }

  .presence {
    display: flex;
    align-items: center;
    gap: var(--kq-space-2);
    color: var(--kq-ink-muted);
  }

  .presence-meter {
    flex: 0 0 72px;
    height: 6px;
    overflow: hidden;
    border-radius: 3px;
    background: var(--kq-chart-track);
  }

  .presence-meter > span {
    display: block;
    height: 100%;
    background: var(--kq-chart-bar);
  }

  .world-witnesses {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }

  .world-witnesses button {
    padding: 4px 6px;
    border: 1px solid var(--kq-border-strong);
    border-radius: 4px;
    background: var(--kq-surface);
    color: var(--kq-accent);
    cursor: pointer;
  }

  .role-assignment-details {
    min-width: 0;
    font-size: var(--kq-text-sm);
  }

  .role-assignment-details > summary {
    width: fit-content;
    cursor: pointer;
    font-weight: 600;
  }

  .role-assignment-list {
    display: grid;
    gap: 3px;
    max-height: 140px;
    overflow: auto;
    padding: 5px 0;
    overflow-wrap: anywhere;
  }

  .result-evidence {
    margin: 0 var(--kq-space-2) 7px;
    color: var(--kq-ink-muted);
    font-size: var(--kq-text-sm);
  }

  .result-evidence summary {
    width: fit-content;
    padding-top: var(--kq-space-1);
    cursor: pointer;
    font-weight: 600;
  }

  .result-evidence summary:focus-visible,
  .edge-record-evidence summary:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: 2px;
  }

  .edge-record-evidence {
    margin: 3px 0 2px 12px;
    color: var(--kq-ink-muted);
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
    gap: var(--kq-space-1);
    margin-top: 7px;
    padding: var(--kq-space-2);
    border-radius: 5px;
    background: var(--kq-surface-sunken);
    overflow-wrap: anywhere;
  }
</style>
