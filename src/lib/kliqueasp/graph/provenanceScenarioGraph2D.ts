import type {
  ProvenanceScenarioCliqueComparison,
  ProvenanceScenarioCliqueMembership,
  ProvenanceScenarioComponentComparison,
  ProvenanceScenarioComponentMembership,
  ProvenanceScenarioDominatingSetComparison,
  ProvenanceScenarioDominatingSetMembership,
  ProvenanceScenarioKCoreComparison,
  ProvenanceScenarioKCoreMembership,
  ProvenanceScenarioKPlexComparison,
  ProvenanceScenarioKPlexMembership
} from "./provenanceScenarioAnalysis.ts";

export type ProvenanceScenarioCliqueMembershipGraph2DOverlay = {
  nodeIds: string[];
  nodeAnnotations: Record<string, string>;
  resultLabel: string;
  completionLabel: string;
};

/** Describes a selected scenario-membership row without presenting it as a clique witness. */
export function buildProvenanceScenarioCliqueMembershipGraph2DOverlay(
  membership: ProvenanceScenarioCliqueMembership,
  comparison: Pick<ProvenanceScenarioCliqueComparison, "scenarioCount" | "totalOptimalAnswerSetCount">
): ProvenanceScenarioCliqueMembershipGraph2DOverlay {
  const optimumParticipation = comparison.totalOptimalAnswerSetCount > 0
    ? `${membership.optimalAnswerSetCount}/${comparison.totalOptimalAnswerSetCount} maximum cliques`
    : "no maximum clique computed";
  const annotation = [
    `${membership.scenarioSupportCount}/${comparison.scenarioCount} scenarios`,
    optimumParticipation,
    comparison.totalOptimalAnswerSetCount > 0
      ? membership.stableAcrossEveryOptimalAnswerSet
        ? "present in all maximum cliques"
        : membership.optimalAnswerSetCount > 0
          ? "present in only some maximum cliques"
          : "never present in a maximum clique"
      : ""
  ].filter(Boolean).join(" · ");

  return {
    nodeIds: [membership.nodeId],
    nodeAnnotations: { [membership.nodeId]: annotation },
    resultLabel: "Node presence in maximum cliques across scenarios",
    completionLabel: `Complete enumeration · ${comparison.totalOptimalAnswerSetCount} maximum cliques in ${comparison.scenarioCount} scenarios`
  };
}

export type ProvenanceScenarioStructuralMembershipSelection =
  | {
      kind: "kCore";
      membership: ProvenanceScenarioKCoreMembership;
      comparison: ProvenanceScenarioKCoreComparison;
    }
  | {
      kind: "kPlex";
      membership: ProvenanceScenarioKPlexMembership;
      comparison: ProvenanceScenarioKPlexComparison;
    }
  | {
      kind: "component";
      membership: ProvenanceScenarioComponentMembership;
      comparison: ProvenanceScenarioComponentComparison;
    }
  | {
      kind: "dominatingSet";
      membership: ProvenanceScenarioDominatingSetMembership;
      comparison: ProvenanceScenarioDominatingSetComparison;
    };

/** Adds the selected row's counts to its node without turning aggregate support into a group witness. */
export function buildProvenanceScenarioStructuralMembershipGraph2DAnnotation(
  selection: ProvenanceScenarioStructuralMembershipSelection
): ProvenanceScenarioCliqueMembershipGraph2DOverlay {
  let annotation: string;
  let resultLabel: string;
  let completionLabel: string;
  if (selection.kind === "kCore") {
    const { membership, comparison } = selection;
    annotation = `k-core in ${membership.scenarioSupportCount}/${comparison.scenarioCount} scenarios · candidate in ${membership.candidateScenarioSupportCount}/${comparison.scenarioCount}`;
    resultLabel = `Node presence in the k-core k=${comparison.k} across scenarios`;
    completionLabel = `Complete comparison · ${comparison.scenarioCount} scenarios`;
  } else if (selection.kind === "kPlex") {
    const { membership, comparison } = selection;
    const optima = comparison.totalOptimalAnswerSetCount > 0
      ? `${membership.optimalAnswerSetCount}/${comparison.totalOptimalAnswerSetCount} maximal s-plexes`
      : "no maximal s-plex computed";
    annotation = `${optima} · present in ${membership.scenarioSupportCount}/${comparison.scenarioCount} scenarios`;
    resultLabel = `Node presence in maximal s-plexes s=${comparison.s} across scenarios`;
    completionLabel = `Complete enumeration · ${comparison.totalOptimalAnswerSetCount} maximal s-plexes s=${comparison.s} in ${comparison.scenarioCount} scenarios`;
  } else if (selection.kind === "component") {
    const { membership, comparison } = selection;
    const relation = membership.comparableScenarioCount > 0
      ? `same component in ${membership.sameComponentScenarioCount}/${membership.comparableScenarioCount} comparable scenarios`
      : "no comparable scenario";
    annotation = `${relation} · reference ${comparison.targetNodeId} · candidate in ${membership.candidateScenarioCount}/${comparison.scenarioCount}`;
    const componentType = comparison.task === "components"
      ? "undirected connected"
      : comparison.task === "weakComponents"
        ? "weakly connected"
        : "strongly connected";
    resultLabel = `${componentType} component relation with reference ${comparison.targetNodeId} across scenarios`;
    completionLabel = `Complete comparison · ${comparison.scenarioCount} scenarios`;
  } else {
    const { membership, comparison } = selection;
    const coverageCount = membership.totalComparableMinimumSetCount > 0
      ? `${membership.selectedMinimumSetCount}/${membership.totalComparableMinimumSetCount} minimum covers`
      : "no minimum cover computed";
    annotation = `${coverageCount} · candidate in ${membership.candidateScenarioCount}/${comparison.scenarioCount} scenarios`;
    const candidateGroup = comparison.candidateGroup.trim() || "all nodes";
    const targetGroup = comparison.targetGroup.trim() || "all nodes";
    resultLabel = `Node selection in minimum covers across scenarios · candidates ${candidateGroup} · targets ${targetGroup}`;
    completionLabel = `Complete comparison · ${comparison.scenarioCount} scenarios · ${comparison.totalMinimumSetCount} minimum covers`;
  }

  return {
    nodeIds: [selection.membership.nodeId],
    nodeAnnotations: { [selection.membership.nodeId]: annotation },
    resultLabel,
    completionLabel
  };
}
