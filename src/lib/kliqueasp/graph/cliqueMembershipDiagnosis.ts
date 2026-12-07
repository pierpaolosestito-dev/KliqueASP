export interface CliqueMembershipSupportEdge {
  sourceNodeId: string;
  targetNodeId: string;
  edgeId?: string;
  edgeIdGenerated?: boolean;
}

export interface CliqueMaximumMembershipDiagnosis {
  targetNodeId: string;
  globalMaximumSize: number;
  maximumContainingSize: number;
  sizeGap: number;
  outcome: "excluded-from-maximum" | "included-in-maximum";
  witnessNodeIds: string[];
  supportingEdges: CliqueMembershipSupportEdge[];
}

export interface CliqueMembershipEdgeRecord extends CliqueMembershipSupportEdge {}

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function unorderedPairKey(source: string, target: string): string {
  return source < target
    ? `${source}\u0000${target}`
    : `${target}\u0000${source}`;
}

/** Forces one ASP node into the maximum-clique query used for a membership diagnosis. */
export function buildCliqueRequiredNodeConstraint(nodeIndex: number): string {
  if (!Number.isSafeInteger(nodeIndex) || nodeIndex < 1) {
    throw new Error("The ASP index of the requested node must be a positive integer.");
  }
  return `:- not in(${nodeIndex}).`;
}

/**
 * Validates the optimum returned by the target-constrained ASP query against the
 * candidate domain and the source graph. OPTIMUM FOUND is required: a feasible
 * clique alone cannot justify a why-not conclusion.
 */
export function parseCliqueMaximumMembershipDiagnosis(
  resultInput: unknown,
  options: {
    reverseIndex: Record<number, string>;
    candidateNodeIds: readonly string[];
    edgeRecords: readonly CliqueMembershipEdgeRecord[];
    targetNodeId: string;
    globalMaximumSize: number;
  }
): CliqueMaximumMembershipDiagnosis {
  const result = record(resultInput);
  if (result.Result !== "OPTIMUM FOUND") {
    throw new Error("Clingo did not prove the optimum of the clique containing the selected node.");
  }
  if (!Number.isSafeInteger(options.globalMaximumSize) || options.globalMaximumSize < 1) {
    throw new Error("The global maximum cardinality is not valid.");
  }

  const candidateNodeIds = new Set(options.candidateNodeIds);
  if (!options.targetNodeId || !candidateNodeIds.has(options.targetNodeId)) {
    throw new Error("The selected node does not belong to the query domain.");
  }

  const calls = Array.isArray(result.Call) ? result.Call : [];
  const witnesses = calls.flatMap((call) => {
    const values = record(call).Witnesses;
    return Array.isArray(values) ? values : [];
  });
  if (witnesses.length === 0) {
    throw new Error("Clingo did not return a witness for the constrained clique.");
  }

  const parsedCliques = witnesses.map((witness) => {
    const values = record(witness).Value;
    if (!Array.isArray(values) || values.some((atom) => typeof atom !== "string")) {
      throw new Error("The ASP clique witness has an invalid format.");
    }

    const nodeIndices: number[] = [];
    for (const atom of values as string[]) {
      const match = /^in\((\d+)\)$/.exec(atom);
      if (!match) throw new Error("The ASP witness contains an unexpected atom.");
      nodeIndices.push(Number(match[1]));
    }
    if (nodeIndices.length === 0 || new Set(nodeIndices).size !== nodeIndices.length) {
      throw new Error("The ASP witness does not contain a valid clique.");
    }

    const nodeIds = nodeIndices.map((index) => options.reverseIndex[index]);
    if (nodeIds.some((nodeId) => typeof nodeId !== "string" || !candidateNodeIds.has(nodeId))) {
      throw new Error("The ASP witness contains nodes outside the candidate domain.");
    }
    if (new Set(nodeIds).size !== nodeIds.length || !nodeIds.includes(options.targetNodeId)) {
      throw new Error("The ASP witness does not include exactly the selected node.");
    }
    return [...nodeIds].sort((left, right) => left.localeCompare(right));
  });

  const maximumContainingSize = Math.max(...parsedCliques.map((clique) => clique.length));
  const witnessNodeIds = parsedCliques.find((clique) => clique.length === maximumContainingSize)!;
  const adjacentPairs = new Set(options.edgeRecords.map((edge) =>
    unorderedPairKey(edge.sourceNodeId, edge.targetNodeId)
  ));
  const supportingEdges: CliqueMembershipSupportEdge[] = [];

  for (let left = 0; left < witnessNodeIds.length; left += 1) {
    for (let right = left + 1; right < witnessNodeIds.length; right += 1) {
      const sourceNodeId = witnessNodeIds[left];
      const targetNodeId = witnessNodeIds[right];
      const pairKey = unorderedPairKey(sourceNodeId, targetNodeId);
      if (!adjacentPairs.has(pairKey)) {
        throw new Error("The ASP witness contains a non-adjacent pair in the current graph.");
      }
      const pairEdges = options.edgeRecords
        .filter((edge) => unorderedPairKey(edge.sourceNodeId, edge.targetNodeId) === pairKey)
        .sort((leftEdge, rightEdge) => (leftEdge.edgeId ?? "").localeCompare(rightEdge.edgeId ?? ""));
      const support = pairEdges[0];
      if (!support) throw new Error("The record supporting a clique pair is missing.");
      supportingEdges.push({
        sourceNodeId,
        targetNodeId,
        ...(support.edgeId ? { edgeId: support.edgeId } : {}),
        ...(support.edgeIdGenerated === true ? { edgeIdGenerated: true } : {})
      });
    }
  }

  if (maximumContainingSize > options.globalMaximumSize) {
    throw new Error("The constrained query exceeds the global maximum cardinality; the reference results are inconsistent.");
  }

  return {
    targetNodeId: options.targetNodeId,
    globalMaximumSize: options.globalMaximumSize,
    maximumContainingSize,
    sizeGap: options.globalMaximumSize - maximumContainingSize,
    outcome: maximumContainingSize === options.globalMaximumSize
      ? "included-in-maximum"
      : "excluded-from-maximum",
    witnessNodeIds,
    supportingEdges
  };
}
