import type { ProvenanceScenarioCliqueComparison, ProvenanceScenarioCliqueMembership } from "./provenanceScenarioAnalysis.ts";

export type ScenarioCliquePresenceSummary = {
  /** In every maximum clique of every scenario. */
  presentInAll: number;
  /** In at least one maximum clique, but not in all. */
  presentInSome: number;
  /** Listed (as a candidate) but in no maximum clique. */
  neverSelected: number;
};

export function summarizeScenarioCliquePresence(
  comparison: Pick<ProvenanceScenarioCliqueComparison, "memberships">
): ScenarioCliquePresenceSummary {
  let presentInAll = 0;
  let presentInSome = 0;
  let neverSelected = 0;
  for (const membership of comparison.memberships) {
    if (membership.optimalAnswerSetCount > 0 && membership.stableAcrossEveryOptimalAnswerSet) presentInAll += 1;
    else if (membership.optimalAnswerSetCount > 0) presentInSome += 1;
    else neverSelected += 1;
  }
  return { presentInAll, presentInSome, neverSelected };
}

export type ScenarioCliquePresenceRow = {
  nodeId: string;
  membership: ProvenanceScenarioCliqueMembership;
  /** One cell per scenario, in comparison order: present, absent, or null when the node is not a candidate there. */
  cells: Array<boolean | null>;
};

/**
 * Node × scenario presence in the maximum cliques, most present nodes first
 * (scenarios with presence, then share of maximum cliques, then node ID).
 */
export function buildScenarioCliquePresenceRows(
  comparison: Pick<ProvenanceScenarioCliqueComparison, "memberships" | "scenarios">
): ScenarioCliquePresenceRow[] {
  return comparison.memberships
    .map((membership) => {
      const present = new Set(membership.scenarioIds);
      const candidate = membership.candidateScenarioIds ? new Set(membership.candidateScenarioIds) : null;
      return {
        nodeId: membership.nodeId,
        membership,
        cells: comparison.scenarios.map((scenario) =>
          present.has(scenario.scenarioId) ? true : candidate && !candidate.has(scenario.scenarioId) ? null : false
        )
      };
    })
    .sort((a, b) =>
      b.membership.scenarioSupportCount - a.membership.scenarioSupportCount ||
      b.membership.optimalAnswerSetCount - a.membership.optimalAnswerSetCount ||
      (a.nodeId < b.nodeId ? -1 : a.nodeId > b.nodeId ? 1 : 0)
    );
}
