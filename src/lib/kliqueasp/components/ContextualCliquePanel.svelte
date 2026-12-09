<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "../graph/formatNumber.ts";
  import { displayNodeResultLabelWithSourceId } from "../graph/nodeResultLabel.ts";
  import { buildGraph2DOptimizationCompletionLabel } from "../graph/graph2DAnalysisOutcome.ts";
  import { downloadCsvText } from "../csvExport";
  import AnalysisCompletionStatus from "./AnalysisCompletionStatus.svelte";
  import AnalysisErrorMessage from "./AnalysisErrorMessage.svelte";
  import ResultListPager from "./ResultListPager.svelte";
  import ProgressiveList from "./ProgressiveList.svelte";
  import SearchableNodeSelect from "./SearchableNodeSelect.svelte";
  import ResultStatus from "./analysis/ResultStatus.svelte";
  import ResultActions from "./analysis/ResultActions.svelte";
  import MethodDetails from "./analysis/MethodDetails.svelte";
  import StatTiles from "./charts/StatTiles.svelte";
  import type { GraphContextualCliqueConfig } from "../graph/graphModel";
  import {
    buildContextualCliqueCsv,
    getContextualCliqueEvidenceCounts,
    type ContextualCliqueResult
  } from "../graph/contextualCliqueTask";

  export let config: GraphContextualCliqueConfig | undefined = undefined;
  export let running = false;
  export let available = false;
  export let requirementReasons: string[] = [];
  export let selectedGroup = "";
  export let enumerateAllOptima = false;
  export let results: ContextualCliqueResult[] = [];
  export let hasRun = false;
  export let error = "";
  export let timeMs: number | undefined;
  export let graphNodesCount = 0;
  export let graphEdgesCount = 0;
  export let availableGroups: string[] = [];
  export let nodeLabelById: Record<string, string> = {};
  export let visibleLimit = 30;
  /** False when another analysis owns the current graph highlight: the 2D actions follow the highlight. */
  export let highlightActive = true;

  const dispatch = createEventDispatcher();
  const pairWitnessPageSize = 25;
  let pairWitnessLimits: Record<string, number> = {};
  let expandedResultKey: string | null = null;
  let selectedResultKey: string | null = null;
  let previousResults = results;
  let criteriaChangedAfterRun = false;
  let searchPending = false;
  $: if (!running && searchPending) searchPending = false;
  $: maximumSize = results[0]?.nodeIds.length ?? 0;
  $: completionLabel = hasRun
    ? buildGraph2DOptimizationCompletionLabel({
        optimizationProven: true,
        hasSolution: results.length > 0,
        enumerateAllOptima,
        allOptimaEnumerationComplete: hasRun
      })
    : "";
  $: searchableGroupOptions = availableGroups.map((group) => ({ value: group, label: group }));
  $: actionDescriptionIds = [
    running ? "analysis-in-progress-status" : "",
    !available || !config ? "contextual-clique-readiness" : ""
  ].filter(Boolean).join(" ") || undefined;
  $: visibleResults = results.slice(0, visibleLimit);
  $: if (results !== previousResults) {
    previousResults = results;
    pairWitnessLimits = {};
    expandedResultKey = null;
    selectedResultKey = null;
  }

  function pairWitnessKey(result: ContextualCliqueResult): string {
    return `${result.sourceNodeIds.join("\u0000")}\u0001${result.nodeIds.join("\u0000")}`;
  }

  function visiblePairWitnesses(result: ContextualCliqueResult) {
    return result.pairWitnesses.slice(0, pairWitnessLimits[pairWitnessKey(result)] ?? pairWitnessPageSize);
  }

  function showMorePairWitnesses(result: ContextualCliqueResult) {
    const key = pairWitnessKey(result);
    pairWitnessLimits = { ...pairWitnessLimits, [key]: (pairWitnessLimits[key] ?? pairWitnessPageSize) + pairWitnessPageSize };
  }

  function evidenceIsOpen(result: ContextualCliqueResult): boolean {
    return expandedResultKey === pairWitnessKey(result);
  }

  function setEvidenceOpen(result: ContextualCliqueResult, open: boolean) {
    if (open) expandedResultKey = pairWitnessKey(result);
    else if (evidenceIsOpen(result)) expandedResultKey = null;
  }

  function run() {
    visibleLimit = 30;
    searchPending = true;
    criteriaChangedAfterRun = false;
    expandedResultKey = null;
    selectedResultKey = null;
    dispatch("run", { selectedGroup, enumerateAllOptima });
  }

  function criteriaChanged() {
    if (hasRun || results.length > 0) criteriaChangedAfterRun = true;
    selectedResultKey = null;
    dispatch("criteriaChange");
  }

  function clear() {
    visibleLimit = 30;
    criteriaChangedAfterRun = false;
    expandedResultKey = null;
    selectedResultKey = null;
    dispatch("clear");
  }

  function exportCsv() {
    if (!config || !hasRun) return;
    downloadCsvText("contextual_cliques.csv", buildContextualCliqueCsv(results, config, selectedGroup));
  }

  function displayNode(nodeId: string, sourceId: string): string {
    return displayNodeResultLabelWithSourceId(nodeId, nodeLabelById, sourceId);
  }

  function highlight(result: ContextualCliqueResult) {
    selectedResultKey = pairWitnessKey(result);
    dispatch("highlight", result);
  }

  function evidenceSummary(result: ContextualCliqueResult): string {
    const { distinctPairCount, pairContextWitnessCount } = getContextualCliqueEvidenceCounts(result);
    const pairLabel = distinctPairCount === 1 ? "verified pair" : "verified pairs";
    const contextLabel = pairContextWitnessCount === 1 ? "shared context" : "shared contexts";
    return `${distinctPairCount} ${pairLabel} · ${pairContextWitnessCount} ${contextLabel}`;
  }
