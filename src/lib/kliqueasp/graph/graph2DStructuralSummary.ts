import type { StructuralTask } from "./structuralTasks.ts";
import { formatItalianNumber } from "./formatItalianNumber.ts";

export type Graph2DStructuralSummaryInput = {
  task: StructuralTask;
  parameter?: number;
  highlightedNodeCount: number;
  highlightedEdgeCount: number;
  group?: string;
  targetGroup?: string;
  minimumCutCost?: number;
  minimumNodeRemovalCost?: number;
  hasKCoreProfile?: boolean;
  communityCount?: number;
  communityPartitionIndex?: number;
  communityIndex?: number;
  modularity?: number;
  modularityResolution?: string;
  weightedModularity?: boolean;
};

function nonNegativeCount(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
}

function optionalCost(value: number | undefined, label: string): string {
  return Number.isFinite(value) ? ` · ${label} ${value}` : "";
}

function optionalGroup(group: string | undefined): string {
  return group ? ` · group ${group}` : "";
}

function modularityDetails(input: Graph2DStructuralSummaryInput): string {
  const resolution = typeof input.modularityResolution === "string" && input.modularityResolution.trim()
    ? Number(input.modularityResolution)
    : undefined;
  const details = [
    Number.isFinite(input.modularity) ? `Qγ=${formatItalianNumber(input.modularity, 4)}` : "",
    typeof resolution === "number" && Number.isFinite(resolution)
      ? `γ=${new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 }).format(resolution)}`
      : "",
    typeof input.weightedModularity === "boolean"
      ? (input.weightedModularity ? "weighted" : "unweighted")
      : ""
  ].filter(Boolean);
  return details.length > 0 ? ` · ${details.join(" · ")}` : "";
}

/** Builds a task-specific title for the selected structural witness in a 2D export. */
export function buildGraph2DStructuralResultLabel(input: Graph2DStructuralSummaryInput): string | null {
  const nodeCount = nonNegativeCount(input.highlightedNodeCount);
  const edgeCount = nonNegativeCount(input.highlightedEdgeCount);
  const parameter = Number.isFinite(input.parameter) ? ` ${input.parameter}` : "";
  const group = optionalGroup(input.group);

  switch (input.task) {
    case "kPlex":
      return `Maximum k-plex${parameter ? ` · s=${input.parameter}` : ""} · ${nodeCount} highlighted nodes${group}`;
    case "maximalKPlex":
      return `Maximal k-plex${parameter ? ` · s=${input.parameter}` : ""} · ${nodeCount} highlighted nodes${group}`;
    case "kCore":
      return input.hasKCoreProfile
        ? `Core profile on the current projection${group}`
        : `k-core${parameter ? ` · k=${input.parameter}` : ""} · ${nodeCount} highlighted nodes${group}`;
    case "components":
      return `Connected component · ${nodeCount} highlighted nodes${group}`;
    case "weakComponents":
      return `Weakly connected component · ${nodeCount} highlighted nodes${group}`;
    case "strongComponents":
      return `Strongly connected component · ${nodeCount} highlighted nodes${group}`;
    case "path":
      return `Selected minimum-edge-count path · ${nodeCount} nodes in order${parameter ? ` · at most ${input.parameter} edges` : ""}${group}`;
    case "typedPath":
      return `Selected typed path · ${nodeCount} nodes in order${group}`;
    case "dominatingSet":
      return `Minimum dominating set · ${nodeCount} ${nodeCount === 1 ? "node selected" : "nodes selected"} · ${edgeCount} ${edgeCount === 1 ? "supporting edge" : "supporting edges"}${input.targetGroup ? ` · target ${input.targetGroup}` : group}`;
    case "minimumNodeSeparator":
      return nodeCount > 0
        ? `Minimum separator by node count · ${nodeCount} ${nodeCount === 1 ? "node removed" : "nodes removed"}${group}`
        : "Terminals already disconnected · no node removed";
    case "minimumCostNodeSeparator":
      return nodeCount > 0
        ? `Minimum-cost node separator · ${nodeCount} ${nodeCount === 1 ? "node removed" : "nodes removed"}${optionalCost(input.minimumNodeRemovalCost, "total cost")}${group}`
        : `Terminals already disconnected · no node removed${optionalCost(input.minimumNodeRemovalCost, "total cost")}`;
    case "minimumEdgeSeparator":
      return edgeCount > 0
        ? `Minimum cut by edge count · ${edgeCount} ${edgeCount === 1 ? "edge removed" : "edges removed"}`
        : "Terminals already disconnected · no edge removed";
    case "minimumCostEdgeSeparator":
      return edgeCount > 0
        ? `Minimum-cost edge cut · ${edgeCount} ${edgeCount === 1 ? "edge removed" : "edges removed"}${optionalCost(input.minimumCutCost, "total cost")}`
        : `Terminals already disconnected · no edge removed${optionalCost(input.minimumCutCost, "total cost")}`;
    case "communities": {
      const partitionCount = nonNegativeCount(input.communityCount ?? 0);
      if (partitionCount === 0) return null;
      const partitionNumber = nonNegativeCount(input.communityPartitionIndex ?? 0) + 1;
      const communityIndex = Number.isInteger(input.communityIndex) ? input.communityIndex! : -1;
      const metrics = modularityDetails(input);
      return communityIndex >= 0
        ? `Community ${communityIndex + 1} highlighted · partition ${partitionNumber}${metrics}${group}`
        : `Optimal partition ${partitionNumber} · ${partitionCount} ${partitionCount === 1 ? "community" : "communities"}${metrics}${group}`;
    }
    default:
      return null;
  }
}
