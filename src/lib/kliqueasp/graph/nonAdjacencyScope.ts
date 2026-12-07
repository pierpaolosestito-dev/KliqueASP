/** Clarifies that a non-edge belongs to the analyzed projection, not necessarily to the real-world relation. */
export function describeNonAdjacencyScope(): string {
  return "With incomplete data, a pair without an edge may indicate an undocumented relation.";
}