</script>

<section class="contextual-clique" aria-labelledby="contextual-clique-title">
  <div class="tab-intro">
    <h4 id="contextual-clique-title">Contextual clique</h4>
    {#if config}
      <p class="tab-question">Finds the largest group of selected nodes in which every pair shares a context node.</p>
    {:else}
      <p class="tab-question">Configure the selected node types, the context nodes, and the relationships that connect them to make this analysis available.</p>
    {/if}
  </div>

  <section class="tab-section" aria-labelledby="contextual-clique-configure-heading">
    <h5 id="contextual-clique-configure-heading" class="section-heading">Configure</h5>
    <div class="controls">
      <label>
        Group of selected nodes
        <SearchableNodeSelect
          id="contextual-clique-group"
          bind:value={selectedGroup}
          options={searchableGroupOptions}
          ariaLabel="Search for a group of selected nodes"
          placeholder="All selected nodes"
          disabledDescriptionId={running ? "analysis-in-progress-status" : undefined}
          disabled={running}
          on:change={criteriaChanged}
        />
      </label>
      <label class="all-optima">
        <input type="checkbox" bind:checked={enumerateAllOptima} aria-describedby={running ? "contextual-clique-enumeration-help analysis-in-progress-status" : "contextual-clique-enumeration-help"} disabled={running} on:change={criteriaChanged} />
        Show all maximum groups
      </label>
      <small id="contextual-clique-enumeration-help" class="all-optima-help">Turn on to list all groups with the same maximum size.</small>
      {#if config}
        <small class="field-hint">Minimum group size: {config.minimumSize ?? 3} (set in Data).</small>
      {/if}
    </div>

    {#if !available || !config}
      <div id="contextual-clique-readiness" class="readiness" role="status">
        <strong>Prerequisites not met</strong>
        <span>{graphNodesCount} nodes · {graphEdgesCount} edges in the filtered graph · minimum size {config?.minimumSize ?? 3}</span>
        {#if requirementReasons.length > 0}
          <div class="readiness-reasons">
            <ProgressiveList items={requirementReasons} label="missing prerequisites" let:item>
              <div>{item}</div>
            </ProgressiveList>
          </div>
        {/if}
        <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Open Data and mapping</button>
      </div>
    {/if}

    <div class="actions">
      <button type="button" class="run" on:click={run} aria-describedby={actionDescriptionIds} disabled={running || !available || !config}>
        {running && searchPending ? "Search in progress…" : "Find maximum contextual group"}
      </button>
    </div>

    {#if criteriaChangedAfterRun}
      <p class="criteria-change" role="status">Criteria changed: run the search again to update the result.</p>
    {/if}
  </section>

  <section class="tab-section" aria-labelledby="contextual-clique-result-heading">
    <div class="section-heading-row">
      <h5 id="contextual-clique-result-heading" class="section-heading">Result</h5>
      {#if hasRun && !error}
        <div class="heading-actions">
          <button type="button" class="csv-button" aria-label="Download the contextual groups and their shared contexts as CSV" title="Download the contextual groups and their shared contexts as CSV" on:click={exportCsv}>CSV</button>
          <button type="button" class="clear-results" aria-describedby={running ? "analysis-in-progress-status" : undefined} disabled={running} on:click={clear}>Clear results</button>
        </div>
      {/if}
    </div>

    {#if running && searchPending}
      <ResultStatus state="running" message="Searching for the maximum contextual group…" />
    {:else if error}
      <AnalysisErrorMessage message={error} />
    {:else if !hasRun}
      <ResultStatus state="idle" message="Run the search to find the largest group whose pairs all share a context." />
    {:else if results.length === 0}
      <AnalysisCompletionStatus label={completionLabel} />
      <ResultStatus state="empty" message="No contextual group reaches the configured minimum size.">
        <small>Lower the minimum size or review, in Data, the node types and relationships used to define the context.</small>
        <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Review configuration</button>
      </ResultStatus>
    {:else}
      <AnalysisCompletionStatus label={completionLabel} />
      <StatTiles
        ariaLabel="Contextual group summary"
        items={[
          { label: "Optimal size", value: formatNumber(maximumSize, 0), hint: "selected nodes", emphasis: true },
          { label: enumerateAllOptima ? "Maximum groups listed" : "Groups shown", value: formatNumber(results.length, 0), hint: enumerateAllOptima ? "all groups of maximum size" : "turn on “Show all maximum groups” to list every one" },
          { label: "Time", value: timeMs === undefined ? "n/a" : `${formatNumber(timeMs, 1)} ms` }
        ]}
      />
      <ol class="results">
        {#each visibleResults as result, index (`${result.sourceNodeIds.join("\u0000")}-${index}`)}
          <li class:selected={selectedResultKey === pairWitnessKey(result)}>
            <button type="button" class="group-row" aria-pressed={selectedResultKey === pairWitnessKey(result)} on:click={() => highlight(result)}>
              <strong>Group {index + 1} · {result.sourceNodeIds.length} selected nodes</strong>
              <span class="members">
                {result.sourceNodeIds.slice(0, 20).map((sourceId, memberIndex) => displayNode(result.nodeIds[memberIndex], sourceId)).join(" · ")}
                {#if result.sourceNodeIds.length > 20} · +{result.sourceNodeIds.length - 20} more nodes{/if}
              </span>
            </button>
            {#if selectedResultKey === pairWitnessKey(result)}
              <div class="row-expanded">
                <ResultActions resultName={`contextual group ${index + 1}`} disabled={running} show2D={highlightActive} on:export2D />
                <details class="member-evidence">
                  <summary>Full list of selected nodes · {result.sourceNodeIds.length}</summary>
                  <ProgressiveList items={result.sourceNodeIds} resetKey={result} label="selected nodes" let:item let:index>
                    <span>{displayNode(result.nodeIds[index], item)}</span>
                  </ProgressiveList>
                </details>
                <details
                  class="member-evidence"
                  open={evidenceIsOpen(result)}
                  on:toggle={(event) => setEvidenceOpen(result, event.currentTarget.open)}
                >
                  <summary>{evidenceSummary(result)}</summary>
                  {#if evidenceIsOpen(result)}
                    <ul>
                      {#each visiblePairWitnesses(result) as pair, pairIndex (`${pair.focusSourceIds.join("\u0000")}-${pair.contextSourceId}-${pairIndex}`)}
                        <li>
                          <strong>{pair.focusSourceIds.join(" — ")}</strong> share
                          <strong>{displayNode(pair.contextNodeId, pair.contextSourceId)}</strong>
                          <div class="supporting-records">
                            <small>Supporting records · {pair.supportingEdges.length}</small>
                            <ProgressiveList items={pair.supportingEdges} resetKey={pair} label="edge records" let:item>
                              <span>{item.edgeId}{item.edgeIdGenerated ? " (generated ID)" : ""}</span>
                            </ProgressiveList>
                          </div>
                        </li>
                      {/each}
                    </ul>
                    <ResultListPager
                      total={result.pairWitnesses.length}
                      visible={visiblePairWitnesses(result).length}
                      pageSize={pairWitnessPageSize}
                      label="shared contexts"
                      showMore={() => showMorePairWitnesses(result)}
                    />
                  {/if}
                </details>
              </div>
            {/if}
          </li>
        {/each}
      </ol>
      <ResultListPager
        total={results.length}
        visible={visibleResults.length}
        pageSize={30}
        label="groups"
        showMore={() => visibleLimit += 30}
      />
    {/if}
  </section>

  <MethodDetails>
    <p class="semantics">
      Every pair must share a context; different pairs may share different ones. The measure is structural.
      It does not require a single context shared by the whole group and does not by itself attribute social meaning to the ties.
    </p>
    {#if config}
      <dl class="method-config">
        <div><dt>Selected node types</dt><dd><code>{JSON.stringify(config.focusNodeTypes)}</code></dd></div>
        <div><dt>Context nodes</dt><dd><code>{JSON.stringify(config.contextNodeTypes)}</code></dd></div>
        <div><dt>Relationships</dt><dd><code>{JSON.stringify(config.edgeTypes)}</code></dd></div>
        <div><dt>Minimum size</dt><dd>{config.minimumSize ?? 3}</dd></div>
      </dl>
    {/if}
    <p>Graph examined: {graphNodesCount} nodes · {graphEdgesCount} edges in the filtered graph. Without “Show all maximum groups”, one group of maximum size is shown; the size is proven optimal either way.</p>
    <slot name="diagnostics" />
  </MethodDetails>
</section>

<style>
  .contextual-clique {
    display: grid;
    gap: var(--kq-space-3);
    min-width: 0;
  }

  .tab-intro {
    display: grid;
    gap: var(--kq-space-1);
  }

  h4 {
    margin: 0;
    color: var(--kq-ink);
    font: 650 var(--kq-text-md)/1.3 var(--kq-font);
  }

  .tab-question {
    margin: 0;
    color: var(--kq-ink-muted);
  }

  .tab-section {
    display: grid;
    gap: var(--kq-space-2);
    min-width: 0;
  }

  .section-heading {
    margin: 0;
    color: var(--kq-ink-subtle);
    font: 700 var(--kq-text-xs)/1.3 var(--kq-font);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .section-heading-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--kq-space-2);
  }

  .heading-actions {
    display: flex;
    gap: var(--kq-space-1);
  }

  .controls {
    display: grid;
    gap: var(--kq-space-2);
  }

  label {
    display: grid;
    gap: 3px;
    font-size: var(--kq-text-md);
  }

  label :global(.searchable-node-select) {
    min-width: 150px;
  }

  .all-optima {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .all-optima-help {
    margin: -5px 0 0 22px;
    color: var(--kq-ink-muted);
    font-size: var(--kq-text-xs);
    line-height: 1.35;
  }

  .field-hint,
  small {
    color: var(--kq-ink-muted);
  }

  .field-hint {
    font-size: var(--kq-text-xs);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--kq-space-2);
  }

  button {
    font: inherit;
    cursor: pointer;
  }

  button:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  .run {
    min-height: 36px;
    padding: 7px 12px;
    border: 1px solid var(--kq-accent);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-accent);
    color: var(--kq-accent-ink);
    font-weight: 650;
  }

  .run:hover:not(:disabled) {
    border-color: var(--kq-accent-hover);
    background: var(--kq-accent-hover);
  }

  .csv-button,
  .clear-results,
  .readiness-action {
    min-height: 28px;
    padding: 4px 10px;
    border: 1px solid var(--kq-border-strong);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: var(--kq-ink);
    font-weight: 600;
  }

  .readiness-action {
    justify-self: start;
  }

  .csv-button:focus-visible,
  .clear-results:focus-visible,
  .readiness-action:focus-visible,
  .group-row:focus-visible,
  details summary:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: 2px;
  }

  .criteria-change {
    margin: 0;
    color: var(--kq-status-warning);
    font-size: var(--kq-text-md);
  }

  .readiness {
    display: grid;
    gap: 3px;
    padding: var(--kq-space-2);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-status-warning-bg);
    color: var(--kq-status-warning);
  }

  .readiness span {
    color: var(--kq-ink-muted);
  }

  .readiness-reasons {
    max-height: 140px;
    overflow: auto;
    overflow-wrap: anywhere;
  }

  .results {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .results > li {
    display: grid;
    min-width: 0;
    overflow: hidden;
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    overflow-wrap: anywhere;
  }

  .results > li.selected {
    border-color: var(--kq-selected-border);
  }

  .group-row {
    display: grid;
    gap: 3px;
    width: 100%;
    padding: var(--kq-space-2);
    border: 0;
    background: var(--kq-surface);
    color: inherit;
    text-align: left;
    overflow-wrap: anywhere;
  }

  .group-row:hover {
    background: var(--kq-surface-sunken);
  }

  .group-row[aria-pressed="true"] {
    background: var(--kq-selected-bg);
    outline: 2px solid var(--kq-selected-border);
    outline-offset: -2px;
  }

  .members {
    color: var(--kq-ink-muted);
  }

  .row-expanded {
    display: grid;
    gap: var(--kq-space-2);
    padding: 6px var(--kq-space-2) var(--kq-space-2);
  }

  .member-evidence {
    min-width: 0;
    color: var(--kq-ink-muted);
    font-size: var(--kq-text-sm);
  }

  .member-evidence summary {
    width: fit-content;
    cursor: pointer;
    font-weight: 650;
  }

  .supporting-records {
    display: grid;
    gap: 3px;
    margin-top: var(--kq-space-1);
  }

  details ul {
    display: grid;
    gap: 5px;
    margin: 5px 0 0;
    padding-left: 18px;
  }

  details small {
    display: block;
  }

  .method-config {
    display: grid;
    gap: var(--kq-space-1);
    margin: 0;
  }

  .method-config > div {
    display: grid;
    grid-template-columns: minmax(120px, auto) minmax(0, 1fr);
    gap: var(--kq-space-2);
  }

  .method-config dt {
    font-weight: 650;
  }

  .method-config dd {
    min-width: 0;
    margin: 0;
    overflow-wrap: anywhere;
  }
</style>
