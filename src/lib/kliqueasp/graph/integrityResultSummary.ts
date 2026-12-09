import type { IntegrityRepairProposal, IntegrityViolation } from "./integrityTask.ts";

export type IntegrityViolationKindCount = { kind: string; count: number };

/** Violations per constraint kind, most frequent first (ties by kind, for a stable order). */
export function countIntegrityViolationsByKind(violations: readonly IntegrityViolation[]): IntegrityViolationKindCount[] {
  const counts = new Map<string, number>();
  for (const violation of violations) {
    counts.set(violation.kind, (counts.get(violation.kind) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([kind, count]) => ({ kind, count }))
    .sort((a, b) => b.count - a.count || (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0));
}

export type IntegrityRepairActionType =
  | "remove_edge"
  | "fill_node_attribute"
  | "fill_edge_attribute"
  | "replace_node_attribute"
  | "replace_edge_attribute"
  | "replace_node_type"
  | "replace_edge_type"
  | "replace_edge_interval";

export const INTEGRITY_REPAIR_ACTION_LABELS: Record<IntegrityRepairActionType, string> = {
  remove_edge: "Remove edge",
  fill_node_attribute: "Fill node attribute",
  fill_edge_attribute: "Fill edge attribute",
  replace_node_attribute: "Replace node attribute",
  replace_edge_attribute: "Replace edge attribute",
  replace_node_type: "Correct node type",
  replace_edge_type: "Correct edge type",
  replace_edge_interval: "Replace edge interval"
};

export type IntegrityRepairActionTypeCount = { type: IntegrityRepairActionType; label: string; count: number; cost: number };

function sumCosts(costs: Array<number | undefined>): number {
  return costs.reduce<number>((total, cost) => total + (Number.isFinite(cost) ? Number(cost) : 0), 0);
}

/**
 * Actions of a repair proposal grouped by type (only types with at least one action),
 * most frequent first, with the summed cost of each type.
 */
export function countIntegrityRepairActionsByType(proposal: IntegrityRepairProposal | null | undefined): IntegrityRepairActionTypeCount[] {
  if (!proposal) return [];
  const groups: Array<[IntegrityRepairActionType, Array<number | undefined>]> = [
    ["remove_edge", proposal.edgeIds.map((edgeId) => proposal.edgeCosts?.[edgeId])],
    ["fill_node_attribute", (proposal.nodeAttributes ?? []).map((action) => action.cost)],
    ["fill_edge_attribute", (proposal.edgeAttributes ?? []).map((action) => action.cost)],
    ["replace_node_attribute", (proposal.nodeAttributeReplacements ?? []).map((action) => action.cost)],
    ["replace_edge_attribute", (proposal.edgeAttributeReplacements ?? []).map((action) => action.cost)],
    ["replace_node_type", (proposal.nodeTypeReplacements ?? []).map((action) => action.cost)],
    ["replace_edge_type", (proposal.edgeTypeReplacements ?? []).map((action) => action.cost)],
    ["replace_edge_interval", (proposal.edgeIntervalReplacements ?? []).map((action) => action.cost)]
  ];
  return groups
    .filter(([, costs]) => costs.length > 0)
    .map(([type, costs]) => ({ type, label: INTEGRITY_REPAIR_ACTION_LABELS[type], count: costs.length, cost: sumCosts(costs) }))
    .sort((a, b) => b.count - a.count);
}

/** Total number of actions in a repair proposal. */
export function countIntegrityRepairActions(proposal: IntegrityRepairProposal | null | undefined): number {
  return countIntegrityRepairActionsByType(proposal).reduce((total, group) => total + group.count, 0);
}
