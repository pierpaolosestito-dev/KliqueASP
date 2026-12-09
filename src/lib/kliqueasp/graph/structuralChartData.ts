/**
 * Pure computations behind the charts of the structural analysis panel.
 * Each function turns an analysis result into the rows of one chart; no rendering here.
 */

export interface CoreNumberLevel {
  /** Core number shared by the nodes of this level. */
  coreNumber: number;
  /** Nodes whose core number is exactly `coreNumber`. */
  nodeIds: string[];
  /** Size of the `coreNumber`-core, i.e. nodes with core number at least `coreNumber`. */
  coreSize: number;
}

/** Groups nodes by core number (ascending) and records the size of each c-core. */
export function summarizeCoreNumberLevels(coreNumbers: Record<string, number> | null | undefined): CoreNumberLevel[] {
  const byLevel = new Map<number, string[]>();
  for (const [nodeId, coreNumber] of Object.entries(coreNumbers ?? {})) {
    if (!Number.isFinite(coreNumber)) continue;
    const nodes = byLevel.get(coreNumber);
    if (nodes) nodes.push(nodeId);
    else byLevel.set(coreNumber, [nodeId]);
  }
  const levels = [...byLevel.entries()]
    .sort((left, right) => left[0] - right[0])
    .map(([coreNumber, nodeIds]) => ({ coreNumber, nodeIds, coreSize: 0 }));
  let cumulative = 0;
  for (let index = levels.length - 1; index >= 0; index -= 1) {
    cumulative += levels[index].nodeIds.length;
    levels[index].coreSize = cumulative;
  }
  return levels;
}

/** Nodes of the c-core: every node whose core number is at least `threshold`. */
export function getNodeIdsAtCoreThreshold(coreNumbers: Record<string, number> | null | undefined, threshold: number): string[] {
  return Object.entries(coreNumbers ?? {})
    .filter(([, coreNumber]) => coreNumber >= threshold)
    .map(([nodeId]) => nodeId);
}

export const OTHER_COMPONENTS_ID = "other";

export interface ComponentSizeBar {
  id: string;
  /** Index of the component in the result list, or null for the aggregated "Other" bar. */
  componentIndex: number | null;
  size: number;
  /** Number of components aggregated in this bar (1, or more for "Other"). */
  componentCount: number;
}

/** Components ordered by size (largest first, ties by result order), top `limit` plus one "Other" bar. */
export function summarizeComponentSizes(components: string[][], limit = 10): ComponentSizeBar[] {
  const ranked = components
    .map((component, componentIndex) => ({ componentIndex, size: component.length }))
    .sort((left, right) => right.size - left.size || left.componentIndex - right.componentIndex);
  const safeLimit = Math.max(1, Math.floor(limit));
  const top: ComponentSizeBar[] = ranked.slice(0, safeLimit).map((item) => ({
    id: String(item.componentIndex),
    componentIndex: item.componentIndex,
    size: item.size,
    componentCount: 1
  }));
  const rest = ranked.slice(safeLimit);
  if (rest.length > 0) {
    top.push({
      id: OTHER_COMPONENTS_ID,
      componentIndex: null,
      size: rest.reduce((sum, item) => sum + item.size, 0),
      componentCount: rest.length
    });
  }
  return top;
}

/**
 * Denominator turning the exact integer modularity objective into Qγ: 4·M²·q, where M is the
 * total edge count (or scaled total weight) and q the denominator of the resolution γ = p/q.
 */
export function modularityScaleDenominator(totalMeasure: number | null | undefined, resolutionDenominator: number | null | undefined): number | null {
  const measure = Number(totalMeasure);
  const denominator = Number(resolutionDenominator);
  if (!Number.isFinite(measure) || measure <= 0 || !Number.isFinite(denominator) || denominator <= 0) return null;
  return 4 * measure * measure * denominator;
}

/** Converts an exact integer modularity objective to the decimal Qγ scale, or null when undefined. */
export function scaledModularityToDecimal(
  scaledValue: number | string | null | undefined,
  denominator: number | string | null | undefined
): number | null {
  if (scaledValue === null || scaledValue === undefined || denominator === null || denominator === undefined) return null;
  const value = Number(scaledValue);
  const scale = Number(denominator);
  if (!Number.isFinite(value) || !Number.isFinite(scale) || scale === 0) return null;
  return value / scale;
}

