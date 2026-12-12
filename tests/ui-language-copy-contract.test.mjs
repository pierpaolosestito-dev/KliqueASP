import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readMotifPanelSource } from "./helpers/motifPanelSource.mjs";
import { readStructuralPanelSource } from "./helpers/structuralPanelSource.mjs";

const structuralPanel = await readStructuralPanelSource();
const jsonEditor = await readFile(new URL("../src/lib/kliqueasp/components/JsonEditor.svelte", import.meta.url), "utf8");
const scenarioPanel = await readFile(new URL("../src/lib/kliqueasp/components/ProvenanceScenarioAnalysisPanel.svelte", import.meta.url), "utf8");
const motifPanel = await readMotifPanelSource();
const infoPanel = await readFile(new URL("../src/lib/kliqueasp/components/InfoPanel.svelte", import.meta.url), "utf8");
const contextualPanel = await readFile(new URL("../src/lib/kliqueasp/components/ContextualCliquePanel.svelte", import.meta.url), "utf8");
const solverPanel = await readFile(new URL("../src/lib/kliqueasp/components/SolverPanel.svelte", import.meta.url), "utf8");
const integrityPanel = await readFile(new URL("../src/lib/kliqueasp/components/IntegrityPanel.svelte", import.meta.url), "utf8");
const structuralCompletionPanel = await readFile(new URL("../src/lib/kliqueasp/components/StructuralCompletionCounterfactualPanel.svelte", import.meta.url), "utf8");
const typedPathCounterfactualPanel = await readFile(new URL("../src/lib/kliqueasp/components/TypedPathCounterfactualPanel.svelte", import.meta.url), "utf8");
const workerMemoryReadout = await readFile(new URL("../src/lib/kliqueasp/components/WorkerMemoryReadout.svelte", import.meta.url), "utf8");
const counterfactualConfigHint = await readFile(new URL("../src/lib/kliqueasp/components/CounterfactualConfigHint.svelte", import.meta.url), "utf8");
const structuralGraphApp = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");
const sandboxPage = await readFile(new URL("../src/routes/Sandbox/+page.svelte", import.meta.url), "utf8");
const homePage = await readFile(new URL("../src/routes/+page.svelte", import.meta.url), "utf8");
const graph2DExportPanel = await readFile(new URL("../src/lib/kliqueasp/components/Graph2DExportPanel.svelte", import.meta.url), "utf8");
const analysisErrorMessage = await readFile(new URL("../src/lib/kliqueasp/components/AnalysisErrorMessage.svelte", import.meta.url), "utf8");
const analysisErrorPanels = await Promise.all([
  readFile(new URL("../src/lib/kliqueasp/components/SolverPanel.svelte", import.meta.url), "utf8"),
  readStructuralPanelSource(),
  readFile(new URL("../src/lib/kliqueasp/components/IntegrityPanel.svelte", import.meta.url), "utf8"),
  readMotifPanelSource(),
  readFile(new URL("../src/lib/kliqueasp/components/ContextualCliquePanel.svelte", import.meta.url), "utf8"),
  readFile(new URL("../src/lib/kliqueasp/components/ProvenanceScenarioAnalysisPanel.svelte", import.meta.url), "utf8"),
  readFile(new URL("../src/lib/kliqueasp/components/StructuralCompletionCounterfactualPanel.svelte", import.meta.url), "utf8"),
  readFile(new URL("../src/lib/kliqueasp/components/TypedPathCounterfactualPanel.svelte", import.meta.url), "utf8")
]);

test("the home page metadata uses the same English graph-analysis language as the interface", () => {
  assert.match(homePage, /name="description"\s+content="Explore the structure of your graphs, analyze relationships, and take your results with you\."/);
  assert.doesNotMatch(homePage, /interactive graph reasoning environment/i);
});

test("k-core number export uses a concise English label", () => {
  assert.match(structuralPanel, /aria-label="Download the core number of every node as CSV"[^>]*>CSV<\/button>/);
  assert.doesNotMatch(structuralPanel, /Export core number CSV/i);
});

test("2D export controls and graph-scope messages consistently use English wording", () => {
  assert.match(graph2DExportPanel, /aria-label="Close 2D export" title="Close 2D export"/);
  assert.match(graph2DExportPanel, /aria-label="2D export options"/);
  assert.match(infoPanel, /Analysis and exports still refer to the entire filtered graph/);
  assert.match(structuralGraphApp, /Analyses and exports use the entire filtered projection/);
});

