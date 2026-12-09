import {
  classifyCommunityPairOptimumMembership,
  type CommunityCoassignmentRelation,
  type CommunityPairOptimumMembership
} from "./communityOptimumStability.ts";
import { serializeCsv } from "../csvExport.ts";
import { scaleNonNegativeDecimalWeights } from "./exactDecimal.ts";

export const MAX_COMMUNITY_TOPOLOGY_EDGE_EDITS = 8;

export interface CommunityTopologyEdgeAddition {
  id: string;
  action: "add";
  sourceNodeId: string | number;
  targetNodeId: string | number;
  cost: number;
  weight?: number;
}

export interface CommunityTopologyEdgeRemoval {
  id: string;
  action: "remove";
  edgeId: string | number;
  cost: number;
}

export type CommunityTopologyEdgeEdit = CommunityTopologyEdgeAddition | CommunityTopologyEdgeRemoval;

export interface CommunityTopologyCounterfactualConfig {
  edgeEdits: CommunityTopologyEdgeEdit[];
}

export interface CommunityTopologyCounterfactualResult {
  nodeIds: [string, string];
  requestedRelation: CommunityCoassignmentRelation;
  relation: CommunityCoassignmentRelation;
  selectedEdits: CommunityTopologyEdgeEdit[];
  candidateCount: number;
  totalEditCost: number;
  testedEditSets: number;
  globalScaledScore: number;
  togetherScaledScore: number | null;
  separateScaledScore: number | null;
  modularityDenominator: string;
}

export interface CommunityTopologyCounterfactualCsvOptions {
  result: CommunityTopologyCounterfactualResult;
  sourceIdByNodeId: Record<string, string>;
  nodeLabels: Record<string, string>;
  selectedGroup: string;
  resolution: string | number;
  weighted: boolean;
}

export interface CommunityTopologyCounterfactualGraphScores {
  togetherScaledScore: number | null;
  separateScaledScore: number | null;
  modularityDenominator: string;
}

export type CommunityTopologyCounterfactualSearchOutcome =
  | { status: "found"; result: CommunityTopologyCounterfactualResult }
  | { status: "not-found"; testedEditSets: number; candidateCount: number };

/**
 * Searches candidate edge-edit subsets in ASP-proven nondecreasing cost order.
 * Each graph evaluator must return only after both constrained modularity
 * optima have been proved (or one has been proved infeasible).
 */
export async function searchMinimumCostCommunityTopologyCounterfactual(options: {
  edits: readonly CommunityTopologyEdgeEdit[];
  nodeIds: [string, string];
  requestedRelation: CommunityCoassignmentRelation;
  solveSelection: (program: string) => Promise<unknown>;
  evaluateGraph: (editIndexes: readonly number[]) => Promise<CommunityTopologyCounterfactualGraphScores | null>;
}): Promise<CommunityTopologyCounterfactualSearchOutcome> {
  const { edits, nodeIds, requestedRelation, solveSelection, evaluateGraph } = options;
  const configurationError = validateCommunityTopologyCounterfactualConfig({ edgeEdits: edits },
    edits.some((edit) => edit.action === "add" && edit.weight !== undefined));
  if (configurationError) throw new TypeError(configurationError);
  if (!Array.isArray(nodeIds) || nodeIds.length !== 2 || !nodeIds.every((id) => typeof id === "string" && id.length > 0) || nodeIds[0] === nodeIds[1]) {
    throw new TypeError("The counterfactual pair must contain two distinct, non-empty IDs.");
  }
  if (requestedRelation !== "always" && requestedRelation !== "sometimes" && requestedRelation !== "never") {
    throw new TypeError("The requested relation must be always, sometimes or never.");
  }

  const excluded: number[][] = [];
  const signatures = new Set<string>();
  let previousCost = -1;
  for (let attempt = 0; attempt <= 2 ** edits.length; attempt += 1) {
    const rawSelection = await solveSelection(buildMinimumCostCommunityEditSelectionProgram(edits, excluded));
    if (!rawSelection || typeof rawSelection !== "object") throw new Error("Empty response from the ASP edit selector.");
    const response = rawSelection as { Result?: unknown; Call?: Array<{ Witnesses?: unknown }> };
    if (response.Result === "UNSATISFIABLE") {
      return { status: "not-found", testedEditSets: excluded.length, candidateCount: edits.length };
    }
    if (response.Result !== "OPTIMUM FOUND") {
      throw new Error(`The selector did not prove the minimum cost of the next subset (${String(response.Result ?? "empty response")}).`);
    }
    const selection = parseCommunityEditSelectionWitnesses(response.Call?.[0]?.Witnesses, edits.map(({ cost }) => cost));
    if (selection.totalCost < previousCost) throw new Error("The ASP selector returned subsets out of cost order.");
    previousCost = selection.totalCost;
    const signature = selection.indexes.join(",");
    if (signatures.has(signature)) throw new Error("The ASP selector repeated an already evaluated edit subset.");
    signatures.add(signature);

    const scores = await evaluateGraph(selection.indexes);
    if (scores === null) {
      excluded.push(selection.indexes);
      continue;
    }
    const classified = classifyCommunityTopologyCounterfactual(
      nodeIds,
      requestedRelation,
      scores.togetherScaledScore,
      scores.separateScaledScore
    );
    if (communityTopologyCounterfactualMeetsTarget(classified, requestedRelation)) {
      return {
        status: "found",
        result: {
          nodeIds: [...nodeIds],
          requestedRelation,
          relation: classified.relation,
          selectedEdits: selection.indexes.map((index) => edits[index]),
          candidateCount: edits.length,
          totalEditCost: selection.totalCost,
          testedEditSets: excluded.length + 1,
          globalScaledScore: classified.globalScaledScore,
          togetherScaledScore: scores.togetherScaledScore,
          separateScaledScore: scores.separateScaledScore,
          modularityDenominator: scores.modularityDenominator
        }
      };
    }
    excluded.push(selection.indexes);
  }
  throw new Error("The ASP selector exceeded the finite number of possible subsets.");
}

