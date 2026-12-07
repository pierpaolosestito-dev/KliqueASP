import type { Graph2DAnalysisSummary } from "./graph2dExport.ts";
import type { StructuralTask } from "./structuralTasks.ts";

export type Graph2DAnalysisPanel = "clique" | "structural" | "integrity" | "motif" | "provenance" | null;

export type Graph2DAnalysisErrors = Partial<Record<
  | "clique"
  | "structural"
  | "integrity"
  | "integrityRepair"
  | "motif"
  | "motifCount"
  | "motifCounterfactual"
  | "motifNearMatch"
  | "motifScenarioComparison"
  | "signedTriads"
  | "signedTriadScenarioComparison"
  | "contextualClique"
  | "provenanceClique"
  | "provenanceKCore"
  | "provenanceKPlex"
  | "provenanceComponent"
  | "provenanceDominatingSet",
  string
>>;

export type Graph2DPanelSummary = {
  resultLabel: string;
  completionLabel?: string;
  kind?: "aggregate" | "collection";
};

export type Graph2DPanelSummaryCandidates = {
  panel: Graph2DAnalysisPanel;
  incomplete?: Graph2DPanelSummary | null;
  overlay?: Graph2DPanelSummary | null;
  aggregate?: Graph2DPanelSummary | null;
  clique?: Graph2DPanelSummary | null;
  structural?: Graph2DPanelSummary | null;
  hasHighlightedElements?: boolean;
};

/** Selects only the result belonging to the visible analysis panel. */
export function selectGraph2DPanelSummary(candidates: Graph2DPanelSummaryCandidates): Graph2DPanelSummary {
  const activeSummary = candidates.incomplete ?? candidates.overlay ?? candidates.aggregate ??
    (candidates.panel === "clique" ? candidates.clique : null) ??
    (candidates.panel === "structural" ? candidates.structural : null);
  if (activeSummary?.resultLabel.trim()) {
    return {
      resultLabel: activeSummary.resultLabel,
      completionLabel: activeSummary.completionLabel ?? "",
      ...(activeSummary.kind ? { kind: activeSummary.kind } : {})
    };
  }
  return {
    resultLabel: candidates.hasHighlightedElements ? "Selected result highlighted" : "Current projection",
    completionLabel: ""
  };
}

/** Selects the error belonging to the visible analysis, excluding stale errors from other panels. */
export function getGraph2DActiveAnalysisError(
  panel: Graph2DAnalysisPanel,
  analysisKind: string,
  errors: Graph2DAnalysisErrors
): string {
  let errorKey: keyof Graph2DAnalysisErrors | undefined;
  if (panel === "clique") errorKey = "clique";
  else if (panel === "integrity") errorKey = analysisKind === "integrityRepair" ? "integrityRepair" : "integrity";
  else if (panel === "provenance") errorKey = "provenanceClique";
  else if (panel === "structural") {
    errorKey = analysisKind === "provenanceKCore" ? "provenanceKCore"
      : analysisKind === "provenanceKPlex" ? "provenanceKPlex"
        : analysisKind === "provenanceComponent" ? "provenanceComponent"
          : analysisKind === "provenanceDominatingSet" ? "provenanceDominatingSet"
            : "structural";
  } else if (panel === "motif") {
    errorKey = analysisKind === "motifCount" ? "motifCount"
      : analysisKind === "motifCounterfactual" ? "motifCounterfactual"
        : analysisKind === "motifNearMatch" ? "motifNearMatch"
          : analysisKind === "motifScenarioComparison" ? "motifScenarioComparison"
            : analysisKind === "signedTriads" ? "signedTriads"
              : analysisKind === "signedTriadScenarioComparison" ? "signedTriadScenarioComparison"
            : analysisKind === "contextualClique" ? "contextualClique"
              : "motif";
  }
  const error = errorKey ? errors[errorKey] : "";
  return typeof error === "string" ? error : "";
}

/** Labels a failed or incomplete query without treating its partial models as witnesses. */
export function buildGraph2DIncompleteAnalysisSummary(
  errorMessage: unknown,
  provedInfeasibility = false
): Graph2DAnalysisSummary | null {
  if (provedInfeasibility) return null;
  if (typeof errorMessage !== "string" || !errorMessage.trim()) return null;
  const interrupted = /cancell?ed|aborted|interrupted/i.test(errorMessage);
  const limitReached = /timeout|time limit exceeded|maximum time|overall limit|overall budget|budget.{0,20}exhausted/i.test(errorMessage);
  const solverDidNotComplete = /enumerat|optim|solver|clingo|worker|certif|partial|did not complete|does not confirm/i.test(errorMessage);
  const engineUnavailable = /compute engine is not available|worker.{0,30}clingo.{0,30}(?:is )?(?:not available|unavailable)|clingo.{0,30}worker.{0,30}(?:is )?(?:not available|unavailable)/i.test(errorMessage);
  const prerequisiteMissing = /requires|prerequisit|mapping|schemaversion|contains no nodes|no asp facts were generated|select|configure|mapped|missing|absent|(?:group|domain|projection|set).{0,40}empty/i.test(errorMessage);
  const executionError = /\berror\b|exception|failed|failure/i.test(errorMessage);
  const contextOnlySuffix = ` · only the context graph is shown`;
  const summary: Graph2DAnalysisSummary = {
    resultLabel: "Result not available",
    completionLabel: "Computation not completed · only the context graph is shown"
  };
  if (limitReached) summary.completionLabel = `Compute limit reached${contextOnlySuffix}`;
  else if (interrupted) summary.completionLabel = `Computation interrupted${contextOnlySuffix}`;
  else if (engineUnavailable) summary.completionLabel = `Compute engine not available${contextOnlySuffix}`;
  else if (prerequisiteMissing) summary.completionLabel = `Analysis not run${contextOnlySuffix}`;
  else if (executionError) summary.completionLabel = `Error during computation${contextOnlySuffix}`;
  else if (!solverDidNotComplete) summary.completionLabel = `Error during computation${contextOnlySuffix}`;
  else if (solverDidNotComplete) summary.completionLabel = `Computation not completed${contextOnlySuffix}`;
  return summary;
}

