export type Graph2DCliqueSummaryInput = {
  mode?: string;
  highlightedNodeCount: number;
  resultCount: number;
  group?: string;
};

function count(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
}

function groupLabel(group: string | undefined): string {
  return group ? ` · group ${group}` : "";
}

/** Describes the clique query and the highlighted witness in a 2D export. */
export function buildGraph2DCliqueResultLabel(input: Graph2DCliqueSummaryInput): string | null {
  const nodeCount = count(input.highlightedNodeCount);
  const resultCount = count(input.resultCount);
  const group = groupLabel(input.group);

  switch (input.mode) {
    case "maximum":
      return `Maximum-size clique · ${nodeCount} highlighted nodes · ${resultCount} ${resultCount === 1 ? "optimal solution" : "optimal solutions"}${group}`;
    case "maximal":
      return `Maximal cliques · ${resultCount} ${resultCount === 1 ? "result" : "results"} · ${nodeCount} highlighted nodes${group}`;
    case "all":
      return `All cliques · ${resultCount} ${resultCount === 1 ? "result" : "results"} · ${nodeCount} highlighted nodes${group}`;
    default:
      return null;
  }
}