/** Exports the finite candidate scope and the exact proof scores of the proposed graph. */
export function buildCommunityTopologyCounterfactualCsv({
  result,
  sourceIdByNodeId,
  nodeLabels,
  selectedGroup,
  resolution,
  weighted
}: CommunityTopologyCounterfactualCsvOptions): string {
  const [leftNodeId, rightNodeId] = result.nodeIds;
  const rows: unknown[][] = [[
    "record_type", "edit_id", "edit_action", "source_node_id", "target_node_id", "removed_edge_id", "edit_cost",
    "total_edit_cost", "candidate_edit_count", "tested_edit_sets", "node_a_id", "node_a_label", "node_b_id",
    "node_b_label", "requested_relation", "verified_relation", "global_optimum_scaled_score",
    "together_optimum_scaled_score", "separate_optimum_scaled_score", "modularity_denominator_exact",
    "selected_group", "resolution_gamma", "weighted", "structured_witness_json"
  ]];
  const metadata = {
    pair_internal_ids: result.nodeIds,
    pair_source_ids: result.nodeIds.map((id) => sourceIdByNodeId[id] ?? id),
    requested_relation: result.requestedRelation,
    verified_relation: result.relation,
    total_edit_cost: result.totalEditCost,
    candidate_edit_count: result.candidateCount,
    tested_edit_sets: result.testedEditSets,
    global_optimum_scaled_score: result.globalScaledScore,
    together_optimum_scaled_score: result.togetherScaledScore,
    separate_optimum_scaled_score: result.separateScaledScore,
    modularity_denominator_exact: result.modularityDenominator,
    semantics: "minimum configured edge-edit cost among fully checked subsets whose modified graph has the requested pair relation in its exact modularity optima",
    edit_cost_is_separate_from_modularity: true
  };
  const rowsForEdit = result.selectedEdits.length > 0 ? result.selectedEdits : [null];
  for (const edit of rowsForEdit) {
    rows.push([
      edit ? "selected_edit" : "no_edit_needed",
      edit?.id ?? "",
      edit?.action ?? "",
      edit?.action === "add" ? String(edit.sourceNodeId) : "",
      edit?.action === "add" ? String(edit.targetNodeId) : "",
      edit?.action === "remove" ? String(edit.edgeId) : "",
      edit?.cost ?? "",
      result.totalEditCost,
      result.candidateCount,
      result.testedEditSets,
      sourceIdByNodeId[leftNodeId] ?? leftNodeId,
      nodeLabels[leftNodeId] ?? leftNodeId,
      sourceIdByNodeId[rightNodeId] ?? rightNodeId,
      nodeLabels[rightNodeId] ?? rightNodeId,
      result.requestedRelation,
      result.relation,
      result.globalScaledScore,
      result.togetherScaledScore ?? "",
      result.separateScaledScore ?? "",
      result.modularityDenominator,
      selectedGroup,
      resolution,
      weighted,
      JSON.stringify({
        ...metadata,
        selected_edit: edit,
        selected_edit_ids: result.selectedEdits.map(({ id }) => id)
      })
    ]);
  }
  return serializeCsv(rows);
}

