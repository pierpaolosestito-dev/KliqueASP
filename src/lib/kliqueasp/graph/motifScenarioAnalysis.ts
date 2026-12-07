import { serializeCsv } from "../csvExport.ts";
import type { TypedMotifMatch } from "./motifTask.ts";
import type { GraphViewFilterSnapshot } from "./graphViewFilters.ts";

export const FINITE_MOTIF_WORLD_ASSUMPTION = "finite-exhaustive-worlds" as const;

export interface ProvenanceMotifScenarioInput {
  scenarioId: string;
  scenarioLabel: string;
  nodesCount: number;
  linksCount: number;
  timeMs: number;
  enumerationComplete: boolean;
  matches: readonly TypedMotifMatch[];
}

export interface ProvenanceMotifScenarioSummary {
  scenarioId: string;
  scenarioLabel: string;
  nodesCount: number;
  linksCount: number;
  timeMs: number;
  distinctRoleAssignments: number;
  enumerationComplete: true;
}

export interface ProvenanceMotifMembership {
  roleAssignments: Record<string, string>;
  scenarioIds: string[];
  scenariosPresent: number;
  totalScenarios: number;
  status: "brave-and-cautious" | "brave-only";
  evidenceByScenario: Array<{
    scenarioId: string;
    scenarioLabel: string;
    match: TypedMotifMatch;
  }>;
}

export interface ProvenanceMotifQueryScope {
  selectedGroup: string;
  graphDirection: "directed" | "undirected";
  timelineWindow: string;
  minimumEdgeConfidence: number | null;
  viewFilters: GraphViewFilterSnapshot;
}

export interface ProvenanceMotifScenarioComparison {
  templateId: string;
  templateLabel: string;
  roleNames: string[];
  queryScope: ProvenanceMotifQueryScope;
  worldAssumption: typeof FINITE_MOTIF_WORLD_ASSUMPTION;
  scenarios: ProvenanceMotifScenarioSummary[];
  memberships: ProvenanceMotifMembership[];
}

function requireName(value: unknown, path: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`${path} must be a non-empty string`);
  }
  return value.trim();
}

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function compareAssignments(left: Record<string, string>, right: Record<string, string>, roleNames: string[]): number {
  for (const roleName of roleNames) {
    const difference = compareText(left[roleName], right[roleName]);
    if (difference !== 0) return difference;
  }
  return 0;
}

/**
 * Compares complete motif enumerations over an explicitly exhaustive finite
 * list of projections. Instance identity is the ordered assignment of source
 * node IDs to template roles; edge witnesses and valid times are evidence for
 * an instance, not part of its cross-world identity.
 */
