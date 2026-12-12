import type { DirectedKCoreMode, StructuralTask, TypedPathTemporalSemantics } from "./structuralTasks.ts";

export interface StructuralTaskQuestionContext {
  task: StructuralTask;
  parameter: number;
  directedGraph: boolean;
  kCoreMode: DirectedKCoreMode | "";
  pathTemporalSemantics: "static" | TypedPathTemporalSemantics;
  strictTemporalOrder: boolean;
}

/** Returns a concise graph-theoretic question that matches the selected structural query. */
export function getStructuralTaskQuestion(context: StructuralTaskQuestionContext): string {
  const { task, parameter, directedGraph, kCoreMode } = context;
  switch (task) {
    case "kPlex":
      return `What is the largest s-plex at threshold s=${parameter}?`;
    case "maximalKPlex":
      return `Which s-plexes at threshold s=${parameter} cannot be extended by adding other nodes?`;
    case "kCore": {
      const directedDegree = kCoreMode === "in"
        ? " counting predecessors"
        : kCoreMode === "out"
          ? " counting successors"
          : kCoreMode === "mutual"
            ? " counting mutual neighbors"
            : " according to the selected degree mode";
      return `Which nodes remain in the k-core at threshold k=${parameter}${directedGraph ? directedDegree : ""}?`;
    }
    case "components":
      return "What are the maximal connected components in the undirected projection?";
    case "weakComponents":
      return "Which nodes remain connected when edge direction is ignored?";
    case "strongComponents":
      return "Which nodes are mutually reachable following edge direction?";
    case "path":
      return `What is the shortest path between the two terminals within ${parameter} edges?`;
    case "typedPath": {
      const temporalCondition = context.pathTemporalSemantics === "coValid"
        ? " and with all edges valid at the same instant"
        : context.pathTemporalSemantics === "orderedByStart"
          ? ` and with validity starts ${context.strictTemporalOrder ? "strictly increasing" : "non-decreasing"}`
          : "";
      return `Is there a simple path between the two terminals that follows the selected type sequence${temporalCondition}?`;
    }
    case "dominatingSet":
      return "What is the smallest set of candidates that covers all target nodes?";
    case "minimumNodeSeparator":
      return "What is the smallest number of removable nodes that separates the two terminals?";
    case "minimumCostNodeSeparator":
      return "Which set of removable nodes separates the terminals at the lowest total cost?";
    case "minimumEdgeSeparator":
      return "What is the cut with the fewest edges that separates the terminals?";
    case "minimumCostEdgeSeparator":
      return "Which cut separates the terminals at the lowest total cost?";
    case "communities":
      return "Which partition maximizes modularity while respecting the configured bounds and constraints?";
  }
}
