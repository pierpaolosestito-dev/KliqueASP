import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readMotifPanelSource } from "./helpers/motifPanelSource.mjs";
import { readStructuralPanelSource } from "./helpers/structuralPanelSource.mjs";

const [solverPanel, contextualPanel, graphExportPanel, motifPanel, provenancePanel, graphApp, structuralCompletionPanel, typedPathCounterfactualPanel, structuralPanel, infoPanel] = await Promise.all([
  readFile(new URL("../src/lib/kliqueasp/components/SolverPanel.svelte", import.meta.url), "utf8"),
  readFile(new URL("../src/lib/kliqueasp/components/ContextualCliquePanel.svelte", import.meta.url), "utf8"),
  readFile(new URL("../src/lib/kliqueasp/components/Graph2DExportPanel.svelte", import.meta.url), "utf8"),
  readMotifPanelSource(),
  readFile(new URL("../src/lib/kliqueasp/components/ProvenanceScenarioAnalysisPanel.svelte", import.meta.url), "utf8"),
  readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8"),
  readFile(new URL("../src/lib/kliqueasp/components/StructuralCompletionCounterfactualPanel.svelte", import.meta.url), "utf8"),
  readFile(new URL("../src/lib/kliqueasp/components/TypedPathCounterfactualPanel.svelte", import.meta.url), "utf8"),
  readStructuralPanelSource(),
  readFile(new URL("../src/lib/kliqueasp/components/InfoPanel.svelte", import.meta.url), "utf8")
]);

test("clique empty state distinguishes no results, stale group scope, and client-side filters", () => {
  assert.match(solverPanel, /cliqueAnalysisCompleted = Boolean\(completionLabel\) \|\| stats\?\.timeMs !== undefined/);
  assert.match(solverPanel, /grouped\.length === 0 && cliqueAnalysisCompleted/);
  assert.match(solverPanel, /The selected group differs from the analyzed one\. Recompute to update the results\./);
  assert.match(solverPanel, /The minimum size or the result filters exclude all the cliques found\./);
  assert.match(solverPanel, /function resetResultFilters\(\)[\s\S]*?minSize = MIN_LISTED_CLIQUE_SIZE;[\s\S]*?showOnlyMaximum = false;[\s\S]*?filterBySelectedNode = false;/);
  assert.match(solverPanel, /Remove result filters/);
});

test("empty contextual-clique outcome points to its configurable threshold and data mapping", () => {
  assert.match(contextualPanel, /Lower the minimum size or review, in Data, the node types and relationships used to define the context/);
  assert.match(contextualPanel, /class="readiness-action" on:click=\{\(\) => dispatch\("openData"\)\}>Review configuration/);
});