export function summarizeProvenanceScenarioMotifs(
  templateId: string,
  templateLabel: string,
  roleNamesInput: readonly string[],
  scenarioInputs: readonly ProvenanceMotifScenarioInput[],
  queryScopeInput: ProvenanceMotifQueryScope
): ProvenanceMotifScenarioComparison {
  const normalizedTemplateId = requireName(templateId, "templateId");
  const normalizedTemplateLabel = requireName(templateLabel, "templateLabel");
  if (!Array.isArray(roleNamesInput) || roleNamesInput.length < 2) {
    throw new TypeError("The template must declare at least two roles to compare instances.");
  }
  const roleNames = roleNamesInput.map((role, index) => requireName(role, `roleNames[${index}]`));
  if (new Set(roleNames).size !== roleNames.length) {
    throw new TypeError("Template roles must be unique.");
  }
  if (!Array.isArray(scenarioInputs) || scenarioInputs.length === 0) {
    throw new RangeError("At least one complete scenario is required to compare motifs.");
  }
  if (!queryScopeInput || typeof queryScopeInput !== "object" || Array.isArray(queryScopeInput)) {
    throw new TypeError("The comparison must preserve the query's filter and projection context.");
  }
  if (typeof queryScopeInput.selectedGroup !== "string") {
    throw new TypeError("selectedGroup must be a string.");
  }
  const selectedGroup = queryScopeInput.selectedGroup;
  const graphDirection = queryScopeInput.graphDirection;
  if (graphDirection !== "directed" && graphDirection !== "undirected") {
    throw new TypeError("graphDirection must be directed or undirected.");
  }
  if (typeof queryScopeInput.timelineWindow !== "string") {
    throw new TypeError("timelineWindow must be a string.");
  }
  const timelineWindow = queryScopeInput.timelineWindow;
  const minimumEdgeConfidence = queryScopeInput.minimumEdgeConfidence;
  if (minimumEdgeConfidence !== null && (!Number.isFinite(minimumEdgeConfidence) || minimumEdgeConfidence < 0)) {
    throw new RangeError("minimumEdgeConfidence must be null or a finite non-negative number.");
  }
  const viewFilters = queryScopeInput.viewFilters;
  const degreeFilters = viewFilters?.degreeFilters ?? {};
  if (!viewFilters || typeof viewFilters !== "object" || Array.isArray(viewFilters) ||
    !Array.isArray(viewFilters.types) || !Array.isArray(viewFilters.groups) ||
    [...viewFilters.types, ...viewFilters.groups].some((value) => typeof value !== "string") ||
    !degreeFilters || typeof degreeFilters !== "object" || Array.isArray(degreeFilters) ||
    Object.entries(degreeFilters).some(([key, value]) =>
      !["excludeIsolated", "excludeWithoutIncoming", "excludeWithoutOutgoing"].includes(key) ||
      typeof value !== "boolean"
    )) {
    throw new TypeError("viewFilters must contain lists of types and groups.");
  }
  const queryScope: ProvenanceMotifQueryScope = {
    selectedGroup,
    graphDirection,
    timelineWindow,
    minimumEdgeConfidence,
    viewFilters: {
      types: [...new Set(viewFilters.types)].sort(compareText),
      groups: [...new Set(viewFilters.groups)].sort(compareText),
      degreeFilters: {
        excludeIsolated: degreeFilters.excludeIsolated === true,
        excludeWithoutIncoming: degreeFilters.excludeWithoutIncoming === true,
        excludeWithoutOutgoing: degreeFilters.excludeWithoutOutgoing === true
      }
    }
  };

  const seenScenarioIds = new Set<string>();
  const occurrenceByAssignment = new Map<string, {
    roleAssignments: Record<string, string>;
    scenarioIds: string[];
    evidenceByScenario: ProvenanceMotifMembership["evidenceByScenario"];
  }>();
  const scenarios: ProvenanceMotifScenarioSummary[] = [];

  for (const [scenarioIndex, scenario] of scenarioInputs.entries()) {
    if (!scenario || typeof scenario !== "object") {
      throw new TypeError(`Scenario ${scenarioIndex + 1} is not valid.`);
    }
    const scenarioId = requireName(scenario.scenarioId, `scenarios[${scenarioIndex}].scenarioId`);
    const scenarioLabel = requireName(scenario.scenarioLabel, `scenarios[${scenarioIndex}].scenarioLabel`);
    if (seenScenarioIds.has(scenarioId)) throw new RangeError(`Duplicate scenario ID: ${scenarioId}`);
    seenScenarioIds.add(scenarioId);
    if (![scenario.nodesCount, scenario.linksCount].every((count) => Number.isSafeInteger(count) && count >= 0)) {
      throw new RangeError(`The node and edge counts of scenario '${scenarioId}' are not valid.`);
    }
    if (!Number.isFinite(scenario.timeMs) || scenario.timeMs < 0) {
      throw new RangeError(`The time of scenario '${scenarioId}' must be finite and non-negative.`);
    }
    if (scenario.enumerationComplete !== true) {
      throw new RangeError(`The enumeration of scenario '${scenarioId}' is not complete; the comparison cannot aggregate partial results.`);
    }
    if (!Array.isArray(scenario.matches)) {
      throw new TypeError(`The enumeration of scenario '${scenarioId}' is not valid.`);
    }

    const scenarioAssignments = new Map<string, { roleAssignments: Record<string, string>; match: TypedMotifMatch; witnessSignature: string }>();
    for (const [matchIndex, match] of scenario.matches.entries()) {
      if (!match || !match.roles || typeof match.roles !== "object" || Array.isArray(match.roles)) {
        throw new TypeError(`Instance ${matchIndex + 1} of scenario '${scenarioId}' does not contain the roles.`);
      }
      const assignment = Object.fromEntries(roleNames.map((roleName) => [
        roleName,
        requireName(match.roles[roleName]?.sourceId, `matches[${matchIndex}].roles.${roleName}.sourceId`)
      ])) as Record<string, string>;
      if (Object.keys(match.roles).length !== roleNames.length ||
        Object.keys(match.roles).some((roleName) => !roleNames.includes(roleName))) {
        throw new TypeError(`Instance ${matchIndex + 1} of scenario '${scenarioId}' does not match the template roles.`);
      }
      if (!Array.isArray(match.supportingEdges)) {
        throw new TypeError(`Instance ${matchIndex + 1} of scenario '${scenarioId}' does not contain a valid edge witness.`);
      }
      const signature = JSON.stringify(roleNames.map((roleName) => assignment[roleName]));
      const matchEdges: TypedMotifMatch["supportingEdges"] = match.supportingEdges;
      const witnessSignature = JSON.stringify({
        timeValue: match.timeValue ?? null,
        supportingEdges: matchEdges.map((edge) => ({
          sourceRole: edge.sourceRole,
          targetRole: edge.targetRole,
          edgeType: edge.edgeType,
          edgeIds: [...edge.edgeIds].sort(compareText),
          startTimeValue: edge.startTimeValue ?? null
        }))
      });
      const previous = scenarioAssignments.get(signature);
      if (!previous || compareText(witnessSignature, previous.witnessSignature) < 0) {
        scenarioAssignments.set(signature, { roleAssignments: assignment, match, witnessSignature });
      }
    }

    for (const [signature, assignmentEntry] of scenarioAssignments) {
      const occurrence = occurrenceByAssignment.get(signature) ?? {
        roleAssignments: assignmentEntry.roleAssignments,
        scenarioIds: [],
        evidenceByScenario: []
      };
      occurrence.scenarioIds.push(scenarioId);
      occurrence.evidenceByScenario.push({
        scenarioId,
        scenarioLabel,
        match: assignmentEntry.match
      });
      occurrenceByAssignment.set(signature, occurrence);
    }
    scenarios.push({
      scenarioId,
      scenarioLabel,
      nodesCount: scenario.nodesCount,
      linksCount: scenario.linksCount,
      timeMs: scenario.timeMs,
      distinctRoleAssignments: scenarioAssignments.size,
      enumerationComplete: true
    });
  }

  const totalScenarios = scenarios.length;
  const memberships: ProvenanceMotifMembership[] = [...occurrenceByAssignment.values()]
    .map(({ roleAssignments, scenarioIds, evidenceByScenario }): ProvenanceMotifMembership => ({
      roleAssignments,
      scenarioIds: [...scenarioIds],
      scenariosPresent: scenarioIds.length,
      totalScenarios,
      status: scenarioIds.length === totalScenarios ? "brave-and-cautious" : "brave-only",
      evidenceByScenario
    }))
    .sort((left, right) => compareAssignments(left.roleAssignments, right.roleAssignments, roleNames));

  return {
    templateId: normalizedTemplateId,
    templateLabel: normalizedTemplateLabel,
    roleNames,
    queryScope,
    worldAssumption: FINITE_MOTIF_WORLD_ASSUMPTION,
    scenarios,
    memberships
  };
}