/** Labels a solver-proved infeasible query without implying that it was skipped. */
export function buildGraph2DInfeasibleAnalysisSummary(
  analysisLabel: string,
  reason: string
): Graph2DAnalysisSummary {
  const label = analysisLabel.trim();
  const explanation = reason.trim();
  if (!label || !explanation) throw new TypeError("An infeasible analysis must declare its task and reason.");
  return {
    resultLabel: `${label} · no feasible solution · context graph only`,
    completionLabel: `Infeasibility proven · ${explanation}`
  };
}

/** Labels the temporal walk shown to explain why no simple typed path exists. */
export function buildGraph2DTemporalNoRouteDiagnosticSummary(
  goalReachableAsWalk: boolean
): Graph2DAnalysisSummary {
  return {
    resultLabel: "Temporal path diagnosis",
    completionLabel: goalReachableAsWalk
      ? "No feasible simple path · the goal is reachable only by revisiting visited nodes"
      : "No feasible simple path · the longest prefix does not reach the goal"
  };
}

/** Reports the correct proof state for optimization tasks that can be infeasible. */
export function buildGraph2DOptimizationCompletionLabel(options: {
  optimizationProven: boolean;
  hasSolution: boolean;
  enumerateAllOptima: boolean;
  allOptimaEnumerationComplete?: boolean;
}): string {
  if (!options.optimizationProven) return "Optimum proof not verified";
  if (!options.hasSolution) return "Infeasibility proven · no feasible solution";
  if (!options.enumerateAllOptima) return "Optimum proven · one optimal solution shown";
  return options.allOptimaEnumerationComplete === true
    ? "Optimum proven · complete enumeration of the optima"
    : "Optimum proven · completeness of the enumeration not verified";
}

/** Describes what a structural task proved without confusing one witness with full enumeration. */
export function buildGraph2DStructuralCompletionLabel(options: {
  task: StructuralTask;
  resultStatus?: string;
  completeModelEnumeration: boolean;
  maximumKPlexSearchComplete?: boolean;
  hasSolution: boolean;
  enumerateAllOptima: boolean;
  enumerateAllMaximalKPlex?: boolean;
}): string | undefined {
  if (options.resultStatus !== "SATISFIABLE" && options.resultStatus !== "OPTIMUM FOUND") return undefined;
  if (!options.hasSolution) return undefined;
  if (options.task === "components" || options.task === "weakComponents" || options.task === "strongComponents") {
    return "Complete partition · all components";
  }
  if (options.resultStatus === "SATISFIABLE" && options.task === "path") {
    return "Shortest path proven · one witness shown";
  }
  if (options.resultStatus === "SATISFIABLE" && options.task === "typedPath") {
    return "Typed constraints satisfied · one witness path shown";
  }
  if (options.resultStatus === "SATISFIABLE" && options.task === "maximalKPlex") {
    if (options.enumerateAllMaximalKPlex === true) {
      return options.completeModelEnumeration
        ? "Complete enumeration · maximal k-plexes"
        : "Incomplete enumeration · maximal k-plexes";
    }
    return "Maximal k-plex certified · one result shown";
  }
  if (options.resultStatus === "OPTIMUM FOUND" && options.task === "kCore") {
    return "k-core computed · unique result at the threshold";
  }
  if (options.task === "kPlex") {
    if (options.maximumKPlexSearchComplete !== true) return undefined;
    return buildGraph2DOptimizationCompletionLabel({
      optimizationProven: true,
      hasSolution: options.hasSolution,
      enumerateAllOptima: options.enumerateAllOptima,
      allOptimaEnumerationComplete: options.completeModelEnumeration
    });
  }
  if (options.resultStatus === "OPTIMUM FOUND") {
    return buildGraph2DOptimizationCompletionLabel({
      optimizationProven: true,
      hasSolution: true,
      enumerateAllOptima: options.enumerateAllOptima,
      allOptimaEnumerationComplete: options.completeModelEnumeration
    });
  }
  return options.completeModelEnumeration ? "Complete enumeration" : undefined;
}

/** Labels a scenario witness only from the completion state of its own comparison. */
export function buildGraph2DScenarioComparisonCompletionLabel(options: {
  analysisLabel: string;
  scenarioCount: number;
  error?: string;
}): string {
  const label = options.analysisLabel.trim();
  if (!label) throw new TypeError("A scenario comparison must declare the analysis type.");
  if (options.error?.trim() || !Number.isInteger(options.scenarioCount) || options.scenarioCount < 1) {
    return "Completeness of the comparison not verified";
  }
  return `Complete comparison · ${options.scenarioCount} ${label}`;
}
