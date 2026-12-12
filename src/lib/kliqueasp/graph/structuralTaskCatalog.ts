import type { StructuralTask } from "./structuralTasks.ts";

export type StructuralTaskFamily = "kPlex" | "kCore" | "components" | "path" | "separator" | "dominatingSet" | "communities";

export interface StructuralTaskCatalogEntry {
  task: StructuralTask;
  /** Option label in the task selector. */
  label: string;
  /** One line under the selector telling what the task finds. */
  description: string;
  family: StructuralTaskFamily;
}

/** Tasks of the structural analysis panel, in selector order. */
export const STRUCTURAL_TASK_CATALOG: readonly StructuralTaskCatalogEntry[] = [
  { task: "kPlex", label: "Maximum-cardinality s-plex", family: "kPlex",
    description: "Find the largest group in which each node may miss ties with at most s−1 other members." },
  { task: "maximalKPlex", label: "Inclusion-maximal s-plexes", family: "kPlex",
    description: "Find groups tolerating s−1 missing ties per node that no other node can join." },
  { task: "kCore", label: "k-core", family: "kCore",
    description: "Keep only the nodes with at least k neighbors inside the remaining group." },
  { task: "components", label: "Connected components", family: "components",
    description: "Split the graph into groups of nodes that reach one another." },
  { task: "weakComponents", label: "Weakly connected components", family: "components",
    description: "Split the directed graph into connected groups, ignoring edge direction." },
  { task: "strongComponents", label: "Strongly connected components", family: "components",
    description: "Split the directed graph into groups whose nodes reach one another following edge direction." },
  { task: "path", label: "Constrained shortest path", family: "path",
    description: "Find the shortest path between two nodes within a maximum number of edges." },
  { task: "typedPath", label: "Path with an edge-type sequence", family: "path",
    description: "Find a simple path whose edges follow a chosen sequence of types." },
  { task: "minimumNodeSeparator", label: "Minimum node separator", family: "separator",
    description: "Find the fewest nodes whose removal disconnects two nodes." },
  { task: "minimumCostNodeSeparator", label: "Minimum-cost node separator", family: "separator",
    description: "Find the cheapest set of nodes whose removal disconnects two nodes." },
  { task: "minimumEdgeSeparator", label: "Minimum edge cut", family: "separator",
    description: "Find the fewest edges whose removal disconnects two nodes." },
  { task: "minimumCostEdgeSeparator", label: "Minimum-cost edge cut", family: "separator",
    description: "Find the cheapest set of edges whose removal disconnects two nodes." },
  { task: "dominatingSet", label: "Minimum dominating set", family: "dominatingSet",
    description: "Find the fewest candidate nodes that are, or are adjacent to, every target node." },
  { task: "communities", label: "Communities by modularity", family: "communities",
    description: "Split the graph into communities that maximize modularity under the configured constraints." }
];

export function getStructuralTaskEntry(task: StructuralTask): StructuralTaskCatalogEntry {
  return STRUCTURAL_TASK_CATALOG.find((entry) => entry.task === task) ?? STRUCTURAL_TASK_CATALOG[0];
}

export function getStructuralTaskFamily(task: StructuralTask): StructuralTaskFamily {
  return getStructuralTaskEntry(task).family;
}