test("an unconfigured motif analysis points to motif configuration in Data", () => {
  const emptyConfiguration = motifPanel.indexOf('{:else if ["typedMotif", "motifScenarioComparison", "motifCount", "motifNearMatch", "motifCounterfactual"]');
  const emptyMessage = motifPanel.indexOf("No typed motif is configured", emptyConfiguration);
  const openDataAction = motifPanel.indexOf(
    'on:click={() => dispatch("openData")}>Configure motifs in Data</button>',
    emptyMessage
  );
  const contextualPanel = motifPanel.indexOf("{#if contextualCliqueConfig}", emptyConfiguration);

  assert.ok(emptyConfiguration >= 0 && emptyMessage > emptyConfiguration);
  assert.ok(openDataAction > emptyMessage && openDataAction < contextualPanel,
    "the action must be in the no-motif state and before the independent relational analyses");
  assert.match(motifPanel, /empty-motif-configuration" role="status"/);
  assert.match(motifPanel, /\(!activeAnalysisKind && !signedTriadsEnabled && !contextualCliqueConfig\)/,
    "the state must not confuse missing motifs with available triads or contextual cliques");
});

test("oversized graph export explains a recovery step for each export scope", () => {
  assert.match(graphExportPanel, /Preview suspended because of the result size/);
  assert.match(graphExportPanel, /mode === "projection" && hasWitness/);
  assert.match(graphExportPanel, /Narrow the filters in View or choose “Selected result only”/);
  assert.match(graphExportPanel, /Narrow the analysis scope, run it again and reopen this window/);
});

test("empty triad and scenario results point to their relevant graph configuration", () => {
  assert.match(motifPanel, /signedTriadHasRun && !signedTriadError && signedTriadResults\.length === 0/);
  assert.match(motifPanel, /check the current filters and the mapping of polarity and edge types/);
  assert.match(motifPanel, /dispatch\("openData"\)\}>Review Data and mapping/);
  assert.match(provenancePanel, /If the outcome is unexpected, review the scenarios, the candidate groups, and the applied filters/);
  assert.match(provenancePanel, /dispatch\("openData"\)\}>Review scenarios and data/);
  assert.match(motifPanel, /No role assignment realizes the motif in any of the declared scenarios\.<\/p>\s*<button type="button" class="readiness-action" on:click=\{\(\) => dispatch\("openData"\)\}>Review motif and scenarios in Data<\/button>/);
  assert.match(graphApp, /<ProvenanceScenarioAnalysisPanel[\s\S]*?on:openData=\{openDataPanel\}/);

  const triadComparisonEmpty = motifPanel.indexOf("{#if signedTriadScenarioComparison.memberships.length === 0}");
  const triadComparisonNonEmpty = motifPanel.indexOf("{:else}", triadComparisonEmpty);
  const triadRecovery = motifPanel.indexOf("Review types, polarity, and scenarios in Data", triadComparisonEmpty);
  assert.ok(triadComparisonEmpty >= 0 && triadRecovery > triadComparisonEmpty && triadRecovery < triadComparisonNonEmpty,
    "a triad comparison without results must offer an action in the same empty state");
  assert.match(motifPanel, /on:click=\{\(\) => dispatch\("openData"\)\}>Review types, polarity, and scenarios in Data<\/button>/);
  assert.match(graphApp, /on:openData=\{\(\) => \{\s*openDataPanel\(\);/);
});

test("an empty k-core points to the threshold and projection settings to review", () => {
  const kCoreEmpty = structuralPanel.indexOf('{#if resultEmpty}\n    <p class="empty">The k-core is empty for this threshold.</p>');
  const kCoreEmptyState = structuralPanel.indexOf('<small class="empty-next-step">Review the value of k, the group and the filters, then run the analysis again.</small>', kCoreEmpty);
  const kCoreEmptyBranch = structuralPanel.indexOf("{#if explainKCoreExclusions}", kCoreEmpty);
  assert.ok(kCoreEmpty >= 0 && kCoreEmptyState > kCoreEmpty && kCoreEmptyState < kCoreEmptyBranch,
    "the next step must appear in the empty k-core state, before the certificate details");
});

test("an empty dominating-set target domain points to its group mapping and filters", () => {
  const emptyWitnessBranch = structuralPanel.indexOf('<p class="empty">There are no selected nodes: the target domain is empty.</p>');
  const nextStep = structuralPanel.indexOf(
    "If you expected nodes to cover, review the target group and the filters in View, or check the group mapping in Data.",
    emptyWitnessBranch
  );
  const openDataAction = structuralPanel.indexOf('on:click={() => dispatch("openData")}>Review the groups in Data</button>', nextStep);
  const resultsBranch = structuralPanel.indexOf("{:else}", emptyWitnessBranch);

  assert.ok(emptyWitnessBranch >= 0 && nextStep > emptyWitnessBranch && openDataAction > nextStep && openDataAction < resultsBranch,
    "the remedy must appear only in the empty dominating-set outcome, before the result list");
});

test("an empty s-plex domain explains how to change candidates and review group mapping", () => {
  const emptyWitness = structuralPanel.indexOf("No node was returned in the result.");
  const domainNextStep = structuralPanel.indexOf("The candidate domain contains no nodes.", emptyWitness);
  const groupNextStep = structuralPanel.indexOf(
    "If you expected nodes, change the group or remove the filters; if the expected group does not appear, check the mapping in Data.",
    domainNextStep
  );
  const openDataAction = structuralPanel.indexOf(
    'on:click={() => dispatch("openData")}>Review the groups in Data</button>',
    groupNextStep
  );
  const resultsBranch = structuralPanel.indexOf("{:else}", emptyWitness);

  assert.ok(emptyWitness >= 0 && domainNextStep > emptyWitness && groupNextStep > domainNextStep);
  assert.ok(openDataAction > groupNextStep && openDataAction < resultsBranch,
    "the next step must belong only to the empty s-plex and maximal states");
});

test("an empty s-plex membership domain explains how to restore eligible nodes", () => {
  const membershipDomain = structuralPanel.indexOf("No node belongs to the candidate domain of the current group.");
  const nextStep = structuralPanel.indexOf("If you expected nodes, review the group and the filters, then recompute the maximum s-plex.", membershipDomain);
  const membershipError = structuralPanel.indexOf("{#if kPlexMembershipDiagnosisError}", membershipDomain);

  assert.ok(membershipDomain >= 0 && nextStep > membershipDomain && membershipError > nextStep,
    "the hint must belong to the no-candidate-nodes state and precede the diagnosis error messages");
});

test("an isolated node distinguishes the current projection from the source graph", () => {
  const emptyNeighbors = infoPanel.indexOf("No neighbors in the current projection.");
  const nextStep = infoPanel.indexOf("If you expected connections, widen the projection or review the filters in View.");
  const neighborList = infoPanel.indexOf("{:else}", emptyNeighbors);
  assert.ok(emptyNeighbors >= 0 && nextStep > emptyNeighbors && neighborList > nextStep,
    "the hint must apply only to the no-neighbors state, before the ordinary list");
});

test("empty structural scenario comparisons point to the relevant candidate and threshold settings", () => {
  const kCoreEmpty = structuralPanel.indexOf("<p class=\"empty\">No node appears in a scenario's k-core.</p>");
  const kCoreNextStep = structuralPanel.indexOf("If you expected it, reduce k or review the group, filters, and time window, then repeat the comparison.");
  const kPlexEmpty = structuralPanel.indexOf('<p class="empty">No candidate node in the compared scenarios.</p>');
  const kPlexNextStep = structuralPanel.indexOf("If you expected comparable nodes, widen the candidate group or review the filters and threshold s, then repeat the comparison.");
  const dominatingEmpty = structuralPanel.indexOf('<p class="empty">There are no nodes eligible as candidates in at least one scenario.</p>');
  const dominatingNextStep = structuralPanel.indexOf("Review the candidate group, the target group, and the scenario filters, then repeat the comparison.");

  assert.ok(kCoreEmpty >= 0 && kCoreNextStep > kCoreEmpty);
  assert.ok(kPlexEmpty >= 0 && kPlexNextStep > kPlexEmpty);
  assert.ok(dominatingEmpty >= 0 && dominatingNextStep > dominatingEmpty);
});

test("an empty scenario-component comparison names its local settings to review", () => {
  const componentEmpty = structuralPanel.indexOf("{#if provenanceComponentComparison.memberships.length === 0}");
  const componentNextStep = structuralPanel.indexOf(
    "If you expected other nodes, review the reference, the candidate group, and the scenario filters, then repeat the comparison.",
    componentEmpty
  );
  const componentResults = structuralPanel.indexOf("{:else}", componentEmpty);

  assert.ok(componentEmpty >= 0 && componentNextStep > componentEmpty && componentResults > componentNextStep,
    "il suggerimento deve appartenere allo stato senza nodi candidati e non comparire con risultati presenti");
});

test("counterfactual results without a solution link directly to candidate configuration", () => {
  assert.match(structuralCompletionPanel, /\{#if proposals\.length === 0\}[\s\S]*?dispatch\("openData"\)\}>Review candidate edges<\/button>/);
  assert.match(typedPathCounterfactualPanel, /\{#if proposals\.length === 0\}[\s\S]*?dispatch\("openData"\)\}>Review candidate edges in Data<\/button>/);
  assert.match(motifPanel, /counterfactualHasRun && counterfactuals\.length === 0[\s\S]*?dispatch\("openData"\)\}>Review candidates and motif constraints<\/button>/);
});

test("an unavailable s-plex membership counterfactual links to its candidate-edge configuration", () => {
  const notFoundStart = structuralPanel.indexOf('{:else if kPlexMembershipCounterfactual?.status === "not-found"}');
  const notFoundEnd = structuralPanel.indexOf("\n  {/if}", notFoundStart);
  const notFoundState = structuralPanel.slice(notFoundStart, notFoundEnd);

  assert.ok(notFoundStart >= 0 && notFoundEnd > notFoundStart);
  assert.match(notFoundState, /The result holds for the configured candidate edges and costs\./);
  assert.match(notFoundState, /dispatch\("openData"\)\}>Review candidate edges in Data<\/button>/);
});
