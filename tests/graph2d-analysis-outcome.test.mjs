import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildGraph2DScene, buildGraph2DSvg } from "../src/lib/kliqueasp/graph/graph2dExport.ts";
import {
  buildGraph2DInfeasibleAnalysisSummary,
  buildGraph2DIncompleteAnalysisSummary,
  buildGraph2DTemporalNoRouteDiagnosticSummary,
  buildGraph2DOptimizationCompletionLabel,
  buildGraph2DStructuralCompletionLabel,
  buildGraph2DScenarioComparisonCompletionLabel,
  getGraph2DActiveAnalysisError,
  selectGraph2DPanelSummary
} from "../src/lib/kliqueasp/graph/graph2DAnalysisOutcome.ts";
import { readStructuralPanelSource } from "./helpers/structuralPanelSource.mjs";

const graphApp = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");
const structuralPanel = await readStructuralPanelSource();
const integrityPanel = await readFile(new URL("../src/lib/kliqueasp/components/IntegrityPanel.svelte", import.meta.url), "utf8");

test("a timed-out query is labeled as context only, without a witness", () => {
  const summary = buildGraph2DIncompleteAnalysisSummary("TIMEOUT");
  assert.equal(summary?.resultLabel, "Result not available");
  assert.match(summary?.completionLabel ?? "", /Compute limit reached/);
  assert.match(summary?.completionLabel ?? "", /context graph/);
});

test("temporal why-not witnesses remain labeled as diagnostics, not as simple-path solutions", () => {
  assert.deepEqual(buildGraph2DTemporalNoRouteDiagnosticSummary(true), {
    resultLabel: "Temporal path diagnosis",
    completionLabel: "No feasible simple path \u00b7 the goal is reachable only by revisiting visited nodes"
  });
  assert.deepEqual(buildGraph2DTemporalNoRouteDiagnosticSummary(false), {
    resultLabel: "Temporal path diagnosis",
    completionLabel: "No feasible simple path \u00b7 the longest prefix does not reach the goal"
  });
});

test("cancelled and incomplete solver runs have distinct completion labels", () => {
  assert.match(buildGraph2DIncompleteAnalysisSummary("Count cancelled; the partial total was not published.")?.completionLabel ?? "",
    /Computation interrupted/);
  assert.match(buildGraph2DIncompleteAnalysisSummary("Time limit exceeded (20 s): the computation was interrupted before the complete result.")?.completionLabel ?? "",
    /Compute limit reached/,
    "a timeout stays recognizable even when the technical detail says the computation was interrupted");
  assert.match(buildGraph2DIncompleteAnalysisSummary("clingo does not confirm that all optima were enumerated")?.completionLabel ?? "",
    /Computation not completed/);
  assert.match(buildGraph2DIncompleteAnalysisSummary("Unexpected error")?.completionLabel ?? "",
    /Error during computation/);
});

test("engine failures and missing prerequisites are distinct from solver interruptions", () => {
  assert.match(buildGraph2DIncompleteAnalysisSummary("The clingo worker is not available")?.completionLabel ?? "",
    /Compute engine not available/);
  assert.match(buildGraph2DIncompleteAnalysisSummary("The requested node type is absent from the projection")?.completionLabel ?? "",
    /Analysis not run/);
  assert.match(buildGraph2DIncompleteAnalysisSummary("The candidate group is empty")?.completionLabel ?? "",
    /Analysis not run/);
});

test("an integrity diagnosis without a model is reported as incomplete in the 2D summary", () => {
  const summary = buildGraph2DIncompleteAnalysisSummary(
    "Clingo returned no diagnostic model. The absence of models does not prove that the graph is free of violations."
  );
  assert.match(summary?.completionLabel ?? "", /Computation not completed/);
  assert.match(summary?.completionLabel ?? "", /only the context graph is shown/);
});

test("empty or non-text errors do not create an incomplete-result label", () => {
  assert.equal(buildGraph2DIncompleteAnalysisSummary("  "), null);
  assert.equal(buildGraph2DIncompleteAnalysisSummary(undefined), null);
  assert.equal(buildGraph2DIncompleteAnalysisSummary({ message: "timeout" }), null);
});

