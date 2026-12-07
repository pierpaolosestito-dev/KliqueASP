import { resolveCliqueMode } from "./graphTaskContracts.ts";

/** User-facing label for the configured clique enumeration task. */
export function getCliqueTaskLabel(mode: unknown): string {
  switch (resolveCliqueMode(mode)) {
    case "all":
      return "All cliques";
    case "maximum":
      return "Maximum-size clique";
    case "maximal":
    default:
      return "Maximal cliques";
  }
}

/** Concise graph-theoretic question answered by the configured clique task. */
export function getCliqueTaskQuestion(mode: unknown): string {
  switch (resolveCliqueMode(mode)) {
    case "all":
      return "Which subsets of nodes form a clique, including sub-cliques?";
    case "maximum":
      return "What is the maximum size and which cliques reach it?";
    case "maximal":
    default:
      return "Which cliques cannot be extended by adding other nodes?";
  }
}