test("community topology counterfactual uses concise English graph-analysis language", () => {
  const titleStart = structuralPanel.indexOf('aria-labelledby="community-topology-counterfactual-title"');
  const titleEnd = structuralPanel.indexOf("</section>", titleStart);
  assert.ok(titleStart >= 0 && titleEnd > titleStart, "community topology section should remain present");
  const topologySection = structuralPanel.slice(titleStart, titleEnd);

  assert.match(topologySection, /Hypothetical topological changes for the pair/);
  assert.match(topologySection, /Find minimum-cost changes/);
  assert.match(topologySection, /Modularity of the changed graph/);
  assert.match(topologySection, /topologyScore\(result\.togetherScaledScore, result\.modularityDenominator\)/);
  assert.match(structuralPanel, /function topologyScore\(value: number \| null, denominator: string\): string \{\s*if \(value === null\) return "not feasible";/);
  assert.doesNotMatch(topologySection, /edge edit|minimum cost with ASP|Clingo searches the edits|infeasible/i);
});

test("community topology no-candidate errors use plain English instead of implementation terminology", () => {
  assert.match(structuralGraphApp, /structuralCommunityTopologyCounterfactualError = "No configured edge change is applicable to the current group and visible projection\."/);
  assert.doesNotMatch(structuralGraphApp, /"[^"\n]*edge edit/i);
});

test("community-constraint diagnosis summarizes its cost and non-mutating scope concisely", () => {
  assert.match(structuralPanel, /<p>Lists the suspensions of minimum total cost per category \(default weight 1\)\. It does not modify the data and does not establish which constraints are wrong\.<\/p>/);
  assert.doesNotMatch(structuralPanel, /Each listed item is a rule that could be suspended/);
});

test("the 2D export affordance reflects whether an analysis result is available", () => {
  assert.match(structuralGraphApp, /class="toolbar-button export-action desktop-toolbar-control" class:result-ready=\{analysisResultsAvailable\}/);
  assert.match(structuralGraphApp, /class="export-action" class:result-ready=\{analysisResultsAvailable\}/);
  assert.match(structuralGraphApp, /Export the 2D graph with the current result/);
  assert.match(structuralGraphApp, /Export the graph projection in 2D/);
  assert.doesNotMatch(structuralGraphApp, /Changes to export|Unsaved changes|Modified project/);
});

test("2D selected-result export labels its subset consistently in the dialog and SVG", () => {
  assert.match(graph2DExportPanel, /\$: exportScopeLabel = mode === "witness" \? "Highlighted subset" : scopeLabel \|\| "Current graph";/);
  assert.match(graph2DExportPanel, /scopeLabel: exportScopeLabel/);
  assert.match(graph2DExportPanel, /<p class="scope">\{exportScopeLabel\}<\/p>/);
});

test("motif and graph-image controls describe results without ASP implementation terms", () => {
  const motifMarkup = motifPanel.slice(motifPanel.indexOf("</script>") + "</script>".length).split("<style>")[0];
  const graph2DMarkup = graph2DExportPanel.slice(graph2DExportPanel.indexOf("</script>") + "</script>".length).split("<style>")[0];

  assert.match(motifMarkup, /\n\s*Motif\s*\n\s*<SearchableNodeSelect\s+id="motif-analysis-template"\s+bind:value=\{selectedTemplateIndex\}/);
  assert.match(motifMarkup, /ariaLabel="Search for a configured motif"/);
  assert.match(motifMarkup, /motif instance/);
  assert.match(motifMarkup, /Available motifs and groups depend on the configuration/);
  assert.doesNotMatch(motifMarkup, />\s*Template\s*</);
  assert.doesNotMatch(motifMarkup, /·\s*witness:/i);

  assert.match(graph2DMarkup, /<strong>Selected result only<\/strong>/);
  assert.match(graph2DExportPanel, /"Selected result"/);
});

