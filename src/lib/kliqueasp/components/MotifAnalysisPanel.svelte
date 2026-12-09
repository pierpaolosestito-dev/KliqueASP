<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import AnalysisCompletionStatus from "./AnalysisCompletionStatus.svelte";
  import AnalysisProjectionScopeSummary from "./AnalysisProjectionScopeSummary.svelte";
  import { DEFAULT_ANALYSIS_PROJECTION_SCOPE, type AnalysisProjectionScope } from "../graph/analysisProjectionScope.ts";
  import SolverDiagnosticsDetails from "./SolverDiagnosticsDetails.svelte";
  import ContextualCliquePanel from "./ContextualCliquePanel.svelte";
  import PanelHeaderActions from "./analysis/PanelHeaderActions.svelte";
  import MotifTab from "./motif/MotifTab.svelte";
  import SignedTriadTab from "./motif/SignedTriadTab.svelte";
  import type { ClingoInvocationStats, ClingoInvocationTiming, WorkerWasmMemoryStats } from "../workerDiagnostics";
  import type { GraphContextualCliqueConfig, GraphJsonScalar, GraphMotifTemplate } from "../graph/graphModel";
  import type { ContextualCliqueResult } from "../graph/contextualCliqueTask";
  import type { TypedMotifMatch, TypedMotifNearMatch, TypedMotifCounterfactual } from "../graph/motifTask";
  import type { TypedMotifCountPartitionProgress } from "../graph/motifCountTask";
  import type { SignedTriadResult } from "../graph/signedTriadTask";
  import type { SignedTriadScenarioComparison } from "../graph/signedTriadScenarioAnalysis";
  import type { ProvenanceMotifScenarioComparison } from "../graph/motifScenarioAnalysis";
  import { getMotifPanelHeading } from "./motifPanelHeading";

  export let open = false;
  export let compactModal = false;
  export let running = false;
  export let analysisScope: AnalysisProjectionScope = DEFAULT_ANALYSIS_PROJECTION_SCOPE;
  export let completionLabel = "";
  export let error = "";
  export let hasRun = false;
  export let templates: GraphMotifTemplate[] = [];
  export let selectedTemplateIndex = "0";
  export let selectedGroup = "";
  export let availableGroups: string[] = [];
  export let matches: TypedMotifMatch[] = [];
  export let scenarioComparisonAvailable = false;
  export let scenarioComparisonRequirementReason = "";
  export let provenanceScenarioCount = 0;
  export let scenarioComparisonProgress = "";
  export let scenarioComparisonError = "";
  export let scenarioComparison: ProvenanceMotifScenarioComparison | null = null;
  export let scenarioComparisonTimeMs: number | undefined;
  export let motifCount: string | undefined = undefined;
  export let motifCountHasRun = false;
  export let motifCountError = "";
  export let motifCountTimeMs: number | undefined;
  export let motifCountMaxDurationMs: number | undefined;
  export let motifCountProgress: TypedMotifCountPartitionProgress | undefined;
  export let motifCountNotice = "";
  export let nearMatches: TypedMotifNearMatch[] = [];
  export let nearMatchHasRun = false;
  export let nearMatchError = "";
  export let nearMatchTimeMs: number | undefined;
  export let counterfactualEnabled = false;
  export let counterfactuals: TypedMotifCounterfactual[] = [];
  export let counterfactualHasRun = false;
  export let counterfactualError = "";
  export let counterfactualTimeMs: number | undefined;
  export let counterfactualExcludedCandidateCount = 0;
  export let counterfactualCandidateCount = 0;
  export let timeMs: number | undefined;
  export let requirementsAvailable = false;
  export let requirementReasons: string[] = [];
  export let temporalRequirementsAvailable = false;
  export let temporalRequirementReasons: string[] = [];
  export let graphNodesCount = 0;
  export let graphEdgesCount = 0;
  export let edgeProvenanceBySourceId: Record<string, string> = {};
  export let edgeProvenanceReferencesBySourceId: Record<string, string[]> = {};
  export let workerWasmMemoryStats: WorkerWasmMemoryStats | null = null;
  export let clingoTiming: ClingoInvocationTiming | null = null;
  export let showClingoTiming: boolean = false;
  export let clingoStats: ClingoInvocationStats | null = null;
  export let showClingoStats: boolean = false;
  export let signedTriadsEnabled = false;
  export let signedTriadAttribute = "";
  export let signedTriadPositiveValues: GraphJsonScalar[] = [];
  export let signedTriadNegativeValues: GraphJsonScalar[] = [];
  export let signedTriadEdgeTypes: string[] = [];
  export let signedTriadRequirementsAvailable = false;
  export let signedTriadRequirementReasons: string[] = [];
  export let signedTriadGroup = "";
  export let signedTriadResults: SignedTriadResult[] = [];
  export let signedTriadHasRun = false;
  export let signedTriadError = "";
  export let signedTriadTimeMs: number | undefined;
  export let signedTriadFocusedKey = "";
  export let signedTriadScenarioComparisonAvailable = false;
  export let signedTriadScenarioComparisonRequirementReason = "";
  export let signedTriadScenarioComparison: SignedTriadScenarioComparison | null = null;
  export let signedTriadScenarioComparisonError = "";
  export let signedTriadScenarioComparisonProgress = "";
  export let signedTriadScenarioComparisonTimeMs: number | undefined;
  export let sourceIdByNodeId: Record<string, string> = {};
  export let nodeLabelById: Record<string, string> = {};
  export let contextualCliqueConfig: GraphContextualCliqueConfig | undefined = undefined;
  export let contextualCliqueAvailable = false;
  export let contextualCliqueRequirementReasons: string[] = [];
  export let contextualCliqueGroup = "";
  export let contextualCliqueEnumerateAllOptima = false;
  export let contextualCliqueResults: ContextualCliqueResult[] = [];
  export let contextualCliqueHasRun = false;
  export let contextualCliqueError = "";
  export let contextualCliqueTimeMs: number | undefined;
  export let activeAnalysisKind = "";


  $: panelHeading = getMotifPanelHeading({
    activeAnalysisKind,
    hasMotifTemplates: templates.length > 0,
    signedTriadsEnabled,
    contextualCliqueConfigured: Boolean(contextualCliqueConfig)
  });

  const dispatch = createEventDispatcher();
  let expanded = false;

  type MotifPanelTab = "motifs" | "triads" | "contextual";
  const tabLabels: Record<MotifPanelTab, string> = {
    motifs: "Motifs",
    triads: "Signed triads",
    contextual: "Contextual clique"
  };
  const motifAnalysisKinds = ["typedMotif", "motifScenarioComparison", "motifCount", "motifNearMatch", "motifCounterfactual"];
  $: availableTabs = [
    templates.length > 0 ? "motifs" : "",
    signedTriadsEnabled ? "triads" : "",
    contextualCliqueConfig ? "contextual" : ""
  ].filter(Boolean) as MotifPanelTab[];
  let activeTab: MotifPanelTab = "motifs";
  let tabButtons: Partial<Record<MotifPanelTab, HTMLButtonElement>> = {};
  /** The tab whose result is highlighted in the graph: only its selected row offers the 2D download. */
  let highlightOwner: MotifPanelTab | null = null;

  function tabForAnalysisKind(kind: string): MotifPanelTab | null {
    if (motifAnalysisKinds.includes(kind)) return "motifs";
    if (kind === "signedTriads" || kind === "signedTriadScenarioComparison") return "triads";
    if (kind === "contextualClique") return "contextual";
    return null;
  }

  function tabId(tab: MotifPanelTab): string {
    return `motif-panel-tab-${tab}`;
  }

  function tabPanelId(tab: MotifPanelTab): string {
    return `motif-panel-tabpanel-${tab}`;
  }

  // Open on the tab of the latest analysis, else keep the current tab, else the first available one.
  let previousOpen = false;
  let previousAnalysisKind = activeAnalysisKind;
  $: {
    const preferred = tabForAnalysisKind(activeAnalysisKind);
    const opening = open && !previousOpen;
    const kindChanged = activeAnalysisKind !== previousAnalysisKind;
    previousOpen = open;
    previousAnalysisKind = activeAnalysisKind;
    if ((opening || kindChanged) && preferred && availableTabs.includes(preferred)) activeTab = preferred;
    else if (!availableTabs.includes(activeTab) && availableTabs.length > 0) activeTab = availableTabs[0];
  }
  $: showTabs = availableTabs.length > 1;

  function selectTab(tab: MotifPanelTab, focus = false) {
    activeTab = tab;
    if (focus) tabButtons[tab]?.focus();
  }

  function handleTabKeydown(event: KeyboardEvent, tab: MotifPanelTab) {
    const index = availableTabs.indexOf(tab);
    let next: MotifPanelTab | undefined;
    if (event.key === "ArrowRight") next = availableTabs[(index + 1) % availableTabs.length];
    else if (event.key === "ArrowLeft") next = availableTabs[(index - 1 + availableTabs.length) % availableTabs.length];
    else if (event.key === "Home") next = availableTabs[0];
    else if (event.key === "End") next = availableTabs[availableTabs.length - 1];
    if (!next) return;
    event.preventDefault();
    selectTab(next, true);
  }

  /** Forwards an event of a tab and records which tab now owns the graph highlight. */
  function forward(owner: MotifPanelTab | null, type: string, event: CustomEvent) {
    if (owner) highlightOwner = owner;
    dispatch(type, event.detail);
  }

  function forwardClear(owner: MotifPanelTab, type: string) {
    if (highlightOwner === owner) highlightOwner = null;
    dispatch(type);
  }