test("a proved infeasible task is distinguished from an analysis that did not run", () => {
  const summary = buildGraph2DInfeasibleAnalysisSummary(
    "Node separator",
    "no allowed set separates the terminals"
  );
  assert.deepEqual(summary, {
    resultLabel: "Node separator · no feasible solution · context graph only",
    completionLabel: "Infeasibility proven · no allowed set separates the terminals"
  });
  assert.equal(buildGraph2DIncompleteAnalysisSummary("UNSATISFIABLE", true), null,
    "un esito infeasible già provato non deve essere declassato a calcolo non eseguito");
  const scene = buildGraph2DScene([{ id: "a" }, { id: "b" }], [{ source: "a", target: "b" }]);
  const svg = buildGraph2DSvg(scene, summary);
  assert.match(svg, /no feasible solution/);
  assert.match(svg, /Infeasibility proven/);
  assert.throws(() => buildGraph2DInfeasibleAnalysisSummary(" ", "reason"), /task and reason/);
});

test("an infeasible integrity repair is a proved outcome separate from a repair error", () => {
  const start = graphApp.indexOf("async function runIntegrityRepair()");
  const end = graphApp.indexOf("// ---------------- LIFECYCLE", start);
  assert.ok(start >= 0 && end > start, "funzione di riparazione d'integrità non trovata");
  const repairFlow = graphApp.slice(start, end);
  assert.match(repairFlow, /lastGraph2DAnalysisKind = "integrityRepair"/);
  const infeasibleStart = repairFlow.indexOf('if (result?.Result === "UNSATISFIABLE")');
  const infeasibleEnd = repairFlow.indexOf("\n      if (result?.Result !==", infeasibleStart);
  assert.ok(infeasibleStart >= 0 && infeasibleEnd > infeasibleStart, "ramo UNSAT della riparazione non trovato");
  const infeasibleBranch = repairFlow.slice(infeasibleStart, infeasibleEnd);
  assert.match(infeasibleBranch, /integrityRepairOutcomeMessage\s*=/);
  assert.doesNotMatch(infeasibleBranch, /integrityRepairError\s*=/,
    "l'assenza provata di riparazioni non è un errore di esecuzione");
  assert.match(graphApp, /analysisLabel:\s*"Minimum integrity repair"[\s\S]*?completionLabel:\s*"Cost optimum proven[\s\S]*?kind:\s*"collection"/);
  assert.match(graphApp, /buildGraph2DInfeasibleAnalysisSummary\([\s\S]*?"Integrity repair"/);
  assert.match(integrityPanel, /\{#if repairOutcomeMessage\}[\s\S]*?class="repair-outcome" role="status" aria-live="polite"/);
  assert.match(integrityPanel, /Review candidate actions/);
});

test("dominating-set infeasibility remains visible if its optional why-not certificate fails", () => {
  const start = graphApp.indexOf('if (request.task === "dominatingSet" && result?.Result === "UNSATISFIABLE")');
  const explanation = graphApp.indexOf("const feasibilityProgram = buildDominatingSetFeasibilityProgram", start);
  assert.ok(start >= 0 && explanation > start, "gestione dell'infeasibilità del dominating set non trovata");
  const primaryProof = graphApp.slice(start, explanation);
  assert.match(primaryProof, /structuralError = ""/,
    "l'esito infeasible provato non deve comparire come errore dell'analisi");
  assert.match(primaryProof, /setGraph2DProvenInfeasibility\([\s\S]*?Minimum coverage/);
  assert.match(primaryProof, /no candidate node set covers all selected target nodes/);

  const successStart = graphApp.indexOf("structuralDominatingSetUncoverableTargetNodeIds = expectedUncoverableIds;", explanation);
  const successEnd = graphApp.indexOf("return;", successStart);
  const successfulCertificate = graphApp.slice(successStart, successEnd);
  assert.match(successfulCertificate, /setGraph2DProvenInfeasibility/);
  assert.doesNotMatch(successfulCertificate, /structuralError\s*=/,
    "la diagnosi verificata viene mostrata nel suo pannello dedicato, senza un falso alert di errore");
  assert.match(graphApp.slice(explanation, successStart),
    /Coverage is impossible, but the verification of the uncovered nodes/,
    "gli errori della diagnosi opzionale devono distinguersi dall'infeasibilità provata");
});

test("proven structural infeasibility is presented as an outcome, not a calculation error", () => {
  for (const task of ["path", "typedPath", "minimumNodeSeparator", "minimumCostNodeSeparator", "communities"]) {
    const start = graphApp.indexOf(`if (request.task === "${task}" && result?.Result === "UNSATISFIABLE")`);
    const end = graphApp.indexOf("\n      if (request.task ===", start + 1);
    assert.ok(start >= 0 && end > start, `gestione infeasible non trovata per ${task}`);
    const branch = graphApp.slice(start, end);
    assert.match(branch, /structuralOutcomeMessage\s*=/, `${task} deve mostrare un esito nel pannello`);
    assert.match(branch, /setGraph2DProvenInfeasibility/, `${task} deve mantenere l'esito nel riepilogo 2D`);
    if (task !== "path" && task !== "typedPath") {
      assert.doesNotMatch(branch, /structuralError\s*=\s*["'`]/,
        `${task}: un'infeasibilità provata non è un errore del calcolo`);
    } else {
      assert.match(branch, /structuralError\s*=\s*["'`]The path is impossible, but the diagnosis was not verified/,
        `${task}: solo l'eventuale certificato opzionale può produrre un errore`);
    }
  }

  assert.match(structuralPanel, /outcomeMessage\s*=\s*""/);
  assert.match(structuralPanel, /class="analysis-outcome" role="status" aria-live="polite"/);
  assert.match(graphApp, /outcomeMessage=\{structuralOutcomeMessage\}/);
});

test("contextual optimization requires a proof before labeling infeasibility or an optimum", () => {
  assert.equal(buildGraph2DOptimizationCompletionLabel({
    optimizationProven: false,
    hasSolution: false,
    enumerateAllOptima: false
  }), "Optimum proof not verified");
  assert.match(buildGraph2DOptimizationCompletionLabel({
    optimizationProven: true,
    hasSolution: false,
    enumerateAllOptima: false
  }), /Infeasibility proven/);
  assert.equal(buildGraph2DOptimizationCompletionLabel({
    optimizationProven: true,
    hasSolution: true,
    enumerateAllOptima: false
  }),
    "Optimum proven · one optimal solution shown");
  assert.equal(buildGraph2DOptimizationCompletionLabel({
    optimizationProven: true,
    hasSolution: true,
    enumerateAllOptima: true,
    allOptimaEnumerationComplete: true
  }),
    "Optimum proven · complete enumeration of the optima");
  assert.equal(buildGraph2DOptimizationCompletionLabel({
    optimizationProven: true,
    hasSolution: true,
    enumerateAllOptima: true
  }),
    "Optimum proven · completeness of the enumeration not verified");
});

test("maximum s-plex is never labeled optimal unless the cardinality search is complete", () => {
  const options = {
    task: "kPlex",
    resultStatus: "OPTIMUM FOUND",
    completeModelEnumeration: false,
    hasSolution: true,
    enumerateAllOptima: false
  };
  assert.equal(buildGraph2DStructuralCompletionLabel(options), undefined,
    "lo stato di una query ASP non basta se la ricerca binaria della cardinalità non è completa");
  assert.equal(buildGraph2DStructuralCompletionLabel({
    ...options,
    maximumKPlexSearchComplete: true
  }), "Optimum proven · one optimal solution shown");
  assert.equal(buildGraph2DStructuralCompletionLabel({
    ...options,
    maximumKPlexSearchComplete: true,
    enumerateAllOptima: true
  }), "Optimum proven · completeness of the enumeration not verified");
  assert.equal(buildGraph2DStructuralCompletionLabel({
    ...options,
    maximumKPlexSearchComplete: true,
    enumerateAllOptima: true,
    completeModelEnumeration: true
  }), "Optimum proven · complete enumeration of the optima");
});

test("path tasks report their witness scope even when the single model stream is exhausted", () => {
  for (const completeModelEnumeration of [false, true]) {
    assert.equal(buildGraph2DStructuralCompletionLabel({
      task: "path",
      resultStatus: "SATISFIABLE",
      completeModelEnumeration,
      hasSolution: true,
      enumerateAllOptima: false
    }), "Shortest path proven · one witness shown");
    assert.equal(buildGraph2DStructuralCompletionLabel({
      task: "typedPath",
      resultStatus: "SATISFIABLE",
      completeModelEnumeration,
      hasSolution: true,
      enumerateAllOptima: false
    }), "Typed constraints satisfied · one witness path shown");
  }
});

test("selected paths and temporal why-not walks keep their distinct 2D result labels", () => {
  assert.match(graphApp, /graph2DOverlayResultLabel = path\.resultLabel\?\.trim\(\) \?\? ""/);
  assert.match(graphApp, /graph2DOverlayCompletionLabel = path\.completionLabel\?\.trim\(\) \?\? ""/);
  assert.match(structuralPanel, /resultLabel: task === "path" \? "Selected shortest path"/);
  assert.match(structuralPanel, /resultLabel: summary\.resultLabel/);
  assert.match(structuralPanel, /completionLabel: summary\.completionLabel/);
});

test("maximal s-plex reports one certified set or the requested full enumeration", () => {
  for (const completeModelEnumeration of [false, true]) {
    assert.equal(buildGraph2DStructuralCompletionLabel({
      task: "maximalKPlex",
      resultStatus: "SATISFIABLE",
      completeModelEnumeration,
      hasSolution: true,
      enumerateAllOptima: false,
      enumerateAllMaximalKPlex: false
    }), "Maximal s-plex certified · one result shown");
  }
  assert.equal(buildGraph2DStructuralCompletionLabel({
    task: "maximalKPlex",
    resultStatus: "SATISFIABLE",
    completeModelEnumeration: true,
    hasSolution: true,
    enumerateAllOptima: false,
    enumerateAllMaximalKPlex: true
  }), "Complete enumeration · maximal s-plexes");
  assert.equal(buildGraph2DStructuralCompletionLabel({
    task: "maximalKPlex",
    resultStatus: "SATISFIABLE",
    completeModelEnumeration: false,
    hasSolution: true,
    enumerateAllOptima: false,
    enumerateAllMaximalKPlex: true
  }), "Incomplete enumeration · maximal s-plexes");
});

test("unique k-core and deterministic component partitions use task semantics", () => {
  assert.equal(buildGraph2DStructuralCompletionLabel({
    task: "kCore",
    resultStatus: "OPTIMUM FOUND",
    completeModelEnumeration: true,
    hasSolution: true,
    enumerateAllOptima: false
  }), "k-core computed · unique result at the threshold");
  for (const task of ["components", "weakComponents", "strongComponents"]) {
    for (const completeModelEnumeration of [false, true]) {
      assert.equal(buildGraph2DStructuralCompletionLabel({
        task,
        resultStatus: "SATISFIABLE",
        completeModelEnumeration,
        hasSolution: true,
        enumerateAllOptima: false
      }), "Complete partition · all components");
    }
  }
});

test("structural optimization uses the user's all-optima setting in the 2D completion label", () => {
  const start = graphApp.indexOf("structuralStats = {");
  const end = graphApp.indexOf("clearGraphNeighborhoodFocus();", start);
  assert.ok(start >= 0 && end > start, "riepilogo strutturale non trovato");
  const summary = graphApp.slice(start, end);
  assert.match(summary, /completionLabel:\s*buildGraph2DStructuralCompletionLabel\(\{\s*task:\s*request\.task,\s*resultStatus:\s*result\?\.Result,\s*completeModelEnumeration:\s*hasCompleteModelEnumeration\(result\),/);
  assert.match(summary, /enumerateAllOptima:\s*request\.enumerateAllOptima === true/);
});

test("structural completion labels require a completed satisfiable solver status", () => {
  for (const resultStatus of [undefined, "UNKNOWN", "UNSATISFIABLE", "ERROR"]) {
    assert.equal(buildGraph2DStructuralCompletionLabel({
      task: "components",
      resultStatus,
      completeModelEnumeration: true,
      hasSolution: true,
      enumerateAllOptima: false
    }), undefined, `${resultStatus ?? "stato assente"} non può essere presentato come completo`);
    assert.equal(buildGraph2DStructuralCompletionLabel({
      task: "minimumNodeSeparator",
      resultStatus,
      completeModelEnumeration: true,
      hasSolution: true,
      enumerateAllOptima: false
    }), undefined, `${resultStatus ?? "stato assente"} non può certificare un'ottimizzazione`);
  }
});

test("structural completion labels require a parsed model for every task", () => {
  for (const task of ["path", "typedPath", "kPlex", "maximalKPlex", "kCore", "components", "dominatingSet", "communities"]) {
    assert.equal(buildGraph2DStructuralCompletionLabel({
      task,
      resultStatus: task === "kPlex" ? "OPTIMUM FOUND" : "SATISFIABLE",
      completeModelEnumeration: true,
      maximumKPlexSearchComplete: true,
      hasSolution: false,
      enumerateAllOptima: true,
      enumerateAllMaximalKPlex: true
    }), undefined, `${task} non deve certificare un esito senza almeno un modello interpretato`);
  }
});

test("parsed empty answer sets keep valid task-specific outcomes", () => {
  assert.equal(buildGraph2DStructuralCompletionLabel({
    task: "kCore",
    resultStatus: "OPTIMUM FOUND",
    completeModelEnumeration: true,
    hasSolution: true,
    enumerateAllOptima: false
  }), "k-core computed · unique result at the threshold");
  assert.equal(buildGraph2DStructuralCompletionLabel({
    task: "components",
    resultStatus: "SATISFIABLE",
    completeModelEnumeration: true,
    hasSolution: true,
    enumerateAllOptima: false
  }), "Complete partition · all components");
});

test("maximum s-plex completion follows the proven search and the all-optima setting", () => {
  const start = graphApp.indexOf("structuralStats = {");
  const end = graphApp.indexOf("clearGraphNeighborhoodFocus();", start);
  assert.ok(start >= 0 && end > start, "riepilogo strutturale non trovato");
  const summary = graphApp.slice(start, end);
  assert.match(summary, /maximumKPlexSearchComplete:\s*kPlexSearchComplete/);
  assert.match(summary, /hasSolution:\s*structuralResults\.length > 0/);
  assert.match(summary, /enumerateAllMaximalKPlex:\s*request\.enumerateAllMaximalKPlex === true/);
});

test("restored s-plex results recompute completion from the saved all-optima setting", () => {
  const restoreStart = graphApp.indexOf("if (isRecord(state.structural)) {");
  const restoreEnd = graphApp.indexOf("structuralError =", restoreStart);
  assert.ok(restoreStart >= 0 && restoreEnd > restoreStart, "ripristino strutturale non trovato");
  const restore = graphApp.slice(restoreStart, restoreEnd);
  assert.match(restore, /restoredStats\.task === "kPlex" && structuralResults\.length > 0/);
  assert.match(restore, /enumerateAllOptima:\s*structural\.enumerateAllOptima === true/);
  assert.match(restore, /structuralStats = restoredStats as any/);
});

test("restored path and maximal s-plex results recompute task-scoped completion", () => {
  const restoreStart = graphApp.indexOf("if (isRecord(state.structural)) {");
  const restoreEnd = graphApp.indexOf("structuralError =", restoreStart);
  assert.ok(restoreStart >= 0 && restoreEnd > restoreStart, "ripristino strutturale non trovato");
  const restore = graphApp.slice(restoreStart, restoreEnd);
  assert.match(restore, /restoredStats\.task === "maximalKPlex" \|\| restoredStats\.task === "path" \|\| restoredStats\.task === "typedPath"/);
  assert.match(restore, /resultStatus:\s*"SATISFIABLE"/);
  assert.match(restore, /completeModelEnumeration:\s*structural\.enumerateAllMaximalKPlex === true/);
  assert.match(restore, /enumerateAllMaximalKPlex:\s*structural\.enumerateAllMaximalKPlex === true/);
  assert.match(restore, /restoredStats\.completionLabel = buildGraph2DStructuralCompletionLabel/);
});

test("restored k-core and component partitions keep their unique task-scoped status", () => {
  const restoreStart = graphApp.indexOf("if (isRecord(state.structural)) {");
  const restoreEnd = graphApp.indexOf("structuralError =", restoreStart);
  assert.ok(restoreStart >= 0 && restoreEnd > restoreStart, "ripristino strutturale non trovato");
  const restore = graphApp.slice(restoreStart, restoreEnd);
  assert.match(restore, /restoredStats\.task === "kCore"[\s\S]*?resultStatus:\s*"OPTIMUM FOUND"/);
  assert.match(restore, /restoredStats\.task === "components" \|\| restoredStats\.task === "weakComponents" \|\|\s*restoredStats\.task === "strongComponents"/);
  assert.match(restore, /resultStatus:\s*"SATISFIABLE",\s*completeModelEnumeration:\s*true/);
});

test("scenario witnesses report only the completion of their own comparison", () => {
  assert.equal(buildGraph2DScenarioComparisonCompletionLabel({ analysisLabel: "scenarios", scenarioCount: 4 }),
    "Complete comparison · 4 scenarios");
  assert.equal(buildGraph2DScenarioComparisonCompletionLabel({ analysisLabel: "scenarios", scenarioCount: 4, error: "timeout" }),
    "Completeness of the comparison not verified");
  assert.equal(buildGraph2DScenarioComparisonCompletionLabel({ analysisLabel: "scenarios", scenarioCount: 0 }),
    "Completeness of the comparison not verified");
  assert.equal(buildGraph2DScenarioComparisonCompletionLabel({ analysisLabel: "scenarios", scenarioCount: 1.5 }),
    "Completeness of the comparison not verified");
  assert.throws(() => buildGraph2DScenarioComparisonCompletionLabel({ analysisLabel: " ", scenarioCount: 2 }),
    /declare the analysis type/);
});

test("a missing prerequisite is labeled as an analysis that did not run", () => {
  assert.deepEqual(buildGraph2DIncompleteAnalysisSummary("The comparison requires at least two scenarios."), {
    resultLabel: "Result not available",
    completionLabel: "Analysis not run · only the context graph is shown"
  });
});

test("the active panel reads only its own error", () => {
  const errors = { structural: "errore precedente", provenanceKPlex: "timeout s-plex" };
  assert.equal(getGraph2DActiveAnalysisError("structural", "provenanceKPlex", errors), "timeout s-plex");
  assert.equal(getGraph2DActiveAnalysisError("structural", "structural", errors), "errore precedente");
  assert.equal(getGraph2DActiveAnalysisError("motif", "signedTriads", { signedTriads: "triade non completata" }), "triade non completata");
  assert.equal(getGraph2DActiveAnalysisError("clique", "provenanceKPlex", errors), "");
  assert.equal(getGraph2DActiveAnalysisError(null, "provenanceKPlex", errors), "");
});

test("integrity repair reads its own error rather than the completed integrity check", () => {
  const errors = { integrity: "verifica precedente completata", integrityRepair: "timeout riparazione" };
  assert.equal(getGraph2DActiveAnalysisError("integrity", "integrityRepair", errors), "timeout riparazione");
  assert.equal(getGraph2DActiveAnalysisError("integrity", "integrity", errors), "verifica precedente completata");
});

test("scenario comparison failures are attributed to the active motif task", () => {
  const errors = {
    motifScenarioComparison: "Confronto interrotto nel secondo mondo",
    signedTriadScenarioComparison: "Tempo complessivo esaurito"
  };
  assert.equal(getGraph2DActiveAnalysisError("motif", "motifScenarioComparison", errors), "Confronto interrotto nel secondo mondo");
  assert.equal(getGraph2DActiveAnalysisError("motif", "signedTriadScenarioComparison", errors), "Tempo complessivo esaurito");
  assert.equal(getGraph2DActiveAnalysisError("motif", "typedMotif", errors), "");
});

test("the 2D result summary excludes completion data from inactive analyses", () => {
  const structural = { resultLabel: "k-core · k=2", completionLabel: "Complete enumeration" };
  assert.deepEqual(selectGraph2DPanelSummary({ panel: "clique", structural }), {
    resultLabel: "Current projection",
    completionLabel: ""
  });
  assert.deepEqual(selectGraph2DPanelSummary({ panel: "structural", structural }), structural);
  assert.deepEqual(selectGraph2DPanelSummary({
    panel: "clique",
    structural,
    clique: { resultLabel: "Maximal cliques", completionLabel: "Complete enumeration" }
  }), { resultLabel: "Maximal cliques", completionLabel: "Complete enumeration" });
});

test("the 2D motif-completion summary reports the minimum proposal cost", () => {
  assert.match(graphApp, /analysisLabel: "Motif completion",\s*resultSummary: motifCounterfactuals\.length\s*\?\s*`\$\{motifCounterfactuals\.length\} minimum proposals · minimum cost \$\{motifCounterfactuals\[0\]\.totalCost\}`/);
});

test("incomplete or overlay summaries take priority over saved analysis summaries", () => {
  const structural = { resultLabel: "k-core · k=2", completionLabel: "Complete enumeration" };
  assert.deepEqual(selectGraph2DPanelSummary({
    panel: "structural",
    structural,
    incomplete: { resultLabel: "Result not available", completionLabel: "Computation not completed" }
  }), { resultLabel: "Result not available", completionLabel: "Computation not completed" });
  assert.deepEqual(selectGraph2DPanelSummary({
    panel: "structural",
    structural,
    overlay: { resultLabel: "Counterfactual", completionLabel: "Optimum proven" }
  }), { resultLabel: "Counterfactual", completionLabel: "Optimum proven" });
  assert.deepEqual(selectGraph2DPanelSummary({
    panel: "structural",
    aggregate: { resultLabel: "k-core · scenario comparison", completionLabel: "Complete comparison" },
    structural
  }), { resultLabel: "k-core · scenario comparison", completionLabel: "Complete comparison" });
});
