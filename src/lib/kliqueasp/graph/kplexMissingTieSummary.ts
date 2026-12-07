/** Describes the per-node non-adjacency bound for an s-plex in user-facing Italian. */
export function describeKPlexMissingTieAllowance(s: number): string {
  if (!Number.isSafeInteger(s) || s < 1) {
    throw new RangeError("The k-plex parameter s must be a positive integer.");
  }

  const missingTieLimit = s - 1;
  if (missingTieLimit === 0) {
    return "Every member must be adjacent to all the others.";
  }

  const noun = missingTieLimit === 1 ? "other non-adjacent member" : "other non-adjacent members";
  return `Each member may have at most ${missingTieLimit} ${noun}.`;
}
