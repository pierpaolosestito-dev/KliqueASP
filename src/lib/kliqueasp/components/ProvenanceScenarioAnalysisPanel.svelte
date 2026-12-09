<script lang="ts">
  import type { GraphViewFilterSnapshot } from "../graph/graphViewFilters.ts";
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "../graph/formatNumber.ts";
  import { displayNodeResultLabel } from "../graph/nodeResultLabel.ts";
  import { getOwnRecordValue } from "../graph/recordUtils";
  import { downloadCsvText } from "../csvExport";
  import AnalysisErrorMessage from "./AnalysisErrorMessage.svelte";
  import AnalysisCompletionStatus from "./AnalysisCompletionStatus.svelte";
  import ResultListPager from "./ResultListPager.svelte";
  import GraphFilterSummary from "./GraphFilterSummary.svelte";
  import PanelHeaderActions from "./analysis/PanelHeaderActions.svelte";
  import ResultStatus from "./analysis/ResultStatus.svelte";
  import ResultActions from "./analysis/ResultActions.svelte";
  import MethodDetails from "./analysis/MethodDetails.svelte";
  import StatTiles from "./charts/StatTiles.svelte";
  import BarList from "./charts/BarList.svelte";
  import SegmentedBar from "./charts/SegmentedBar.svelte";
  import PresenceMatrix from "./charts/PresenceMatrix.svelte";
  import {
    buildProvenanceScenarioCliqueCsv,
    type ProvenanceScenarioCliqueComparison,
    type ProvenanceScenarioCliqueMembership
  } from "../graph/provenanceScenarioAnalysis";
  import {
    buildScenarioCliquePresenceRows,
    summarizeScenarioCliquePresence
  } from "../graph/provenanceScenarioCliquePresence.ts";

  const panelTitle = "Maximum clique comparison";

  export let open = false;
  export let compactModal = false;
  export let running = false;
  /** True only while this panel's comparison runs; other solver tasks must not hide its result. */
  export let comparisonRunning: boolean | null = null;
  export let progress = "";
  export let error = "";
  export let completionLabel = "";
  export let comparison: ProvenanceScenarioCliqueComparison | null = null;
  export let nodeLabels: Record<string, string> = {};
  export let sourceIdByNodeId: Record<string, string> = {};
  export let highlightedNodeIds: string[] = [];
  export let selectedGroup = "";
  export let confidenceThreshold: number | null = null;
  export let timelineWindow = "";
  export let viewFilters: GraphViewFilterSnapshot = { types: [], groups: [] };
  /** Optional: why the comparison cannot run now (e.g. fewer than two scenarios). Empty when ready. */
  export let blocker = "";

  const dispatch = createEventDispatcher();
  const scenarioPageSize = 20;
  const membershipPageSize = 100;
  let expanded = false;
  let visibleScenarioLimit = scenarioPageSize;
  let visibleMembershipLimit = membershipPageSize;
  let selectedMembershipNodeId = "";
  let previousComparison = comparison;
  $: if (comparison !== previousComparison) {
    previousComparison = comparison;
    visibleScenarioLimit = scenarioPageSize;
    visibleMembershipLimit = membershipPageSize;
    selectedMembershipNodeId = "";
  }
  $: visibleScenarios = comparison?.scenarios.slice(0, visibleScenarioLimit) ?? [];
  $: presenceRows = comparison ? buildScenarioCliquePresenceRows(comparison) : [];
  $: sortedMemberships = presenceRows.map((row) => row.membership);
  $: visibleMemberships = sortedMemberships.slice(0, visibleMembershipLimit);
  $: candidateDomainDeclared = comparison?.scenarios.some((scenario) => scenario.candidateNodeCount !== undefined) ?? false;
  $: exhaustive = comparison?.worldAssumption === "finite-exhaustive-worlds";
  $: presence = comparison ? summarizeScenarioCliquePresence(comparison) : { presentInAll: 0, presentInSome: 0, neverSelected: 0 };
  $: scenarioLabelById = new Map((comparison?.scenarios ?? []).map((scenario) => [scenario.scenarioId, scenario.scenarioLabel]));

  $: resultState = (comparisonRunning ?? running) ? "running" : error ? "error" : comparison ? "done" : "idle";

  function displayNode(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabels, sourceIdByNodeId);
  }

  function shortNodeLabel(nodeId: string): string {
    return getOwnRecordValue<string>(nodeLabels, nodeId)?.trim() ||
      getOwnRecordValue<string>(sourceIdByNodeId, nodeId) ||
      nodeId;
  }

  function highlightNode(nodeId: string) {
    selectedMembershipNodeId = nodeId;
    dispatch("highlight", [nodeId]);
  }

  function selectMatrixRow(event: CustomEvent<{ id: string }>) {
    const index = sortedMemberships.findIndex((membership) => membership.nodeId === event.detail.id);
    if (index >= visibleMembershipLimit) {
      visibleMembershipLimit = Math.ceil((index + 1) / membershipPageSize) * membershipPageSize;
    }
    highlightNode(event.detail.id);
  }

  function isMembershipRowSelected(nodeId: string): boolean {
    return selectedMembershipNodeId === nodeId &&
      highlightedNodeIds.length === 1 && highlightedNodeIds[0] === nodeId;
  }

  function membershipStatus(membership: ProvenanceScenarioCliqueMembership): string {
    if (membership.optimalAnswerSetCount > 0 && membership.stableAcrossEveryOptimalAnswerSet) {
      return "Present in all maximum cliques of every scenario";
    }
    if (exhaustive) {
      return membership.optimalAnswerSetCount === 0
        ? "Candidate but never present in a maximum clique"
        : "Present in at least one maximum clique, but not in all";
    }
    return membership.optimalAnswerSetCount === 0 ? "Never present in a maximum clique" : "Not present in all maximum cliques";
  }

  function exportComparison() {
    if (!comparison) return;
    downloadCsvText("clique_scenario_stability.csv", buildProvenanceScenarioCliqueCsv(
      comparison,
      nodeLabels,
      selectedGroup,
      confidenceThreshold,
      timelineWindow,
      viewFilters
    ));
  }

  $: presenceParts = [
    { id: "all", label: "Present in all maximum cliques of every scenario", value: presence.presentInAll, tone: "positive" as const },
    { id: "some", label: exhaustive ? "Present in at least one maximum clique but not in all" : "In some maximum cliques, not present in all maximum cliques", value: presence.presentInSome, tone: "bar" as const },
    { id: "never", label: exhaustive ? "Candidates never selected" : "Never selected", value: presence.neverSelected, tone: "neutral" as const }
  ];

  $: summaryTiles = comparison
    ? [
        { label: "Scenarios", value: formatNumber(comparison.scenarioCount) },
        { label: "Maximum cliques computed", value: formatNumber(comparison.totalOptimalAnswerSetCount) },
        { label: "Nodes compared", value: formatNumber(comparison.memberships.length) }
      ]
    : [];

  $: scenarioBars = (comparison?.scenarios ?? []).map((scenario) => ({
    id: scenario.scenarioId,
    label: scenario.scenarioLabel,
    value: scenario.maximumCliqueSize,
    valueLabel: `${scenario.maximumCliqueSize} · ${scenario.maximumCliqueCount} tied`,
    title: `${scenario.scenarioLabel}: maximum size ${scenario.maximumCliqueSize} · ${scenario.maximumCliqueCount} tied solutions`
  }));

  $: matrixRows = presenceRows.map((row) => ({
    id: row.nodeId,
    label: shortNodeLabel(row.nodeId),
    cells: row.cells,
    title: `${displayNode(row.nodeId)}: present in ${row.membership.scenarioSupportCount}/${comparison?.scenarioCount ?? 0} scenarios · ${row.membership.optimalAnswerSetCount}/${row.membership.totalOptimalAnswerSetCount} maximum cliques`
  }));
  $: matrixColumns = (comparison?.scenarios ?? []).map((scenario) => scenario.scenarioLabel);
  $: matrixSelectedId = selectedMembershipNodeId && isMembershipRowSelected(selectedMembershipNodeId) ? selectedMembershipNodeId : "";
