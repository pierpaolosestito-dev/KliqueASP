import type { TypedMotifNearMatch } from "./motifTask";
import type { ProvenanceMotifScenarioComparison } from "./motifScenarioAnalysis";

/** Pure figures behind the motif charts: near-match role coverage and instances per scenario. */

export interface MotifBarItem {
  id: string;
  label: string;
  value: number;
  valueLabel: string;
  title: string;
  emphasis?: boolean;
}

/**
 * One meter per closest configuration: roles assigned out of the roles of the motif.
 * The id is the index of the configuration in the list, so a selected bar maps back to it.
 */
export function buildNearMatchCoverageItems(
  nearMatches: readonly Pick<TypedMotifNearMatch, "label" | "roles" | "missingPatterns">[],
  totalRoles: number
): MotifBarItem[] {
  const total = Math.max(0, totalRoles);
  return nearMatches.map((nearMatch, index) => {
    const assigned = Object.keys(nearMatch.roles).length;
    const missing = nearMatch.missingPatterns.length;
    return {
      id: String(index),
      label: `${index + 1}. ${nearMatch.label}`,
      value: assigned,
      valueLabel: `${assigned}/${total}`,
      title: `${nearMatch.label}: ${assigned} of ${total} roles assigned · ${missing} missing ${missing === 1 ? "relationship" : "relationships"}`,
      emphasis: total > 0 && assigned === total
    };
  });
}

/** One bar per scenario: distinct role assignments realizing the motif; the largest count is emphasized. */
export function buildMotifScenarioInstanceItems(
  comparison: Pick<ProvenanceMotifScenarioComparison, "scenarios">
): MotifBarItem[] {
  const maximum = Math.max(0, ...comparison.scenarios.map((scenario) => scenario.distinctRoleAssignments));
  return comparison.scenarios.map((scenario) => {
    const count = scenario.distinctRoleAssignments;
    return {
      id: scenario.scenarioId,
      label: scenario.scenarioLabel,
      value: count,
      valueLabel: new Intl.NumberFormat("en-US").format(count),
      title: `${scenario.scenarioLabel}: ${count} ${count === 1 ? "assignment" : "assignments"} · ${scenario.nodesCount} nodes · ${scenario.linksCount} ${scenario.linksCount === 1 ? "edge" : "edges"}`,
      emphasis: maximum > 0 && count === maximum
    };
  });
}

/** Share (0–1) of the scenarios in which a role assignment is present. */
export function scenarioPresenceShare(scenariosPresent: number, totalScenarios: number): number {
  if (!(totalScenarios > 0)) return 0;
  return Math.min(1, Math.max(0, scenariosPresent / totalScenarios));
}