/** Validates the configured finite search surface without depending on app state. */
export function validateCommunityTopologyCounterfactualConfig(
  value: unknown,
  weighted: boolean
): string {
  if (value === undefined) return "";
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return "graphAnalysis.communities.topologyCounterfactuals must be an object.";
  }
  const config = value as Record<string, unknown>;
  if (Object.keys(config).some((key) => key !== "edgeEdits")) {
    return "graphAnalysis.communities.topologyCounterfactuals contains unrecognized keys.";
  }
  if (!Array.isArray(config.edgeEdits)) {
    return "graphAnalysis.communities.topologyCounterfactuals.edgeEdits must be an array.";
  }
  if (config.edgeEdits.length > MAX_COMMUNITY_TOPOLOGY_EDGE_EDITS) {
    return `topologyCounterfactuals.edgeEdits allows at most ${MAX_COMMUNITY_TOPOLOGY_EDGE_EDITS} candidates to keep the exact search finite and bounded.`;
  }

  const seenIds = new Set<string>();
  const seenRemovalIds = new Set<string>();
  let maximumSelectableCost = 0;
  for (const [index, rawEdit] of config.edgeEdits.entries()) {
    const path = `graphAnalysis.communities.topologyCounterfactuals.edgeEdits[${index}]`;
    if (rawEdit === null || typeof rawEdit !== "object" || Array.isArray(rawEdit)) {
      return `${path} must be an object.`;
    }
    const edit = rawEdit as Record<string, unknown>;
    if (typeof edit.id !== "string" || edit.id.trim() === "") {
      return `${path}.id must be a non-empty string.`;
    }
    if (seenIds.has(edit.id)) return `topologyCounterfactuals.edgeEdits repeats the ID '${edit.id}'.`;
    seenIds.add(edit.id);
    if (!Number.isSafeInteger(edit.cost) || Number(edit.cost) <= 0) {
      return `${path}.cost must be a safe positive integer.`;
    }
    maximumSelectableCost += Number(edit.cost);
    if (!Number.isSafeInteger(maximumSelectableCost)) {
      return "The maximum sum of the topologyCounterfactuals.edgeEdits costs must remain a safe integer.";
    }
    if (edit.action === "add") {
      const allowed = new Set(["id", "action", "sourceNodeId", "targetNodeId", "cost", "weight"]);
      if (Object.keys(edit).some((key) => !allowed.has(key))) return `${path} contains unrecognized keys.`;
      if (!isNodeId(edit.sourceNodeId) || !isNodeId(edit.targetNodeId)) {
        return `${path} must declare sourceNodeId and targetNodeId as strings or numbers.`;
      }
      if (weighted) {
        if (typeof edit.weight !== "number" || !Number.isFinite(edit.weight) || edit.weight <= 0) {
          return `${path}.weight must be a positive number when useEdgeWeights is enabled.`;
        }
        if (!scaleNonNegativeDecimalWeights([edit.weight]).ok) {
          return `${path}.weight is not representable in the supported exact numeric domain.`;
        }
      } else if (edit.weight !== undefined) {
        return `${path}.weight is allowed only when useEdgeWeights is enabled.`;
      }
    } else if (edit.action === "remove") {
      const allowed = new Set(["id", "action", "edgeId", "cost"]);
      if (Object.keys(edit).some((key) => !allowed.has(key))) return `${path} contains unrecognized keys.`;
      if (!isNodeId(edit.edgeId)) return `${path}.edgeId must be a source ID, as a string or a number.`;
      const removalKey = String(edit.edgeId);
      if (seenRemovalIds.has(removalKey)) return `topologyCounterfactuals.edgeEdits repeats the removal of edge '${removalKey}'.`;
      seenRemovalIds.add(removalKey);
    } else {
      return `${path}.action must be 'add' or 'remove'.`;
    }
  }
  return "";
}

function isNodeId(value: unknown): value is string | number {
  return (typeof value === "string" && value.trim() !== "") ||
    (typeof value === "number" && Number.isFinite(value));
}

