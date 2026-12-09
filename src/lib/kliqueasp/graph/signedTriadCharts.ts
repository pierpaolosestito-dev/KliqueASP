import type { SignedTriadResult } from "./signedTriadTask";
import type {
  SignedTriadScenarioComparison,
  SignedTriadScenarioMembership,
  SignedTriadScenarioStability
} from "./signedTriadScenarioAnalysis";

/**
 * Pure figures behind the signed-triad charts: triads by sign configuration, the balanced share
 * per scenario and the three stability groups of a scenario comparison.
 */

export type SignedTriadTypeId = "ppp" | "pnn" | "ppn" | "nnn";

export interface SignedTriadTypeCount {
  id: SignedTriadTypeId;
  /** Signs of the three ties, positive first: "+++", "+−−", "++−", "−−−". */
  signs: string;
  negativeDyadCount: 0 | 1 | 2 | 3;
  balanced: boolean;
  count: number;
}

/** Balanced configurations first (even number of negative ties), then the unbalanced ones. */
export const SIGNED_TRIAD_TYPES: ReadonlyArray<Omit<SignedTriadTypeCount, "count">> = [
  { id: "ppp", signs: "+++", negativeDyadCount: 0, balanced: true },
  { id: "pnn", signs: "+−−", negativeDyadCount: 2, balanced: true },
  { id: "ppn", signs: "++−", negativeDyadCount: 1, balanced: false },
  { id: "nnn", signs: "−−−", negativeDyadCount: 3, balanced: false }
];

export function signedTriadTypeId(negativeDyadCount: number): SignedTriadTypeId | undefined {
  return SIGNED_TRIAD_TYPES.find((type) => type.negativeDyadCount === negativeDyadCount)?.id;
}

export function signedTriadSigns(negativeDyadCount: number): string {
  return SIGNED_TRIAD_TYPES.find((type) => type.negativeDyadCount === negativeDyadCount)?.signs ?? "";
}

/** Counts the triads of each sign configuration (0–3 negative ties); every type is returned, even when empty. */
export function countSignedTriadsByType(
  results: readonly Pick<SignedTriadResult, "negativeDyadCount">[]
): SignedTriadTypeCount[] {
  const counts = new Map<number, number>();
  for (const triad of results) {
    counts.set(triad.negativeDyadCount, (counts.get(triad.negativeDyadCount) ?? 0) + 1);
  }
  return SIGNED_TRIAD_TYPES.map((type) => ({ ...type, count: counts.get(type.negativeDyadCount) ?? 0 }));
}

export interface SignedTriadStabilityGroups {
  stableBalanced: number;
  stableUnbalanced: number;
  /** Every triad whose balance or classifiability changes across scenarios. */
  variable: number;
  byStability: Record<SignedTriadScenarioStability, number>;
}

export function groupSignedTriadStability(
  memberships: readonly Pick<SignedTriadScenarioMembership, "stability">[]
): SignedTriadStabilityGroups {
  const byStability: Record<SignedTriadScenarioStability, number> = {
    "stable-balanced": 0,
    "stable-unbalanced": 0,
    "balance-varies": 0,
    "classification-varies": 0,
    "balance-and-classification-vary": 0
  };
  for (const membership of memberships) byStability[membership.stability] += 1;
  return {
    stableBalanced: byStability["stable-balanced"],
    stableUnbalanced: byStability["stable-unbalanced"],
    variable: byStability["balance-varies"] + byStability["classification-varies"] + byStability["balance-and-classification-vary"],
    byStability
  };
}

export interface SignedTriadScenarioBalanceItem {
  id: string;
  label: string;
  /** Balanced share in percent (0–100); 0 when the scenario classifies no triad. */
  value: number;
  valueLabel: string;
  title: string;
}

function percentLabel(share: number): string {
  return `${new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(share * 100)}%`;
}

/** One bar per scenario: share of its classified triads that are balanced. */
export function buildSignedTriadScenarioBalanceItems(
  comparison: Pick<SignedTriadScenarioComparison, "scenarios">
): SignedTriadScenarioBalanceItem[] {
  return comparison.scenarios.map((scenario) => {
    const share = scenario.balancedShare;
    const valueLabel = share === null ? "n/a" : percentLabel(share);
    return {
      id: scenario.scenarioId,
      label: scenario.scenarioLabel,
      value: share === null ? 0 : share * 100,
      valueLabel,
      title: share === null
        ? `${scenario.scenarioLabel}: no classified triads`
        : `${scenario.scenarioLabel}: ${scenario.balancedTriads} balanced of ${scenario.classifiedTriads} triads (${valueLabel})`
    };
  });
}
