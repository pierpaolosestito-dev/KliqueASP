export interface MotifPanelHeadingOptions {
  activeAnalysisKind: string;
  hasMotifTemplates: boolean;
  signedTriadsEnabled: boolean;
  contextualCliqueConfigured: boolean;
}

export function getMotifPanelHeading({
  activeAnalysisKind,
  hasMotifTemplates,
  signedTriadsEnabled,
  contextualCliqueConfigured
}: MotifPanelHeadingOptions): string {
  if (activeAnalysisKind === "contextualClique") return "Contextual clique";
  if (activeAnalysisKind === "signedTriads" || activeAnalysisKind === "signedTriadScenarioComparison") {
    return "Signed triads";
  }
  if (["typedMotif", "motifScenarioComparison", "motifCount", "motifNearMatch", "motifCounterfactual"].includes(activeAnalysisKind)) {
    return "Relational motifs";
  }

  if (hasMotifTemplates) return signedTriadsEnabled ? "Motifs and triads" : "Relational motifs";
  if (signedTriadsEnabled && !contextualCliqueConfigured) return "Signed triads";
  if (contextualCliqueConfigured && !signedTriadsEnabled) return "Contextual clique";
  return "Relational analyses";
}
