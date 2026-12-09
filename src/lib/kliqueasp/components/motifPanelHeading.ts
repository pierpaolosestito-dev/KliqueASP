export interface MotifPanelHeadingOptions {
  /** Kept for callers that pass the latest analysis; the title does not depend on it. */
  activeAnalysisKind?: string;
  hasMotifTemplates: boolean;
  signedTriadsEnabled: boolean;
  contextualCliqueConfigured: boolean;
}

/**
 * Title of the relational-analysis panel. It depends only on the analyses the configuration
 * enables, so the Analysis menu entry and the panel it opens carry the same name; each
 * analysis inside the panel has its own section heading.
 */
export function getMotifPanelHeading({
  hasMotifTemplates,
  signedTriadsEnabled,
  contextualCliqueConfigured
}: MotifPanelHeadingOptions): string {
  const parts = [
    hasMotifTemplates ? "motifs" : "",
    signedTriadsEnabled ? "signed triads" : "",
    contextualCliqueConfigured ? "contextual cliques" : ""
  ].filter(Boolean);

  if (parts.length === 0) return "Relational analyses";
  if (parts.length === 1) {
    if (hasMotifTemplates) return "Relational motifs";
    return signedTriadsEnabled ? "Signed triads" : "Contextual clique";
  }
  const sentence = parts.length === 2
    ? `${parts[0]} and ${parts[1]}`
    : `${parts[0]}, ${parts[1]} and ${parts[2]}`;
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}
