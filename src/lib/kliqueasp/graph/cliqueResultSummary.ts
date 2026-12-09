/** Smallest group the clique results list: pairs are edges, not cliques. */
export const MIN_LISTED_CLIQUE_SIZE = 3;

export type CliqueNodeParticipation = { nodeId: string; cliqueCount: number };

/**
 * Counts, for each node, how many of the given cliques contain it, and returns the nodes
 * with the highest counts (ties broken by node ID so the order is stable).
 * A clique listed twice is counted twice; duplicate members inside one clique count once.
 */
export function rankNodesByCliqueParticipation(
  cliques: readonly (readonly string[])[],
  limit = 10
): CliqueNodeParticipation[] {
  const counts = new Map<string, number>();
  for (const clique of cliques) {
    if (!Array.isArray(clique)) continue;
    for (const nodeId of new Set(clique)) {
      counts.set(nodeId, (counts.get(nodeId) ?? 0) + 1);
    }
  }
  const ranked = [...counts.entries()]
    .map(([nodeId, cliqueCount]) => ({ nodeId, cliqueCount }))
    .sort((a, b) => b.cliqueCount - a.cliqueCount || (a.nodeId < b.nodeId ? -1 : a.nodeId > b.nodeId ? 1 : 0));
  return limit > 0 ? ranked.slice(0, limit) : ranked;
}

/** Clamps a user-typed minimum size to an integer that is never below the listing threshold. */
export function normalizeCliqueMinimumSize(value: unknown): number {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return MIN_LISTED_CLIQUE_SIZE;
  return Math.max(MIN_LISTED_CLIQUE_SIZE, Math.floor(numeric));
}
