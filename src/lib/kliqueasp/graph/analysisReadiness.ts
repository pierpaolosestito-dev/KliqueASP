export interface AnalysisTaskReadiness {
  label: string;
  available: boolean;
  reasons: string[];
}

export interface AnalysisReadinessSummary {
  availableCount: number;
  blockedCount: number;
  totalCount: number;
  blockedTasks: AnalysisTaskReadiness[];
}

export type StructuralEndpointTask =
  | "path"
  | "typedPath"
  | "minimumNodeSeparator"
  | "minimumCostNodeSeparator"
  | "minimumEdgeSeparator"
  | "minimumCostEdgeSeparator";

function parseNumericInput(value: unknown): number | undefined {
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (typeof value !== "string" || value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/** Explains why the primary clique action in the analysis menu is disabled. */
export function describeCliqueAnalysisMenuBlocker(options: {
  workerStatus: "initializing" | "ready" | "error";
  dataAvailable: boolean;
  dataReasons: readonly string[];
}): string {
  if (options.workerStatus === "error") return "";
  const blockers: string[] = [];
  if (options.workerStatus === "initializing") {
    blockers.push("The analysis engine is starting. Wait until it is ready.");
  }
  if (!options.dataAvailable) {
    const reasons = options.dataReasons.map((reason) => reason.trim()).filter(Boolean);
    blockers.push(reasons.length > 0
      ? reasons.join(" ")
      : "Complete the data and the mapping before starting the clique analysis.");
  }
  return blockers.join(" ");
}

/** Explains the mandatory degree semantics for k-core on directed graphs. */
export function describeDirectedKCoreModeBlocker(options: {
  directed: boolean;
  mode: string;
}): string {
  if (!options.directed || ["in", "out", "mutual"].includes(options.mode)) return "";
  return "Choose whether to count predecessors, successors, or only mutual neighbors.";
}

/** Explains the supported integer range for a node-neighborhood focus. */
export function describeNeighborhoodRadiusBlocker(options: {
  radius: unknown;
  maximum: number;
}): string {
  const radius = parseNumericInput(options.radius);
  return radius !== undefined && Number.isSafeInteger(radius) && radius >= 1 && radius <= options.maximum
    ? ""
    : `Enter an integer radius from 1 to ${options.maximum}.`;
}

/** Returns concise input guidance for the numeric controls that gate structural runs. */
export function describeStructuralParameterBlocker(options: {
  task: string;
  parameter: unknown;
}): string {
  const value = parseNumericInput(options.parameter);
  if (options.task === "kPlex" || options.task === "maximalKPlex") {
    return value !== undefined && Number.isInteger(value) && value >= 1 ? "" : "Enter an integer s of at least 1.";
  }
  if (options.task === "kCore") {
    return value !== undefined && Number.isInteger(value) && value >= 0 ? "" : "Enter an integer k of at least 0.";
  }
  if (options.task === "path") {
    return value !== undefined && Number.isInteger(value) && value >= 0 && value <= 100 ? "" : "Enter an integer limit from 0 to 100 edges.";
  }
  return "";
}

/** Explains the selected node or maximum-result prerequisite for s-plex membership actions. */
export function describeKPlexMembershipBlocker(options: {
  maximumAvailable: boolean;
  targetNodeId: string;
}): string {
  if (!options.maximumAvailable) {
    return "First compute a maximum s-plex with the current projection and parameters.";
  }
  return options.targetNodeId.trim() ? "" : "Select a node to explain.";
}

/** Returns field-specific guidance for an invalid community-count interval. */
export function describeCommunityCountBlocker(options: {
  minimum: unknown;
  maximum: unknown;
}): string {
  const minimum = parseNumericInput(options.minimum);
  const maximum = parseNumericInput(options.maximum);
  if (minimum === undefined || maximum === undefined || !Number.isInteger(minimum) || !Number.isInteger(maximum) || minimum < 0 || maximum < 0) {
    return "Enter non-negative integers; 0 means no limit.";
  }
  if (minimum > 0 && maximum > 0 && minimum > maximum) {
    return "The minimum cannot exceed the maximum. Set to 0 the limit you want to leave unbounded.";
  }
  return "";
}

/** Explains the endpoint selections that keep a structural analysis disabled. */
export function describeStructuralEndpointBlocker(options: {
  task: string;
  startNodeId: string;
  goalNodeId: string;
}): string {
  const endpointTasks: readonly StructuralEndpointTask[] = [
    "path", "typedPath", "minimumNodeSeparator", "minimumCostNodeSeparator", "minimumEdgeSeparator", "minimumCostEdgeSeparator"
  ];
  if (!endpointTasks.includes(options.task as StructuralEndpointTask)) return "";

  const startNodeId = options.startNodeId.trim();
  const goalNodeId = options.goalNodeId.trim();
  if (!startNodeId && !goalNodeId) return "Select a start node and an end node.";
  if (!startNodeId) return "Select a start node.";
  if (!goalNodeId) return "Select an end node.";

  const requiresDistinctTerminals = options.task !== "path";
  return requiresDistinctTerminals && startNodeId === goalNodeId
    ? "Choose two distinct terminal nodes."
    : "";
}

/** Explains why another relationship step cannot be added to a typed path. */
export function describeTypedPathStepAdditionBlocker(options: {
  availableTypeCount: number;
  stepCount: number;
  maximumSteps?: number;
}): string {
  if (options.availableTypeCount <= 0) {
    return "No edge types are available. Map the relation type in Data and configuration.";
  }
  const maximumSteps = options.maximumSteps ?? 100;
  return options.stepCount >= maximumSteps
    ? `You have reached the limit of ${maximumSteps} steps for a typed path.`
    : "";
}

/** Explains why a pair-level community analysis cannot run yet. */
export function describeCommunityPairActionBlocker(options: {
  analysisAvailable: boolean;
  action: "membership" | "topologyCounterfactual";
  leftNodeId: string;
  rightNodeId: string;
}): string {
  const leftNodeId = options.leftNodeId.trim();
  const rightNodeId = options.rightNodeId.trim();
  if (!options.analysisAvailable) {
    return options.action === "membership"
      ? "Recompute modularity on the current projection to enable the check."
      : "Recompute modularity on the current projection to evaluate the changes.";
  }
  if (!leftNodeId) return "Select the first node of the pair.";
  if (!rightNodeId) return "Select the second node of the pair.";
  if (leftNodeId === rightNodeId) return "Choose two distinct nodes for the pair.";
  return "";
}

/** Summarizes a group of configured analyses without hiding each task's own blocker. */
export function summarizeAnalysisReadiness(
  tasks: readonly AnalysisTaskReadiness[]
): AnalysisReadinessSummary {
  const blockedTasks = tasks.filter((task) => !task.available);
  return {
    availableCount: tasks.length - blockedTasks.length,
    blockedCount: blockedTasks.length,
    totalCount: tasks.length,
    blockedTasks
  };
}

/** Gives one actionable mapping instruction per repair attribute that the graph does not expose. */
export function describeMissingRepairAttributeMappings(options: {
  nodeAttributes: readonly string[];
  edgeAttributes: readonly string[];
}): string[] {
  return [
    ...options.nodeAttributes.map((attribute) => `Map the node attribute "${attribute}" used by the repairs.`),
    ...options.edgeAttributes.map((attribute) => `Map the edge attribute "${attribute}" used by the repairs.`)
  ];
}

export function describeTypedPathCounterfactualBlocker(options: {
  enabled: boolean;
  requirementReasons: readonly string[];
  startNodeId: string;
  goalNodeId: string;
  edgeTypeSequence: readonly string[];
}): string {
  if (!options.enabled || options.requirementReasons.length > 0) return "";
  if (!options.startNodeId || !options.goalNodeId) return "Select the start node and the end node in the panel above.";
  if (options.startNodeId === options.goalNodeId) return "Choose two distinct terminal nodes for the path.";
  if (options.edgeTypeSequence.length === 0) return "Add at least one step and choose the relation type to search for.";
  if (options.edgeTypeSequence.some((type) => !type.trim())) return "Choose a relation type for each step of the sequence.";
  return "";
}

export function describeStructuralCounterfactualBlocker(options: {
  invalidTarget: boolean;
  minimumTarget: number;
  maximumTarget?: number;
  cohortNodeCount: number;
  targetNodeSelection: boolean;
  targetNodeCount: number;
  targetNodeSelected: boolean;
}): string {
  if (options.invalidTarget) {
    const bounds = options.maximumTarget === undefined
      ? `of at least ${options.minimumTarget}`
      : `from ${options.minimumTarget} to ${options.maximumTarget}`;
    return `Enter an integer threshold ${bounds}.`;
  }
  if (options.cohortNodeCount === 0) {
    return "The candidate group contains no nodes. Choose a larger group or change the projection.";
  }
  if (options.targetNodeSelection && options.targetNodeCount === 0) {
    return "No target node is available in the current group. Change the group or the projection.";
  }
  if (options.targetNodeSelection && !options.targetNodeSelected) {
    return "Select a target node available in the current domain.";
  }
  return "";
}
