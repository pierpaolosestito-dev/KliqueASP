<script lang="ts">
  import type { GraphViewFilterSnapshot } from "../graph/graphViewFilters.ts";
  import { createEventDispatcher } from "svelte";
  import { formatItalianNumber } from "../graph/formatItalianNumber.ts";
  import { displayNodeResultLabel } from "../graph/nodeResultLabel.ts";
  import { downloadCsvText } from "../csvExport";
  import AnalysisErrorMessage from "./AnalysisErrorMessage.svelte";
  import AnalysisCompletionStatus from "./AnalysisCompletionStatus.svelte";
  import ResultListPager from "./ResultListPager.svelte";
  import GraphFilterSummary from "./GraphFilterSummary.svelte";
  import {
    buildProvenanceScenarioCliqueCsv,
    type ProvenanceScenarioCliqueComparison
  } from "../graph/provenanceScenarioAnalysis";

  export let open = false;
  export let compactModal = false;
  export let running = false;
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

  const dispatch = createEventDispatcher();
  const scenarioPageSize = 20;
  const membershipPageSize = 100;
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
  $: visibleMemberships = comparison?.memberships.slice(0, visibleMembershipLimit) ?? [];
  $: candidateDomainDeclared = comparison?.scenarios.some((scenario) => scenario.candidateNodeCount !== undefined) ?? false;

  function highlightNode(nodeId: string) {
    selectedMembershipNodeId = nodeId;
    dispatch("highlight", [nodeId]);
  }

  function isMembershipRowSelected(nodeId: string): boolean {
    return selectedMembershipNodeId === nodeId &&
      highlightedNodeIds.length === 1 && highlightedNodeIds[0] === nodeId;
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

  $: notBraveCount = comparison?.memberships.filter((membership) => membership.optimalAnswerSetCount === 0).length ?? 0;
  $: braveOnlyCount = comparison?.memberships.filter((membership) =>
    membership.optimalAnswerSetCount > 0 && !membership.stableAcrossEveryOptimalAnswerSet
  ).length ?? 0;
</script>

{#if open}
  <section
    class="scenario-comparison-panel"
    role={compactModal ? "dialog" : undefined}
    aria-modal={compactModal ? "true" : undefined}
    aria-labelledby="scenario-comparison-title"
    tabindex="-1"
  >
    <header>
      <div>
        {#if comparison?.worldAssumption === "finite-exhaustive-worlds"}
          <h3 id="scenario-comparison-title">Node presence in maximum cliques</h3>
          <p>Compares node presence in maximum cliques across the configured scenarios.</p>
        {:else}
          <h3 id="scenario-comparison-title">Stability of maximum cliques across scenarios</h3>
          <p>Compares the maximum cliques computed separately for each configured scenario.</p>
        {/if}
      </div>
      <button type="button" class="close" aria-label="Close scenario comparison" title="Close scenario comparison" on:click={() => dispatch("close")}>×</button>
    </header>

    <AnalysisCompletionStatus label={completionLabel} />

    {#if running}
      <div class="status" role="status">{progress || "Computing maximum cliques per scenario…"}</div>
    {/if}

    {#if error}
      <AnalysisErrorMessage message={error} />
    {/if}

    {#if comparison && !error}
      <div class="summary" role="status" aria-label="Summary of presence in maximum cliques">
        {#if comparison.worldAssumption === "finite-exhaustive-worlds"}
          <strong>{comparison.stableNodeIds.length}</strong> present in all maximum cliques of every scenario ·
          <strong>{braveOnlyCount}</strong> present in at least one maximum clique but not in all ·
          <strong>{notBraveCount}</strong> candidates never selected ·
        {:else}
          <strong>{comparison.stableNodeIds.length}</strong> present in all maximum cliques of every scenario ·
          <strong>{comparison.nonUniversalNodeIds.length}</strong> not present in all maximum cliques ·
        {/if}
        {comparison.scenarioCount} scenarios · {comparison.totalOptimalAnswerSetCount} maximum cliques computed
      </div>

      <div class="context">
        {#if comparison.worldAssumption === "finite-exhaustive-worlds"}
          <span>The comparison assumes that the configured scenarios cover all the cases to consider.</span>
        {/if}
        <span>The node set is recomputed per scenario with the current time window and filters.</span>
        <span>Clique group: {selectedGroup || "all"}</span>
        <span>Confidence threshold: {confidenceThreshold ?? "inactive"}</span>
        {#if timelineWindow}<span>Time window: {timelineWindow}</span>{/if}
        <GraphFilterSummary types={viewFilters.types} groups={viewFilters.groups} degreeFilters={viewFilters.degreeFilters} />
      </div>

      <section class="scenario-list" aria-label="Results per scenario">
        <h4>Maximum cliques per scenario</h4>
        {#each visibleScenarios as scenario (scenario.scenarioId)}
          <article class="scenario-row">
            <strong>{scenario.scenarioLabel}</strong>
            <span>{scenario.nodesCount} projected nodes{scenario.candidateNodeCount === undefined
              ? ""
              : ` · ${scenario.candidateNodeCount} clique candidates`} · {scenario.linksCount} edges</span>
            <span>Maximum size {scenario.maximumCliqueSize} · {scenario.maximumCliqueCount} tied solutions</span>
            <small>{formatItalianNumber(scenario.timeMs, 1)} ms</small>
          </article>
        {/each}
        <ResultListPager
          total={comparison.scenarios.length}
          visible={visibleScenarios.length}
          pageSize={scenarioPageSize}
          label="scenarios"
          showMore={() => visibleScenarioLimit += scenarioPageSize}
        />
      </section>

      <div class="membership-heading">
        <h4>Nodes and presence in maximum cliques</h4>
        <button type="button" on:click={exportComparison}>Export CSV</button>
      </div>
      {#if comparison.memberships.length === 0}
        <div class="empty-memberships">
          <p>No node appears in the maximum cliques found.</p>
          <small>If the outcome is unexpected, review the scenarios, the candidate groups, and the applied filters.</small>
          <button type="button" on:click={() => dispatch("openData")}>Review scenarios and data</button>
        </div>
      {:else}
        <ul class="membership-list">
          {#each visibleMemberships as membership (membership.nodeId)}
            <li>
              <button type="button" aria-pressed={isMembershipRowSelected(membership.nodeId)} class:stable={membership.stableAcrossEveryOptimalAnswerSet} on:click={() => highlightNode(membership.nodeId)}>
                <span class="node-name">{displayNodeResultLabel(membership.nodeId, nodeLabels, sourceIdByNodeId)}</span>
                {#if membership.candidateScenarioSupportCount !== undefined}
                  <span>Candidate in {membership.candidateScenarioSupportCount}/{comparison.scenarioCount} scenarios</span>
                {/if}
                <span>Present in {membership.scenarioSupportCount}/{comparison.scenarioCount} scenarios</span>
                <span>Present in {membership.optimalAnswerSetCount}/{membership.totalOptimalAnswerSetCount} maximum cliques computed</span>
                {#if comparison.worldAssumption === "finite-exhaustive-worlds"}
                  <strong>{membership.stableAcrossEveryOptimalAnswerSet
                    ? "Present in all maximum cliques of every scenario"
                    : membership.optimalAnswerSetCount === 0
                      ? "Candidate but never present in a maximum clique"
                      : "Present in at least one maximum clique, but not in all"}</strong>
                {:else}
                  <strong>{membership.stableAcrossEveryOptimalAnswerSet
                    ? "Present in all maximum cliques of every scenario"
                    : membership.optimalAnswerSetCount === 0 ? "Never present in a maximum clique" : "Not present in all maximum cliques"}</strong>
                {/if}
              </button>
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

      <details class="semantics">
        <summary>How to interpret node presence</summary>
        {#if comparison.worldAssumption === "finite-exhaustive-worlds"}
          <p>“In at least one” means the node appears in a maximum clique of at least one scenario; “in all” requires it to appear in every maximum clique of every scenario, including ties.
            {#if candidateDomainDeclared}Candidates never selected remain visible with zero support; nodes outside all candidate domains are not part of the comparison.{/if}
            The conclusion presupposes that the listed scenarios are exhaustive: it assigns neither probability nor reliability to the sources.</p>
        {:else}
          <p>“Present in all” includes every tied maximum clique in each scenario. A non-universal presence may depend on edges changing between scenarios or on multiple optima within the same scenario.
            {#if candidateDomainDeclared}Candidate nodes never selected remain visible with zero support; those outside all domains are not part of the comparison.{/if}</p>
        {/if}
        <p>The node set uses the same time window and the same filters. When the analysis requires it, it is recomputed using each scenario's edges; otherwise it stays common.</p>
      </details>
    {/if}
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
    gap: 10px;
    width: var(--solver-width);
    max-height: var(--solver-max-height);
    overflow: auto;
    box-sizing: border-box;
    padding: var(--solver-padding);
    border-radius: var(--solver-radius);
    background: var(--solver-bg);
    box-shadow: var(--solver-shadow);
    color: #0f172a;
    font: 13px/1.45 Arial, Helvetica, sans-serif;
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
  p {
    margin: 0;
  }

  header p,
  small,
  .context {
    color: #475569;
  }

  .close {
    border: 0;
    background: transparent;
    color: inherit;
    cursor: pointer;
    font-size: 22px;
    line-height: 1;
  }

  .status,
  .summary {
    padding: 8px 10px;
    border-radius: 6px;
    background: #f1f5f9;
  }

  .context {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    min-width: 0;
    font-size: 12px;
    overflow-wrap: anywhere;
  }

  .context > *,
  .scenario-row > *,
  .membership-list button > * {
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

  .scenario-list h4,
  .membership-heading h4 {
    margin-bottom: 2px;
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
    padding: 8px 10px;
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    background: #fff;
    color: inherit;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .scenario-row {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .membership-list,
  .membership-list li {
    min-width: 0;
  }

  .membership-list button {
    cursor: pointer;
  }

  .membership-list button:hover {
    background: #f8fafc;
  }

  .membership-list button.stable {
    border-color: #86efac;
    background: #f0fdf4;
  }

  .membership-list button[aria-pressed="true"] {
    border-color: #0f766e;
    background: #ccfbf1;
    outline: 2px solid #0f766e;
    outline-offset: 1px;
  }

  .membership-list button strong {
    color: #334155;
  }

  .membership-list button.stable strong {
    color: #166534;
  }

  .empty-memberships {
    display: grid;
    justify-items: start;
    gap: 7px;
    padding: 10px;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    background: #f8fafc;
  }

  .empty-memberships p,
  .empty-memberships small {
    margin: 0;
    color: #475569;
    line-height: 1.45;
  }

  .empty-memberships button {
    min-height: 32px;
    padding: 6px 9px;
    border: 1px solid #cbd5e1;
    border-radius: 7px;
    background: #fff;
    color: #164e63;
    font: inherit;
    font-weight: 650;
    cursor: pointer;
  }

  .empty-memberships button:focus-visible {
    outline: 3px solid #0284c7;
    outline-offset: 2px;
  }

  .node-name {
    font-weight: 650;
  }

  .membership-heading button {
    flex: none;
    padding: 6px 8px;
    border: 1px solid #cbd5e1;
    border-radius: 5px;
    background: #f8fafc;
    color: inherit;
    cursor: pointer;
  }

  .semantics {
    line-height: 1.4;
    color: #475569;
  }

  .semantics summary {
    color: #334155;
    cursor: pointer;
    font-weight: 600;
  }

  .semantics summary:focus-visible {
    border-radius: 2px;
    outline: 2px solid #0284c7;
    outline-offset: 2px;
  }

  .semantics p {
    margin: 7px 0 0;
  }

  @media (max-width: 1280px) {
    .scenario-comparison-panel {
      box-sizing: border-box;
      width: min(var(--solver-width), calc(100vw - 20px));
      right: 10px;
      top: calc(var(--toolbar-top) + var(--toolbar-height, 180px) + 10px);
      max-height: calc(100vh - var(--toolbar-height, 180px) - var(--toolbar-top) - 20px - var(--mobile-status-reserve, 48px));
    }
  }
</style>