export interface CommunityContributionShare {
  communityIndex: number;
  communityId: string;
  size: number;
  /** Contribution to Qγ on the decimal scale (can be negative). */
  contribution: number;
}

/**
 * Each community's contribution to Qγ, in community order. Requires the per-community
 * certificate; returns [] when it was not computed or the scale is undefined.
 */
export function summarizeCommunityContributions(
  partition: { communities: string[][]; communityContributions?: Array<{ communityId: string; scaledContribution: number }> },
  totalMeasure: number | null | undefined,
  resolutionDenominator: number | null | undefined
): CommunityContributionShare[] {
  const denominator = modularityScaleDenominator(totalMeasure, resolutionDenominator);
  if (denominator === null || !partition.communityContributions) return [];
  const shares: CommunityContributionShare[] = [];
  partition.communities.forEach((community, communityIndex) => {
    const contribution = partition.communityContributions?.find((item) => community.includes(item.communityId));
    if (!contribution) return;
    shares.push({
      communityIndex,
      communityId: contribution.communityId,
      size: community.length,
      contribution: contribution.scaledContribution / denominator
    });
  });
  return shares;
}

export interface ReachabilityLayer {
  depth: number;
  nodeIds: string[];
}

/** Rows "nodes reachable within d steps" of a minimality or no-route certificate, by depth. */
export function summarizeReachabilityLayers(layers: Array<{ depth?: number; step?: number; nodeIds: string[] }>): Array<{ depth: number; count: number }> {
  return layers
    .map((layer) => ({ depth: Number(layer.depth ?? layer.step ?? 0), count: layer.nodeIds.length }))
    .sort((left, right) => left.depth - right.depth);
}

/** Number of distinct targets covered by each selected node of a dominating set (largest first). */
export function summarizeDominatingCoverageByNode(
  coverage: Array<{ targetNodeId: string; coveringNodeId: string }>
): Array<{ nodeId: string; targetCount: number }> {
  const targetsByNode = new Map<string, Set<string>>();
  for (const item of coverage) {
    const targets = targetsByNode.get(item.coveringNodeId) ?? new Set<string>();
    targets.add(item.targetNodeId);
    targetsByNode.set(item.coveringNodeId, targets);
  }
  return [...targetsByNode.entries()]
    .map(([nodeId, targets]) => ({ nodeId, targetCount: targets.size }))
    .sort((left, right) => right.targetCount - left.targetCount || left.nodeId.localeCompare(right.nodeId));
}

/** Distinct targets covered by a solution (each target once, even when covered several times). */
export function countCoveredTargets(coverage: Array<{ targetNodeId: string }>): number {
  return new Set(coverage.map((item) => item.targetNodeId)).size;
}

/** Share of optimal partitions in which each node shares the reference node's community (highest first). */
export function summarizeCoassignmentShares(
  entries: Array<{ nodeId: string; sameCommunityOptima: number; totalOptima: number }>
): Array<{ nodeId: string; together: number; total: number; share: number }> {
  return entries
    .map((entry) => ({
      nodeId: entry.nodeId,
      together: entry.sameCommunityOptima,
      total: entry.totalOptima,
      share: entry.totalOptima > 0 ? entry.sameCommunityOptima / entry.totalOptima : 0
    }))
    .sort((left, right) => right.share - left.share || left.nodeId.localeCompare(right.nodeId));
}

/**
 * Removal cost of each element of a separator (largest first). Returns null when any element has no
 * known positive cost, so the chart is never drawn from partial data.
 */
export function summarizeSeparatorCosts(
  removedIds: string[],
  costById: Record<string, number> | null | undefined
): Array<{ id: string; cost: number }> | null {
  if (removedIds.length === 0 || !costById) return null;
  const rows: Array<{ id: string; cost: number }> = [];
  for (const id of removedIds) {
    const cost = Object.prototype.hasOwnProperty.call(costById, id) ? Number(costById[id]) : Number.NaN;
    if (!Number.isFinite(cost) || cost < 0) return null;
    rows.push({ id, cost });
  }
  return rows.sort((left, right) => right.cost - left.cost || left.id.localeCompare(right.id));
}

/** Order-independent key of a result set (node or edge identifiers). */
export function nodeSetSignature(ids: string[]): string {
  return [...ids].sort().join("\u0000");
}