/** Emits a cost-optimal edit set not present in the exact exclusion list. */
export function buildMinimumCostCommunityEditSelectionProgram(
  edits: readonly Pick<CommunityTopologyEdgeEdit, "cost">[],
  excludedEditIndexes: readonly (readonly number[])[] = []
): string {
  if (edits.length > MAX_COMMUNITY_TOPOLOGY_EDGE_EDITS) {
    throw new RangeError(`The search allows at most ${MAX_COMMUNITY_TOPOLOGY_EDGE_EDITS} candidate edits.`);
  }
  if (edits.some((edit) => !Number.isSafeInteger(edit.cost) || edit.cost <= 0)) {
    throw new RangeError("Edit costs must be safe positive integers.");
  }
  if (!Number.isSafeInteger(edits.reduce((sum, edit) => sum + edit.cost, 0))) {
    throw new RangeError("The maximum sum of edit costs must remain a safe integer.");
  }
  const ids = edits.map((_, index) => index + 1);
  const lines = [
    ...ids.map((id) => `community_edit_candidate(${id}).`),
    ...edits.map((edit, index) => `community_edit_cost(${index + 1},${edit.cost}).`),
    "{ community_selected_edit(E) : community_edit_candidate(E) }.",
    "#minimize { Cost@1,E : community_selected_edit(E), community_edit_cost(E,Cost) }.",
    ...excludedEditIndexes.map((indexes, exclusionIndex) => {
      const selected = new Set(indexes);
      if ([...selected].some((index) => !Number.isSafeInteger(index) || index < 0 || index >= edits.length)) {
        throw new RangeError(`Excluded subset ${exclusionIndex + 1} contains an out-of-domain index.`);
      }
      const conditions = ids.map((id, index) => selected.has(index)
        ? `community_selected_edit(${id})`
        : `not community_selected_edit(${id})`);
      return `:- ${conditions.join(", ")}.`;
    }),
    "#show community_selected_edit/1."
  ];
  return lines.join("\n\n");
}

/** Parses one complete selector witness and independently checks its cost. */
export function parseCommunityEditSelectionWitnesses(
  witnesses: unknown,
  editCosts: readonly number[]
): { indexes: number[]; totalCost: number } {
  if (!Array.isArray(witnesses) || witnesses.length === 0) {
    throw new Error("clingo did not return the complete witness of the edit subset.");
  }
  const witness = witnesses[witnesses.length - 1] as { Value?: unknown; Costs?: unknown };
  if (!witness || !Array.isArray(witness.Value) || !Array.isArray(witness.Costs)) {
    throw new Error("The ASP witness of the edit subset is incomplete.");
  }
  const indexes: number[] = [];
  for (const atom of witness.Value) {
    if (typeof atom !== "string") throw new Error("The ASP witness contains a non-text edit atom.");
    const match = /^community_selected_edit\((\d+)\)$/.exec(atom);
    if (!match) throw new Error(`Unexpected atom in the selector witness: ${atom}.`);
    const index = Number(match[1]) - 1;
    if (!Number.isSafeInteger(index) || index < 0 || index >= editCosts.length || indexes.includes(index)) {
      throw new Error("The ASP witness contains a duplicate or out-of-domain edit index.");
    }
    indexes.push(index);
  }
  indexes.sort((left, right) => left - right);
  const totalCost = indexes.reduce((sum, index) => sum + editCosts[index], 0);
  if (!Number.isSafeInteger(totalCost)) throw new Error("The total edit cost exceeds the safe integer domain.");
  const reportedCosts = witness.Costs;
  if (reportedCosts.length !== 1 || !Number.isSafeInteger(reportedCosts[0]) || reportedCosts[0] !== totalCost) {
    throw new Error("The ASP cost does not match the independent sum of the selected costs.");
  }
  return { indexes, totalCost };
}

/** Classifies a modified graph from the two exact constrained modularity optima. */
export function classifyCommunityTopologyCounterfactual(
  nodeIds: [string, string],
  requestedRelation: CommunityCoassignmentRelation,
  togetherScaledScore: number | null,
  separateScaledScore: number | null
): CommunityPairOptimumMembership {
  if (requestedRelation !== "always" && requestedRelation !== "sometimes" && requestedRelation !== "never") {
    throw new TypeError("The requested relation must be always, sometimes or never.");
  }
  const availableScores = [togetherScaledScore, separateScaledScore]
    .filter((score): score is number => score !== null);
  if (availableScores.length === 0) throw new Error("The modified graph has no feasible community partition.");
  const globalScaledScore = Math.max(...availableScores);
  const result = classifyCommunityPairOptimumMembership(
    nodeIds,
    globalScaledScore,
    togetherScaledScore,
    separateScaledScore
  );
  return result;
}

/** Returns whether a proven modified-graph relation meets the requested target. */
export function communityTopologyCounterfactualMeetsTarget(
  result: Pick<CommunityPairOptimumMembership, "relation">,
  requestedRelation: CommunityCoassignmentRelation
): boolean {
  return result.relation === requestedRelation;
}