</script>

{#if open}
  <section
    class="motif-panel"
    class:analysis-panel-expanded={expanded}
    role={compactModal ? "dialog" : undefined}
    aria-modal={compactModal ? "true" : undefined}
    aria-labelledby="motif-analysis-heading"
    tabindex="-1"
  >
    <header class="panel-header">
      <div class="panel-title">
        <h3 id="motif-analysis-heading">{panelHeading}</h3>
        <p class="panel-question">Which relational structures does the network contain, and where?</p>
      </div>
      <PanelHeaderActions title={panelHeading} bind:expanded on:close={() => dispatch("close")} />
    </header>

    <AnalysisProjectionScopeSummary scope={analysisScope} />
    <AnalysisCompletionStatus label={completionLabel} />

    {#if showTabs}
      <div class="panel-tabs" role="tablist" aria-label={`${panelHeading}: analyses`}>
        {#each availableTabs as tab (tab)}
          <button
            type="button"
            role="tab"
            id={tabId(tab)}
            aria-selected={activeTab === tab}
            aria-controls={tabPanelId(tab)}
            tabindex={activeTab === tab ? 0 : -1}
            bind:this={tabButtons[tab]}
            on:click={() => selectTab(tab)}
            on:keydown={(event) => handleTabKeydown(event, tab)}
          >{tabLabels[tab]}</button>
        {/each}
      </div>
    {/if}

    {#if templates.length > 0}
      <div
        class="panel-tabpanel"
        id={tabPanelId("motifs")}
        role={showTabs ? "tabpanel" : undefined}
        aria-labelledby={showTabs ? tabId("motifs") : undefined}
        hidden={showTabs && activeTab !== "motifs"}
      >
        <MotifTab
          {running}
          {activeAnalysisKind}
          highlightActive={highlightOwner === "motifs"}
          {error}
          {hasRun}
          {templates}
          bind:selectedTemplateIndex
          bind:selectedGroup
          {availableGroups}
          {matches}
          {scenarioComparisonAvailable}
          {scenarioComparisonRequirementReason}
          {provenanceScenarioCount}
          {scenarioComparisonProgress}
          {scenarioComparisonError}
          {scenarioComparison}
          {scenarioComparisonTimeMs}
          {motifCount}
          {motifCountHasRun}
          {motifCountError}
          {motifCountTimeMs}
          {motifCountMaxDurationMs}
          {motifCountProgress}
          {motifCountNotice}
          {nearMatches}
          {nearMatchHasRun}
          {nearMatchError}
          {nearMatchTimeMs}
          {counterfactualEnabled}
          {counterfactuals}
          {counterfactualHasRun}
          {counterfactualError}
          {counterfactualTimeMs}
          {counterfactualExcludedCandidateCount}
          {counterfactualCandidateCount}
          {timeMs}
          {requirementsAvailable}
          {requirementReasons}
          {temporalRequirementsAvailable}
          {temporalRequirementReasons}
          {graphNodesCount}
          {graphEdgesCount}
          {edgeProvenanceBySourceId}
          {edgeProvenanceReferencesBySourceId}
          on:run
          on:compareScenarios
          on:inspectScenarioMatch={(event) => forward("motifs", "inspectScenarioMatch", event)}
          on:count
          on:cancelCount
          on:diagnose
          on:counterfactual
          on:clear={() => forwardClear("motifs", "clear")}
          on:openData
          on:highlight={(event) => forward("motifs", "highlight", event)}
          on:highlightNearMatch={(event) => forward("motifs", "highlightNearMatch", event)}
          on:highlightCounterfactual={(event) => forward("motifs", "highlightCounterfactual", event)}
          on:export2D={(event) => dispatch("export2D", event.detail)}
        >
          <svelte:fragment slot="diagnostics">
            <SolverDiagnosticsDetails {workerWasmMemoryStats} {clingoTiming} {showClingoTiming} {clingoStats} {showClingoStats} />
          </svelte:fragment>
        </MotifTab>
      </div>
    {:else if ["typedMotif", "motifScenarioComparison", "motifCount", "motifNearMatch", "motifCounterfactual"].includes(activeAnalysisKind) || (!activeAnalysisKind && !signedTriadsEnabled && !contextualCliqueConfig)}
      <div class="readiness empty-motif-configuration" role="status">
        <p>No typed motif is configured. To start a motif analysis, add a template in Data.</p>
        <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Configure motifs in Data</button>
      </div>
    {/if}

    {#if signedTriadsEnabled}
      <div
        class="panel-tabpanel"
        id={tabPanelId("triads")}
        role={showTabs ? "tabpanel" : undefined}
        aria-labelledby={showTabs ? tabId("triads") : undefined}
        hidden={showTabs && activeTab !== "triads"}
      >
        <SignedTriadTab
          {running}
          {activeAnalysisKind}
          highlightActive={highlightOwner === "triads"}
          {provenanceScenarioCount}
          {availableGroups}
          {graphNodesCount}
          {graphEdgesCount}
          {signedTriadAttribute}
          {signedTriadPositiveValues}
          {signedTriadNegativeValues}
          {signedTriadEdgeTypes}
          {signedTriadRequirementsAvailable}
          {signedTriadRequirementReasons}
          bind:signedTriadGroup
          {signedTriadResults}
          {signedTriadHasRun}
          {signedTriadError}
          {signedTriadTimeMs}
          {signedTriadFocusedKey}
          {signedTriadScenarioComparisonAvailable}
          {signedTriadScenarioComparisonRequirementReason}
          {signedTriadScenarioComparison}
          {signedTriadScenarioComparisonError}
          {signedTriadScenarioComparisonProgress}
          {signedTriadScenarioComparisonTimeMs}
          {sourceIdByNodeId}
          {nodeLabelById}
          on:runSignedTriads
          on:compareSignedTriadScenarios
          on:inspectSignedTriadScenarioWitness={(event) => forward("triads", "inspectSignedTriadScenarioWitness", event)}
          on:clearSignedTriads={() => forwardClear("triads", "clearSignedTriads")}
          on:highlightSignedTriad={(event) => forward("triads", "highlightSignedTriad", event)}
          on:focusSignedTriad={(event) => forward("triads", "focusSignedTriad", event)}
          on:clearSignedTriadFocus
          on:openData
          on:export2D={(event) => dispatch("export2D", event.detail)}
        >
          <svelte:fragment slot="diagnostics">
            <SolverDiagnosticsDetails {workerWasmMemoryStats} {clingoTiming} {showClingoTiming} {clingoStats} {showClingoStats} />
          </svelte:fragment>
        </SignedTriadTab>
      </div>
    {/if}

    {#if contextualCliqueConfig}
      <div
        class="panel-tabpanel"
        id={tabPanelId("contextual")}
        role={showTabs ? "tabpanel" : undefined}
        aria-labelledby={showTabs ? tabId("contextual") : undefined}
        hidden={showTabs && activeTab !== "contextual"}
      >
        <ContextualCliquePanel
          config={contextualCliqueConfig}
          running={running}
          available={contextualCliqueAvailable}
          requirementReasons={contextualCliqueRequirementReasons}
          bind:selectedGroup={contextualCliqueGroup}
          bind:enumerateAllOptima={contextualCliqueEnumerateAllOptima}
          results={contextualCliqueResults}
          hasRun={contextualCliqueHasRun}
          error={contextualCliqueError}
          timeMs={contextualCliqueTimeMs}
          graphNodesCount={graphNodesCount}
          graphEdgesCount={graphEdgesCount}
          highlightActive={highlightOwner === "contextual"}
          {availableGroups}
          {nodeLabelById}
          on:run={(event) => dispatch("runContextualClique", event.detail)}
          on:clear={() => forwardClear("contextual", "clearContextualClique")}
          on:criteriaChange={() => dispatch("clearContextualClique")}
          on:highlight={(event) => forward("contextual", "highlightContextualClique", event)}
          on:openData={() => dispatch("openData")}
          on:export2D={(event) => dispatch("export2D", event.detail)}
        >
          <svelte:fragment slot="diagnostics">
            <SolverDiagnosticsDetails {workerWasmMemoryStats} {clingoTiming} {showClingoTiming} {clingoStats} {showClingoStats} />
          </svelte:fragment>
        </ContextualCliquePanel>
      </div>
    {/if}
  </section>
{/if}

<style>
  .motif-panel {
    position: absolute;
    top: var(--solver-top);
    right: var(--solver-right);
    z-index: var(--solver-z);
    display: flex;
    flex-direction: column;
    gap: var(--kq-space-3);
    width: var(--solver-width);
    max-height: var(--solver-max-height);
    overflow: auto;
    box-sizing: border-box;
    padding: var(--solver-padding);
    border-radius: var(--solver-radius);
    background: var(--solver-bg);
    box-shadow: var(--solver-shadow);
    color: var(--kq-ink);
    font: var(--kq-text-md)/1.45 var(--kq-font);
  }

  .motif-panel.analysis-panel-expanded {
    width: min(720px, calc(100vw - 24px));
  }

  .panel-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--kq-space-2);
  }

  .panel-title {
    display: grid;
    gap: 2px;
    min-width: 0;
  }

  h3 {
    margin: 0;
    font: 650 var(--kq-text-lg)/1.3 var(--kq-font);
  }

  .panel-question {
    margin: 0;
    color: var(--kq-ink-muted);
  }

  .panel-tabs {
    display: flex;
    gap: 2px;
    border-bottom: 1px solid var(--kq-border);
  }

  .panel-tabs button {
    margin-bottom: -1px;
    padding: 6px 10px;
    border: 1px solid transparent;
    border-bottom: 2px solid transparent;
    border-radius: var(--kq-radius-sm) var(--kq-radius-sm) 0 0;
    background: transparent;
    color: var(--kq-ink-muted);
    font: 600 var(--kq-text-md)/1.3 var(--kq-font);
    cursor: pointer;
  }

  .panel-tabs button:hover {
    background: var(--kq-surface-sunken);
    color: var(--kq-ink);
  }

  .panel-tabs button[aria-selected="true"] {
    border-bottom-color: var(--kq-accent);
    color: var(--kq-accent);
  }

  .panel-tabs button:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: -2px;
  }

  .panel-tabpanel {
    min-width: 0;
  }

  .panel-tabpanel[hidden] {
    display: none;
  }

  .readiness {
    display: grid;
    gap: var(--kq-space-2);
    padding: var(--kq-space-2);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface-sunken);
  }

  .empty-motif-configuration p {
    margin: 0;
  }

  .readiness-action {
    justify-self: start;
    min-height: 30px;
    padding: 5px 8px;
    border: 1px solid var(--kq-border-strong);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: var(--kq-ink);
    font: inherit;
    font-weight: 650;
    cursor: pointer;
  }

  .readiness-action:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: 2px;
  }

  @media (max-width: 1280px) {
    .motif-panel {
      right: 12px;
      width: min(var(--solver-width), calc(100vw - 24px));
      top: calc(var(--toolbar-top) + var(--toolbar-height, 180px) + 10px);
      max-height: calc(100vh - var(--toolbar-height, 180px) - var(--toolbar-top) - 20px - var(--mobile-status-reserve, 48px));
    }

    .motif-panel.analysis-panel-expanded {
      width: min(720px, calc(100vw - 24px));
    }
  }
</style>