</script>

{#if open}
  <section
    class="scenario-comparison-panel"
    class:analysis-panel-expanded={expanded}
    role={compactModal ? "dialog" : undefined}
    aria-modal={compactModal ? "true" : undefined}
    aria-labelledby="scenario-comparison-title"
    tabindex="-1"
  >
    <header>
      <div>
        <h3 id="scenario-comparison-title">Maximum clique comparison</h3>
        {#if exhaustive}
          <p>Compares node presence in maximum cliques across the configured scenarios.</p>
        {:else}
          <p>Compares the maximum cliques computed separately for each configured scenario.</p>
        {/if}
      </div>
      <PanelHeaderActions title={panelTitle} bind:expanded on:close={() => dispatch("close")} />
    </header>

    <section class="panel-section" aria-labelledby="scenario-comparison-configure-heading">
      <h4 id="scenario-comparison-configure-heading" class="section-heading">Configure</h4>
      <p class="configure-note">Uses the current clique group, time window, confidence threshold and view filters.</p>
      {#if blocker}
        <div id="scenario-comparison-readiness" class="requirements" role="status" aria-live="polite">
          <span>{blocker}</span>
          <button type="button" on:click={() => dispatch("openData")}>Open Data and configuration</button>
        </div>
      {/if}
      <button
        type="button"
        class="run"
        aria-describedby={blocker ? "scenario-comparison-readiness" : running ? "analysis-in-progress-status" : undefined}
        disabled={running || Boolean(blocker)}
        on:click={() => dispatch("run")}
      >{running ? "Comparing…" : comparison ? "Compare again" : "Compare"}</button>
    </section>

    <section class="panel-section" aria-labelledby="scenario-comparison-result-heading">
      <h4 id="scenario-comparison-result-heading" class="section-heading">Result</h4>

      {#if resultState === "running"}
        <ResultStatus state="running" message={progress || "Computing maximum cliques per scenario…"} />
      {:else if resultState === "error"}
        <ResultStatus state="error" message="The comparison failed: no result is shown.">
          <AnalysisErrorMessage message={error} />
        </ResultStatus>
      {:else if resultState === "idle"}
        <ResultStatus state="idle" message="Not run yet. Compare computes the maximum cliques of every scenario and shows which nodes stay in them." />
      {/if}

      <AnalysisCompletionStatus label={completionLabel} />

      {#if comparison && !error && !running}
        <StatTiles items={summaryTiles} ariaLabel="Summary of the scenario comparison" />

        <div class="chart-block" role="status" aria-label="Summary of presence in maximum cliques">
          <h5>Nodes by presence in maximum cliques</h5>
          <SegmentedBar parts={presenceParts} unit="nodes" ariaLabel="Nodes by presence in the maximum cliques of the scenarios" />
        </div>

        <div class="context">
          <span>Clique group: {selectedGroup || "all"}</span>
          <span>Confidence threshold: {confidenceThreshold ?? "inactive"}</span>
          {#if timelineWindow}<span>Time window: {timelineWindow}</span>{/if}
          <GraphFilterSummary types={viewFilters.types} groups={viewFilters.groups} degreeFilters={viewFilters.degreeFilters} />
        </div>

        <section class="chart-block scenario-list" aria-label="Results per scenario">
          <h5>Maximum clique size per scenario</h5>
          <BarList
            items={scenarioBars}
            ariaLabel="Maximum clique size per scenario, with the number of tied solutions"
            labelHeader="Scenario"
            valueHeader="Maximum size · tied solutions"
            limit={scenarioPageSize}
          />
          <details class="scenario-details">
            <summary>Scenario details</summary>
            {#each visibleScenarios as scenario (scenario.scenarioId)}
              <article class="scenario-row">
                <strong>{scenario.scenarioLabel}</strong>
                <span>{scenario.nodesCount} nodes in the filtered graph{scenario.candidateNodeCount === undefined
                  ? ""
                  : ` · ${scenario.candidateNodeCount} clique candidates`} · {scenario.linksCount} edges</span>
                <span>Maximum size {scenario.maximumCliqueSize} · {scenario.maximumCliqueCount} tied solutions</span>
                <small>{formatNumber(scenario.timeMs, 1)} ms</small>
              </article>
            {/each}
            <ResultListPager
              total={comparison.scenarios.length}
              visible={visibleScenarios.length}
              pageSize={scenarioPageSize}
              label="scenarios"
              showMore={() => visibleScenarioLimit += scenarioPageSize}
            />
          </details>
        </section>

        <div class="membership-heading">
          <h5>Nodes and presence in maximum cliques</h5>
          <button type="button" aria-label="Download the node presence per scenario as CSV" title="Download the node presence per scenario as CSV" on:click={exportComparison}>CSV</button>
        </div>
        {#if comparison.memberships.length === 0}
          <ResultStatus state="empty" message="No node appears in the maximum cliques found.">
            <small>If the outcome is unexpected, review the scenarios, the candidate groups, and the applied filters.</small>
            <button type="button" class="empty-action" on:click={() => dispatch("openData")}>Review scenarios and data</button>
          </ResultStatus>
        {:else}
          <PresenceMatrix
            columns={matrixColumns}
            rows={matrixRows}
            ariaLabel="Node presence in the maximum cliques of each scenario, most present nodes first"
            presentLabel="In a maximum clique"
            absentLabel="Not in a maximum clique"
            notApplicableLabel="Not a candidate"
            selectable
            selectedId={matrixSelectedId}
            on:select={selectMatrixRow}
          />
          <ul class="membership-list">
            {#each visibleMemberships as membership (membership.nodeId)}
              <li class:selected-row={isMembershipRowSelected(membership.nodeId)}>
                <button type="button" aria-pressed={isMembershipRowSelected(membership.nodeId)} class:stable={membership.stableAcrossEveryOptimalAnswerSet && membership.optimalAnswerSetCount > 0} on:click={() => highlightNode(membership.nodeId)}>
                  <span class="node-name">{displayNodeResultLabel(membership.nodeId, nodeLabels, sourceIdByNodeId)}</span>
                  <span>Present in {membership.scenarioSupportCount}/{comparison.scenarioCount} scenarios · in {membership.optimalAnswerSetCount}/{membership.totalOptimalAnswerSetCount} maximum cliques</span>
                  <strong>{membershipStatus(membership)}</strong>
                </button>
                {#if isMembershipRowSelected(membership.nodeId)}
                  <div class="membership-details">
                    {#if membership.candidateScenarioSupportCount !== undefined}
                      <span>Candidate in {membership.candidateScenarioSupportCount}/{comparison.scenarioCount} scenarios</span>
                    {/if}
                    <span>Present in {membership.scenarioSupportCount}/{comparison.scenarioCount} scenarios</span>
                    <span>Present in {membership.optimalAnswerSetCount}/{membership.totalOptimalAnswerSetCount} maximum cliques computed</span>
                    {#if membership.scenarioIds.length > 0}
                      <span>Scenarios with presence: {membership.scenarioIds.map((scenarioId) => scenarioLabelById.get(scenarioId) ?? scenarioId).join(", ")}</span>
                    {/if}
                    <ResultActions
                      resultName={`presence of ${shortNodeLabel(membership.nodeId)} across scenarios`}
                      on:export2D={(event) => dispatch("export2D", event.detail)}
                    />
                  </div>
                {/if}
              </li>
            {/each}
          </ul>
          <ResultListPager
            total={comparison.memberships.length}
            visible={visibleMemberships.length}
            pageSize={membershipPageSize}
            label="nodes"
            showMore={() => visibleMembershipLimit += membershipPageSize}
          />
        {/if}
      {/if}
    </section>

    <MethodDetails>
      <p>
        {#if exhaustive}“Present in all” requires a node to appear in every maximum clique of every scenario, including ties; “in at least one” means it appears in a maximum clique of at least one scenario. The comparison assumes that the configured scenarios cover all the cases to consider: it assigns neither probability nor reliability to the sources.
        {:else}“Present in all” includes every tied maximum clique in each scenario; a non-universal presence may depend on edges changing between scenarios or on several tied maximum cliques within one scenario.
        {/if}
        {#if candidateDomainDeclared}Candidates never selected stay visible with zero support; nodes outside all candidate domains are not compared.{/if}
        Every scenario uses the same time window and filters; the node set is recomputed from each scenario's edges when the analysis requires it.
      </p>
    </MethodDetails>
  </section>
{/if}

<style>
  .scenario-comparison-panel {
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

  .scenario-comparison-panel.analysis-panel-expanded {
    width: min(720px, calc(100vw - 24px));
  }

  header,
  .membership-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }

  h3,
  h4,
  h5,
  p {
    margin: 0;
  }

  h5 {
    margin-bottom: var(--kq-space-1);
    font: 650 var(--kq-text-md)/1.3 var(--kq-font);
  }

  header p,
  small,
  .context,
  .configure-note {
    color: var(--kq-ink-muted);
  }

  .panel-section {
    display: grid;
    gap: var(--kq-space-2);
    min-width: 0;
  }

  .section-heading {
    color: var(--kq-ink-subtle);
    font: 700 var(--kq-text-xs)/1.3 var(--kq-font);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .requirements {
    display: grid;
    justify-items: start;
    gap: var(--kq-space-1);
    padding: var(--kq-space-2) var(--kq-space-3);
    border: 1px solid #fde68a;
    border-radius: var(--kq-radius-md);
    background: var(--kq-status-warning-bg);
    color: var(--kq-status-warning);
  }

  .requirements button,
  .empty-action,
  .membership-heading button {
    min-height: 28px;
    padding: 4px 9px;
    border: 1px solid var(--kq-border-strong);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: var(--kq-accent);
    font: 600 var(--kq-text-sm)/1.2 var(--kq-font);
    cursor: pointer;
  }

  .run {
    justify-self: start;
    min-height: 36px;
    padding: 7px 12px;
    border: 1px solid var(--kq-accent);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-accent);
    color: var(--kq-accent-ink);
    font: 650 var(--kq-text-md)/1.2 var(--kq-font);
    cursor: pointer;
  }

  .run:hover:not(:disabled) {
    border-color: var(--kq-accent-hover);
    background: var(--kq-accent-hover);
  }

  .run:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  button:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: 2px;
  }

  .chart-block {
    min-width: 0;
  }

  .context {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    min-width: 0;
    font-size: var(--kq-text-sm);
    overflow-wrap: anywhere;
  }

  .context > *,
  .scenario-row > *,
  .membership-list button > *,
  .membership-details > * {
    min-width: 0;
    max-width: 100%;
    overflow-wrap: anywhere;
  }

  .scenario-list,
  .membership-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .scenario-details {
    display: grid;
    gap: 6px;
    margin-top: var(--kq-space-2);
  }

  .scenario-details summary {
    color: var(--kq-ink-muted);
    font-weight: 600;
    cursor: pointer;
  }

  .scenario-row,
  .membership-list button {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
    margin-top: 6px;
    padding: 8px 10px;
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: inherit;
    font: inherit;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .membership-list button {
    margin-top: 0;
    cursor: pointer;
  }

  .membership-list,
  .membership-list li {
    min-width: 0;
  }

  .membership-list button:hover {
    background: var(--kq-surface-sunken);
  }

  .membership-list button.stable {
    border-left: 3px solid var(--kq-chart-positive);
  }

  .membership-list button[aria-pressed="true"] {
    border-color: var(--kq-selected-border);
    background: var(--kq-selected-bg);
    outline: 2px solid var(--kq-selected-border);
    outline-offset: -2px;
  }

  .membership-list li.selected-row button {
    border-radius: var(--kq-radius-sm) var(--kq-radius-sm) 0 0;
  }

  .membership-list button strong {
    color: var(--kq-ink-muted);
  }

  .membership-list button.stable strong {
    color: var(--kq-status-success);
  }

  .membership-details {
    display: grid;
    gap: var(--kq-space-1);
    padding: var(--kq-space-2) var(--kq-space-3);
    border: 1px solid var(--kq-selected-border);
    border-top: 0;
    border-radius: 0 0 var(--kq-radius-sm) var(--kq-radius-sm);
    background: var(--kq-surface);
  }

  .node-name {
    font-weight: 650;
  }

  .membership-heading {
    align-items: center;
  }

  @media (max-width: 1280px) {
    .scenario-comparison-panel {
      box-sizing: border-box;
      width: min(var(--solver-width), calc(100vw - 20px));
      right: 10px;
      top: calc(var(--toolbar-top) + var(--toolbar-height, 180px) + 10px);
      max-height: calc(100vh - var(--toolbar-height, 180px) - var(--toolbar-top) - 20px - var(--mobile-status-reserve, 48px));
    }

    .scenario-comparison-panel.analysis-panel-expanded {
      width: min(720px, calc(100vw - 20px));
    }
  }
</style>
