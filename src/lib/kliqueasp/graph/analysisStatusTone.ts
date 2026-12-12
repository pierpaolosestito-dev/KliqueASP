export type AnalysisStatusTone = "success" | "caution" | "error" | "neutral";

/** Adds a visual cue to the existing text label; the label remains the source of meaning. */
export function getAnalysisStatusTone(label: string): AnalysisStatusTone {
  const text = label.trim().toLocaleLowerCase("en-US");
  if (!text) return "neutral";

  if (/\b(error|not available|unavailable|analysis not run|result not available|optimum proof not verified)\b/.test(text)) {
    return "error";
  }

  if (/infeasib|no feasible solution|compute limit reached|computation (?:interrupted|stopped)|incomplete enumeration|enumeration completeness not verified|comparison completeness not verified|computation not completed|not verified/.test(text)) {
    return "caution";
  }

  if (/optimum proven|cost optimum proven|lexicographic optimum proven|complete enumeration|complete count|complete partition|shortest path proven|typed constraints satisfied|k-core computed|complete comparison|minimum cost proven|minimum cost verified|relation already verified|maximal s-plex certified|no change needed/.test(text)) {
    return "success";
  }

  return "neutral";
}