test("technical disclosures keep predicate identifiers and use English field labels", () => {
  assert.match(motifPanel, /input data: +\{signedTriadContract\.inputPredicates\.join/);
  assert.match(solverPanel, /<strong>Input data:<\/strong> \{cliqueMembershipQueryContract\.inputPredicates\.join/);
  assert.match(structuralPanel, /ASP input predicates:/);
  assert.match(structuralPanel, /<strong>Input data:<\/strong> \{supportingQuery\.inputPredicates\.join/);
  assert.match(structuralPanel, /Scenario ID: \{provenanceDominatingSetScenarioWhyNot\.scenarioId\}/);
  assert.doesNotMatch(motifPanel + solverPanel + structuralPanel, /ID scenario:|<strong>Input:<\/strong>|input: \{signedTriadContract/);
});

test("a new typed path step asks for its edge type before allowing execution", () => {
  assert.match(structuralPanel, /if \(task === "typedPath" && pathEdgeTypeSequence\.length === 0\) \{\s*pathEdgeTypeSequence = \[""\];\s*\}/);
  assert.match(structuralPanel, /pathEdgeTypeSequence = \[\.\.\.pathEdgeTypeSequence, ""\]/);
  assert.match(structuralPanel, /pathEdgeTypeSequence\.some\(\(edgeType\) => !availableEdgeTypes\.includes\(edgeType\)\)/);
  assert.match(structuralPanel, /\$: availableEdgeTypeSearchOptions = availableEdgeTypes\.map\(\(edgeType\) => \(\{ value: edgeType, label: edgeType \}\)\)/);
  assert.match(structuralPanel, /id=\{`typed-path-edge-type-\$\{index\}`\}[\s\S]*?options=\{availableEdgeTypeSearchOptions\}[\s\S]*?ariaLabel=\{`Search for the edge type for step \$\{index \+ 1\}`\}[\s\S]*?on:change=\{\(event\) => updatePathTypeStep\(index, event\.detail\.value\)\}/);
  assert.match(structuralPanel, /function updatePathTypeStep\(index: number, value: string\)/);
  assert.match(structuralPanel, /function removePathTypeStep\(index: number\) \{\s*if \(pathEdgeTypeSequence\.length <= 1\) return;/);
  assert.match(structuralPanel, /\{#if pathEdgeTypeSequence\.length > 1\}/);
  const runButtonStart = structuralPanel.indexOf('class="run"');
  const runButtonEnd = structuralPanel.indexOf(">", runButtonStart);
  assert.ok(runButtonStart >= 0 && runButtonEnd > runButtonStart);
  assert.match(structuralPanel.slice(runButtonStart, runButtonEnd), /disabled=\{runBlocked\}/);
  assert.match(structuralPanel, /\$: runBlocked = isRunBlocked\([\s\S]*?invalidTypedPath/);
  assert.match(structuralPanel, /function isRunBlocked\([\s\S]*?typedPathInvalid\) return true;/);
});

test("edge mapping placeholders use the same English terms as their visible field labels", () => {
  assert.match(jsonEditor, /<label>Edge source\s*<SearchableFieldSelect id="mapping-edge-source"[\s\S]*?emptyOptionLabel="Source field"/);
  assert.match(jsonEditor, /<label>Edge target\s*<SearchableFieldSelect id="mapping-edge-target"[\s\S]*?emptyOptionLabel="Target field"/);
  assert.doesNotMatch(jsonEditor, /(?:Campo|Origine|Destinazione) (?:source|target|origine|destinazione)/);
});

test("scenario clique comparison presents presence and stability without ASP jargon", () => {
  assert.match(scenarioPanel, /Maximum clique comparison/);
  assert.match(scenarioPanel, /Compares node presence in maximum cliques/);
  assert.match(scenarioPanel, /present in all maximum cliques of every scenario/i);
  assert.match(scenarioPanel, /present in at least one maximum clique but not in all/i);
  assert.match(scenarioPanel, /not present in all maximum cliques/);
  assert.match(scenarioPanel, /tied solutions/);
  assert.match(scenarioPanel, /assumes that the configured scenarios cover all the cases to consider/);
  assert.match(scenarioPanel, /<MethodDetails>[\s\S]*?“Present in all” requires[\s\S]*?<\/MethodDetails>/);
  assert.doesNotMatch(scenarioPanel, /plausible worlds/);
  assert.doesNotMatch(scenarioPanel, /Membership brave e cautious nei mondi|Cautious:|Not brave:|Answer set ottimi complessivi|proiezioni ASP/i);
});

test("2D scenario summaries use the same graph terms as their analysis panels", () => {
  assert.match(structuralGraphApp, /instances in at least one scenario/);
  assert.match(structuralGraphApp, /Complete comparison · \$\{motifScenarioComparison\.scenarios\.length\} scenarios/);
  assert.match(structuralGraphApp, /triads classified in at least one scenario/);
  assert.match(structuralGraphApp, /nodes with presence evaluated/);
  assert.doesNotMatch(structuralGraphApp, /instances in at least one world|triads classified in at least one world|nodes with membership evaluated/);
});

test("motif and triad comparisons describe scenario presence and graph evidence", () => {
  assert.match(motifPanel, /Compare instances across scenarios/);
  assert.match(motifPanel, /present in all scenarios/);
  assert.match(motifPanel, /Present in some scenarios/);
  assert.match(motifPanel, /steps completed/);
  assert.match(motifPanel, /Classification rules/);
  assert.doesNotMatch(motifPanel, /Record ASP del primo arco|partizioni ASP complete|Brave e cautious|Brave-only|Gruppo ASP:|Solver in esecuzione/);
});

test("visible motif diagnostics and structural exports use English names", () => {
  assert.match(motifPanel, /closest configuration/);
  assert.match(motifPanel, /Closest temporal matches/);
  assert.match(motifPanel, /Closest structural matches/);
  assert.doesNotMatch(motifPanel, /Diagnostica why-not temporale|Diagnostica why-not strutturale/);
  assert.match(structuralPanel, /aria-label="Download the typed path diagnosis as CSV"/);
  assert.match(structuralPanel, /Diagnosis of the covering in the scenario/);
  assert.doesNotMatch(structuralPanel, /Esporta certificato why-not|Esporta why-not dello scenario/);
});

test("temporal motif diagnostics describe required relations without English pattern jargon", () => {
  const motifMarkup = motifPanel.slice(motifPanel.indexOf("</script>") + "</script>".length).split("<style>")[0];
  assert.match(motifMarkup, /more required relationships temporally active/);
  assert.match(motifMarkup, /relationships without valid intervals/);
  assert.match(motifMarkup, /makes more required relationships temporally active/);
  assert.match(motifMarkup, /Order reversed between relationships/);
  assert.doesNotMatch(motifMarkup, /(?<![A-Za-z])patterns?(?![A-Za-z])/i);
});

test("temporal path diagnostics and optional engine details use English graph-analysis terms", () => {
  assert.match(structuralPanel, /longest temporal path with repetitions/);
  assert.match(structuralPanel, /The validity start times of the chosen records are non-decreasing along the path; intervals may overlap\./);
  assert.doesNotMatch(structuralPanel, /The intervals must not overlap/);
  assert.doesNotMatch(structuralPanel, /massimo temporal walk/);
  assert.match(workerMemoryReadout, /Pre-search time is the total minus the search/);
  assert.match(workerMemoryReadout, /converted program and engine counters/);
  assert.doesNotMatch(workerMemoryReadout, /pre-solving|grounding|solver per l'ultima invocazione/i);
});

test("graph context panels avoid exposing implementation jargon in primary copy", () => {
  assert.match(infoPanel, /Analysis and exports still refer to the entire filtered graph/);
  assert.doesNotMatch(infoPanel, /Proiezione ASP/);
  assert.match(contextualPanel, /Configure the selected node types/);
  assert.doesNotMatch(contextualPanel, /graphAnalysis\.contextualClique|Solver in esecuzione/);
  assert.match(solverPanel, /Exclusion from the maximum clique verified/);
  assert.doesNotMatch(solverPanel, /Exclusion from the maximum clique verified by ASP|The ASP query found/);
});

test("clique membership diagnosis reflects the solver's running state", () => {
  assert.match(solverPanel, /export let running:\s*boolean = false/);
  const diagnosisClick = solverPanel.indexOf('on:click={() => dispatch("diagnoseMaximumMembership"');
  assert.ok(diagnosisClick >= 0, "the clique membership diagnosis action should remain present");
  const buttonStart = solverPanel.lastIndexOf("<button", diagnosisClick);
  const buttonEnd = solverPanel.indexOf("</button>", diagnosisClick);
  assert.ok(buttonStart >= 0 && buttonEnd > diagnosisClick, "the diagnosis action should be a complete button");
  assert.match(solverPanel.slice(buttonStart, buttonEnd), /disabled={running \|\| cliqueMembershipDiagnosisRunning}/);

  const solverPanelStart = structuralGraphApp.indexOf("<SolverPanel");
  const solverPanelEnd = structuralGraphApp.indexOf("<ProvenanceScenarioAnalysisPanel", solverPanelStart);
  assert.ok(solverPanelStart >= 0 && solverPanelEnd > solverPanelStart);
  assert.match(structuralGraphApp.slice(solverPanelStart, solverPanelEnd), /running={solverRunning}/);
});

test("scenario witness inspection is disabled while another analysis is running", () => {
  for (const handler of ["inspectScenarioMatch", "inspectSignedTriadScenarioWitness"]) {
    const click = motifPanel.indexOf(`on:click={() => ${handler}(`);
    assert.ok(click >= 0, `${handler} action should remain present`);
    const buttonStart = motifPanel.lastIndexOf("<button", click);
    const openingEnd = motifPanel.indexOf(">", click);
    assert.ok(buttonStart >= 0 && openingEnd > click, `${handler} should be attached to a button`);
    assert.match(motifPanel.slice(buttonStart, openingEnd), /disabled={running}/,
      `${handler} should be disabled while a calculation is running`);
  }

  const motifPanelStart = structuralGraphApp.indexOf("<MotifAnalysisPanel");
  const motifPanelEnd = structuralGraphApp.indexOf("/>", motifPanelStart);
  assert.ok(motifPanelStart >= 0 && motifPanelEnd > motifPanelStart);
  assert.match(structuralGraphApp.slice(motifPanelStart, motifPanelEnd), /running={solverRunning}/);
});

test("structural and toolbar copy explains comparisons without solver terminology", () => {
  assert.match(structuralPanel, /present in all k-cores/i);
  assert.match(structuralPanel, /Nodes in maximum s-plexes/);
  assert.match(structuralPanel, /Same component in at least one scenario/);
  assert.match(structuralPanel, /Check the pair's relationship/);
  assert.doesNotMatch(structuralPanel, /cautious: presente in ogni mondo|membership cautious:|answer set:|Verifica ASP della membership|Clingo confronta gli ottimi/);
  assert.match(structuralPanel, /All maximal s-plexes \(may take a long time\)/);
  assert.match(structuralPanel, /Presence in maximum s-plexes:/);
  assert.doesNotMatch(structuralPanel, /Tutti i modelli massimali|Membership:|Sono enumerate tutte|Sono enumerati tutti|ottimi enumerati/);
  assert.match(structuralPanel, /Each s-plex satisfies the constraint/);
  assert.match(structuralPanel, /Computing…/);
  assert.doesNotMatch(structuralPanel, /Enumeration<\/span>|Solver running|Each model satisfies the s-plex/);
  assert.match(structuralGraphApp, /Analyses and exports use the entire filtered projection/);
  assert.match(structuralGraphApp, /Compares the maximum-cardinality cliques of each scenario; shows only complete comparisons\./);
  assert.match(structuralGraphApp, /<details class="clique-comparison-details">\s*<summary>Comparison details<\/summary>/);
  assert.match(structuralGraphApp, /Uses the same time window, the same filters and the confidence threshold\. The computation limit is shared; if time runs out, the comparison stops without showing partial results\./);
  assert.match(structuralGraphApp, /\.clique-comparison-details summary:focus-visible/);
  assert.doesNotMatch(structuralGraphApp, /ASP, risultati ed export|Confronto brave\/cautious|Confronta tutti gli scenari dichiarati con ASP/);
  assert.match(structuralGraphApp, /To compare scenarios, declare them as a finite, exhaustive set/);
  assert.match(structuralGraphApp, /To compare triads, declare the scenarios as a finite, exhaustive set/);
  assert.doesNotMatch(structuralGraphApp, /Il confronto brave\/cautious richiede worldAssumption|Il confronto richiede worldAssumption/);
});

test("structural completion counterfactuals stay secondary until requested", () => {
  const disclosureStart = structuralCompletionPanel.indexOf('<details class="kplex-counterfactual"');
  const summaryEnd = structuralCompletionPanel.indexOf("</summary>", disclosureStart);
  assert.ok(disclosureStart >= 0 && summaryEnd > disclosureStart,
    "the structural completion action should have a concise disclosure summary");
  const summary = structuralCompletionPanel.slice(disclosureStart, summaryEnd);
  assert.match(summary, /open={hasRun \|\| Boolean\(error\)}/,
    "completed results and errors should open their evidence automatically");
  assert.match(summary, /Requires candidate edges/);
  assert.match(summary, /candidat/);
  assert.match(structuralCompletionPanel, /<div class="counterfactual-content">[\s\S]*<CounterfactualConfigHint/,
    "the expanded disclosure should retain the direct path to configure candidates");
});

test("community pair scoring keeps exact solver values optional and in English", () => {
  const titleStart = structuralPanel.indexOf('aria-labelledby="community-pair-membership-title"');
  const titleEnd = structuralPanel.indexOf("</section>", titleStart);
  assert.ok(titleStart >= 0 && titleEnd > titleStart, "pair stability section should remain present");
  const pairSection = structuralPanel.slice(titleStart, titleEnd);

  assert.match(pairSection, /<summary>Score details<\/summary>/);
  assert.match(pairSection, /Force the pair into the same community/);
  assert.match(pairSection, /Force the pair into separate communities/);
  assert.match(pairSection, /no feasible partition/);
  assert.doesNotMatch(pairSection, /Must-link|Cannot-link|infeasible/i);

  assert.match(structuralPanel, /membership is checked against the complete list/);
  assert.match(structuralCompletionPanel, /Round \{step\.round\}/);
  assert.match(structuralCompletionPanel, /label="peeling rounds"/);
  assert.doesNotMatch(structuralCompletionPanel, /Turno \{step\.round\}|turni del peeling| al turno /);
});

test("clique, s-plex, k-core, and typed-path explanations use English graph terms", () => {
  assert.match(structuralPanel, /Configured pair constraints \(together or separate\)/);
  assert.match(structuralPanel, /Highlight the result · \{kPlexMembershipDiagnosis\.witnessNodeIds\.length\} nodes/);
  assert.match(structuralPanel, /In each simultaneous round/);
  assert.match(structuralPanel, /temporal path with repetitions/);
  assert.match(structuralPanel, /Must be together[\s\S]*Must be separate/);
  assert.doesNotMatch(structuralPanel, /Atomi del witness ASP|Membership non classificata|Evidenzia witness|must-link\/cannot-link|eleggibilità e membership|membership condizionale|round sincrono|Turno \{step\.round\}/i);

  assert.match(solverPanel, /<strong>Witness:<\/strong>/);
  assert.doesNotMatch(solverPanel, /<strong>Testimone:<\/strong>|Evidenzia witness 3D/);
  assert.match(structuralCompletionPanel, /Highlight the rounds that remove the target node/);
  assert.match(structuralCompletionPanel, /k-core membership witness/);
  assert.doesNotMatch(structuralCompletionPanel, /Evidenzia i round|Witness che certifica/i);
});

test("dynamic community-pair progress labels and missing node types use English", () => {
  assert.match(structuralGraphApp, /function getCommunityPairConstraintLabel\(kind: "together" \| "separate"\): string \{\s*return kind === "together" \? "co-membership constraint" : "separation constraint";/);
  assert.match(structuralGraphApp, /optimum with the \$\{getCommunityPairConstraintLabel\(kind\)\}/);
  assert.doesNotMatch(structuralGraphApp, /must-link|cannot-link/i);
  assert.match(structuralGraphApp, /tipo: node\.type \?\? "unspecified"/);
  assert.doesNotMatch(structuralGraphApp, /tipo: node\.type \?\? "unknown"/i);
});

test("typed-path counterfactual explains repeated-node routes without English walk labels", () => {
  assert.match(typedPathCounterfactualPanel, /Temporal diagnosis in the maximal declared graph/);
  assert.match(typedPathCounterfactualPanel, /The goal is reachable only by repeating nodes; no simple path exists/);
  assert.match(typedPathCounterfactualPanel, /The full sequence does not reach the goal, but some intermediate prefixes are possible/);
  assert.match(typedPathCounterfactualPanel, /Maximum reachable prefix · \{whyNot\.maximumPrefixLength\} steps · \{whyNot\.walk\.nodeIds\.length\} nodes/);
  assert.match(typedPathCounterfactualPanel, /temporalSemanticsLabel\(whyNot\.temporalSemantics\)/);
  assert.doesNotMatch(typedPathCounterfactualPanel, /(?:come walk|walk temporale|walk completa|Walk massima|ogni walk)/i);
  assert.match(structuralPanel, /maximumPrefixLength\} \{typedPathNoRouteCertificate\.maximumPrefixLength === 1 \? "step" : "steps"\}/);
});

test("s-plex summaries describe missing ties with correct singular and plural forms", () => {
  assert.match(structuralPanel, /safeMissingTieAllowance\(Number\(parameter\)\)/);
  assert.match(structuralPanel, /return describeKPlexMissingTieAllowance\(s\);/);
  assert.match(structuralPanel, /describeNonAdjacencyScope\(\)/);
  assert.match(structuralPanel, /\$: missingTieLimit = Math\.max\(0, Number\(parameter\) - 1\);/);
  assert.match(structuralPanel, /\{missingTieLimit\} \{missingTieLimit === 1 \? "pair" : "pairs"\}/);
  assert.doesNotMatch(structuralPanel, /non più di \{Math\.max\(0, Number\(parameter\) - 1\)\} membri/);
  assert.doesNotMatch(structuralPanel, /parameter\) - 1\)\} coppie/);
});

test("separator summaries distinguish solution count from the selected witness size", () => {
  // Separate tiles: how many optimal solutions exist vs. how many elements the selected one removes.
  assert.match(structuralPanel, /\{ label: edgeTask \? "Removed edges" : "Removed nodes", value: formatNumber\(resultSize, 0\)/);
  assert.match(structuralPanel, /\{ label: costTask \? "Minimum-cost solutions" : "Minimum solutions", value: formatNumber\(resultSets\.length, 0\)/);
  assert.doesNotMatch(structuralPanel, /countForm\(resultSets\.length, "separatore minimo"|countForm\(resultSets\.length, "taglio minimo"/);
});

test("analysis errors use a concise message with optional technical details", () => {
  assert.match(analysisErrorMessage, /Technical details/);
  assert.match(analysisErrorMessage, /<details>/);
  assert.match(analysisErrorMessage, /role="alert"/);
  for (const panel of analysisErrorPanels) {
    assert.match(panel, /AnalysisErrorMessage/, "analysis error panel should use the shared presentation");
  }
  assert.match(typedPathCounterfactualPanel, /\{:else if whyNotError\}\s*<AnalysisErrorMessage message=\{whyNotError\} \/>/);
});

test("the clique solver fallback error is English before shared error presentation", () => {
  assert.match(structuralGraphApp, /solverError = result\.Error \|\| "clingo worker error\."/);
  assert.match(structuralGraphApp, /Error: e\.message \|\| "clingo worker error\."/);
  assert.doesNotMatch(structuralGraphApp, /"Errore del worker clingo/i);
  assert.doesNotMatch(structuralGraphApp, /"Errore Clingo"/i);
});

test("invalid configuration and dataset JSON use English summaries with optional parser details", () => {
  assert.match(sandboxPage, /parseGraphJsonTexts\(configText, datasetText\)/);
  assert.match(sandboxPage, /errorMessage = error\.message/);
  assert.match(sandboxPage, /errorTechnicalDetails = error\.technicalDetails/);
  assert.doesNotMatch(sandboxPage, /errorMessage = error\?\.message \?\? "Invalid JSON"/);
  assert.match(jsonEditor, /<div id="graph-apply-error" class="error-box" role="alert">[\s\S]*?<summary>Technical details<\/summary>[\s\S]*?<pre>\{errorTechnicalDetails\}<\/pre>/);
});

test("the empty graph next step uses concise English data and mapping labels", () => {
  assert.match(structuralGraphApp, /Load the graph data from a JSON file or open a project; check the recognized fields and apply the network/);
  assert.match(structuralGraphApp, /Quick mapping recognizes the most common IDs and endpoints/);
  assert.match(jsonEditor, /<label for="graph-dataset">Graph data \(JSON\)<\/label>/);
});

test("weighted edge cuts explain cost mapping with visible field names", () => {
  assert.match(structuralPanel, /Minimizes the sum of the edge removal costs/);
  assert.match(structuralPanel, /In Data, open Advanced mapping and map "Edge removal cost" to a field with a positive integer for each edge/);
  assert.doesNotMatch(structuralPanel, /graphMapping\.edge\.removalCostField/);
});

test("integrity repair configuration paths stay optional and the primary guidance stays in English", () => {
  const repairStart = integrityPanel.indexOf("<strong>Minimum proposal not configured</strong>");
  const repairEnd = integrityPanel.indexOf("</div>", repairStart);
  assert.ok(repairStart >= 0 && repairEnd > repairStart);
  const repairHint = integrityPanel.slice(repairStart, repairEnd);
  assert.match(repairHint, /add candidate actions in the advanced JSON editor/);
  assert.doesNotMatch(repairHint, /graphIntegrity\.repairSuggestions/);
  const method = integrityPanel.slice(integrityPanel.indexOf("<MethodDetails>"), integrityPanel.indexOf("</MethodDetails>"));
  assert.match(method, /<code>graphIntegrity\.repairSuggestions<\/code>/, "the exact JSON path stays available in the method details");
});

test("counterfactual results explain their status without solver jargon", () => {
  assert.match(structuralCompletionPanel, /why an s-plex of value \{whyNot\.targetS\} cannot be obtained/);
  assert.match(structuralCompletionPanel, /why a k-core with threshold \{kCoreWhyNot\.targetK\} cannot be obtained/);
  assert.match(structuralPanel, /Target nodes not covered in the scenario/);
  assert.match(structuralPanel, /Coverage of the selected target/);
  assert.match(structuralPanel, /targetLabel="Threshold k"/);
  assert.match(structuralPanel, /targetLabel="Required value s"/);
  assert.doesNotMatch(structuralPanel, /Questi target|gruppo target|Copertura del target selezionato/);
  assert.doesNotMatch(structuralCompletionPanel, /certificato ASP/i);
  assert.match(typedPathCounterfactualPanel, /Computation time:/);
  assert.match(typedPathCounterfactualPanel, /All feasible minimum-cost combinations are shown/);
  assert.doesNotMatch(typedPathCounterfactualPanel, /Solver:|enumerate dal solver/i);
  assert.match(structuralCompletionPanel, /All minimum-cost proposals will be shown/);
  assert.doesNotMatch(structuralCompletionPanel, /saranno enumerati/i);
  assert.match(contextualPanel, /Show all maximum groups/);
  assert.match(contextualPanel, /Maximum groups listed/);
  assert.doesNotMatch(contextualPanel, /maximum groups enumerated/i);
});

test("structural counterfactual parsing failures use concise English messages", () => {
  assert.match(structuralGraphApp, /structuralKPlexCounterfactualError = "The result is not interpretable and was not shown\."/);
  assert.match(structuralGraphApp, /structuralKCoreCounterfactualError = "The result is not interpretable and was not shown\."/);
  assert.match(structuralGraphApp, /structuralKCoreMembershipCounterfactualError = "Could not verify all minimum-cost changes to include the selected node in the k-core; partial results are not shown\."/);
  assert.match(structuralGraphApp, /structuralKCoreMembershipCounterfactualError = "The proposal was not verified and was not shown\."/);
});

test("integrity implementation metadata stays behind an optional technical disclosure", () => {
  const method = integrityPanel.slice(integrityPanel.indexOf("<MethodDetails>"), integrityPanel.indexOf("</MethodDetails>"));
  assert.match(method, /<div class="asp-contract">\s*<strong>Diagnosis · \{integrityDiagnosisContract\.aspEncoding\}/);
  assert.equal((integrityPanel.match(/integrityDiagnosisContract\.aspEncoding/g) ?? []).length, 1, "the contract appears only in the method details");
});

test("counterfactual configuration guidance stays readable and keeps the JSON path optional", () => {
  assert.match(counterfactualConfigHint, /<summary>Field path in the JSON configuration<\/summary>/);
  assert.match(counterfactualConfigHint, /graphAnalysis\.counterfactuals\.edgeAdditions/);
  for (const panel of [structuralCompletionPanel, typedPathCounterfactualPanel, motifPanel, structuralPanel]) {
    assert.match(panel, /<CounterfactualConfigHint/);
    assert.doesNotMatch(panel, /graphAnalysis\.counterfactuals\.edgeAdditions/);
  }
  assert.match(structuralPanel, /same maximum cardinality as the overall result/);
});

test("the 3D graph navigation hint is localized", () => {
  assert.match(structuralGraphApp, /scene-nav-info/);
  assert.match(structuralGraphApp, /Drag to rotate · Use View to zoom/);
  assert.doesNotMatch(structuralGraphApp, /Rotella o clic centrale per zoomare|Tasto destro per spostare/);
});

test("the configured typeface is inherited by the graph workspace and analysis panels", () => {
  assert.match(structuralGraphApp, /\.app-root \{[\s\S]*?font-family: var\(--body-font, Arial, Helvetica, sans-serif\)/);
});

test("the node card uses English labels for its built-in graph fields", () => {
  assert.match(infoPanel, /<strong>Degree:<\/strong>/);
  assert.match(infoPanel, /active_from: "Active from"/);
  assert.match(infoPanel, /active_to: "Active until"/);
  assert.doesNotMatch(infoPanel, /<strong>Grado:<\/strong>/);
});
test("typed-motif evidence copy uses grammatical English for its mapping description", () => {
  assert.match(motifPanel, /Types and intervals follow the mapping and the motif schema/);
  assert.doesNotMatch(motifPanel, /Types and intervals follow the mapping the motif schema/);
});