/** Exports role assignment membership without turning world counts into probabilities. */
export function buildProvenanceScenarioMotifCsv(
  comparison: ProvenanceMotifScenarioComparison
): string {
  const scenarioSummaryJson = JSON.stringify(comparison.scenarios.map((scenario) => ({
    scenario_id: scenario.scenarioId,
    scenario_label: scenario.scenarioLabel,
    nodes_count: scenario.nodesCount,
    links_count: scenario.linksCount,
    distinct_role_assignments: scenario.distinctRoleAssignments,
    enumeration_complete: scenario.enumerationComplete,
    solver_time_ms: scenario.timeMs
  })));
  const queryFields = [
    comparison.templateId,
    comparison.templateLabel,
    JSON.stringify(comparison.roleNames),
    comparison.worldAssumption,
    comparison.queryScope.graphDirection,
    comparison.queryScope.selectedGroup,
    comparison.queryScope.timelineWindow,
    comparison.queryScope.minimumEdgeConfidence ?? "",
    JSON.stringify(comparison.queryScope.viewFilters.types),
    JSON.stringify(comparison.queryScope.viewFilters.groups),
    JSON.stringify(comparison.queryScope.viewFilters.degreeFilters)
  ];
  const headers = [
    "record_type",
    "motif_id",
    "motif_label",
    "role_names",
    "world_assumption",
    "graph_direction",
    "selected_group",
    "timeline_window",
    "minimum_edge_confidence",
    "view_types_json",
    "view_groups_json",
    "view_degree_filters_json",
    "role_assignments",
    "brave_cautious_status",
    "worlds_present_count",
    "total_worlds",
    "all_world_enumerations_complete",
    "worlds_present_json",
    "worlds_absent_json",
    "scenario_summary_json",
    "world_witnesses_json"
  ];
  const rows = comparison.memberships.map((membership) => {
      const present = new Set(membership.scenarioIds);
      return [
        "membership",
        ...queryFields,
        JSON.stringify(membership.roleAssignments),
        membership.status,
        membership.scenariosPresent,
        membership.totalScenarios,
        comparison.scenarios.every((scenario) => scenario.enumerationComplete),
        JSON.stringify(comparison.scenarios.filter((scenario) => present.has(scenario.scenarioId))
          .map((scenario) => scenario.scenarioId)),
        JSON.stringify(comparison.scenarios.filter((scenario) => !present.has(scenario.scenarioId))
          .map((scenario) => scenario.scenarioId)),
        scenarioSummaryJson,
        JSON.stringify(membership.evidenceByScenario.map(({ scenarioId, scenarioLabel, match }) => ({
          scenario_id: scenarioId,
          scenario_label: scenarioLabel,
          time_value: match.timeValue ?? null,
          supporting_edges: (match.supportingEdges ?? []).map((edge) => ({
            source_role: edge.sourceRole,
            target_role: edge.targetRole,
            edge_type: edge.edgeType,
            edge_ids: edge.edgeIds,
            start_time_value: edge.startTimeValue ?? null
          }))
        })))
      ];
    });
  if (rows.length === 0) {
    rows.push([
      "summary",
      ...queryFields,
      "",
      "",
      "",
      comparison.scenarios.length,
      comparison.scenarios.every((scenario) => scenario.enumerationComplete),
      "",
      "",
      scenarioSummaryJson,
      "[]"
    ]);
  }
  return serializeCsv([headers, ...rows]);
}
