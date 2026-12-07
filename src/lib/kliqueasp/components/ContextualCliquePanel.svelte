<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatItalianNumber } from "../graph/formatItalianNumber.ts";
  import { displayNodeResultLabelWithSourceId } from "../graph/nodeResultLabel.ts";
  import { buildGraph2DOptimizationCompletionLabel } from "../graph/graph2DAnalysisOutcome.ts";
  import { downloadCsvText } from "../csvExport";
  import AnalysisCompletionStatus from "./AnalysisCompletionStatus.svelte";
  import AnalysisErrorMessage from "./AnalysisErrorMessage.svelte";
  import ResultListPager from "./ResultListPager.svelte";
  import ProgressiveList from "./ProgressiveList.svelte";
  import SearchableNodeSelect from "./SearchableNodeSelect.svelte";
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

  const dispatch = createEventDispatcher();
  const pairWitnessPageSize = 25;
  let pairWitnessLimits: Record<string, number> = {};
  let expandedResultKey: string | null = null;
  let selectedResultKey: string | null = null;
  let previousResults = results;
  let criteriaChangedAfterRun = false;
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
    const witnessLabel = pairContextWitnessCount === 1 ? "pair-context witness" : "pair-context witnesses";
    return `${distinctPairCount} ${pairLabel} · ${pairContextWitnessCount} ${witnessLabel}`;
  }
</script>

<section class="contextual-clique" aria-labelledby="contextual-clique-title">
  <div class="heading">
    <div>
      <h4 id="contextual-clique-title">Contextual cohesive group</h4>
      {#if config}
        <small>Finds the largest group of focal nodes in which every pair shares a context node, according to the configured types and relationships.</small>
        <details class="contextual-config">
          <summary>Included types and relationships</summary>
          <dl>
            <div><dt>Focal nodes</dt><dd><code>{JSON.stringify(config.focusNodeTypes)}</code></dd></div>
            <div><dt>Context nodes</dt><dd><code>{JSON.stringify(config.contextNodeTypes)}</code></dd></div>
            <div><dt>Relationships</dt><dd><code>{JSON.stringify(config.edgeTypes)}</code></dd></div>
          </dl>
        </details>
      {:else}
        <small>Configure the focal node types, the context nodes, and the relationships that connect them to make this analysis available.</small>
      {/if}
    </div>
  </div>

  <p class="semantics">
    Every pair must share a context; different pairs may share different ones. The measure is structural.
  </p>
  <details class="semantics-detail">
    <summary>How to interpret this measure</summary>
    <p>It does not require a single context shared by the whole group and does not by itself attribute social meaning to the ties.</p>
  </details>

  <div class="controls">
    <label>
      Focal node group
      <SearchableNodeSelect
        id="contextual-clique-group"
        bind:value={selectedGroup}
        options={searchableGroupOptions}
        ariaLabel="Search for a focal node group"
        placeholder="All focal nodes"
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
    <button type="button" class="run" on:click={run} aria-describedby={actionDescriptionIds} disabled={running || !available || !config}>
      {running ? "Search in progress…" : "Find maximum contextual group"}
    </button>
  </div>

  {#if criteriaChangedAfterRun}
    <p class="criteria-change" role="status">Criteria changed: run the search again to update the result.</p>
  {/if}

  <div id="contextual-clique-readiness" class="readiness" role="status">
    <strong>{available ? "Prerequisites met" : "Prerequisites not met"}</strong>
    <span>{graphNodesCount} nodes · {graphEdgesCount} visible edges · minimum size {config?.minimumSize ?? 3}</span>
    {#if requirementReasons.length > 0}
      <div class="readiness-reasons">
        <ProgressiveList items={requirementReasons} label="missing prerequisites" let:item>
          <div>{item}</div>
        </ProgressiveList>
      </div>
      <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Open Data and mapping</button>
    {/if}
  </div>

  {#if error}
    <AnalysisErrorMessage message={error} />
  {/if}

  {#if hasRun}
    <AnalysisCompletionStatus label={completionLabel} />
    <div class="summary" role="status">
      {#if results.length === 0}
        No contextual group reaches the configured minimum size.
      {:else}
        {#if enumerateAllOptima}{results.length} maximum groups listed · {/if}
        optimal size: <strong>{maximumSize}</strong> focal nodes
      {/if}
      {#if timeMs !== undefined}<span> · {formatItalianNumber(timeMs, 1)} ms</span>{/if}
    </div>
    {#if results.length === 0}
      <div class="no-result-next-step">
        <p>Lower the minimum size or review, in Data, the node types and relationships used to define the context.</p>
        <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Review configuration</button>
      </div>
    {/if}
    <div class="results-heading">
      <strong>Groups and witness contexts</strong>
      <div>
        <button type="button" on:click={exportCsv}>Export CSV</button>
        <button type="button" on:click={clear}>Clear results</button>
      </div>
    </div>
    {#if results.length > 0}
      <ol class="results">
        {#each visibleResults as result, index (`${result.sourceNodeIds.join("\u0000")}-${index}`)}
          <li>
            <div class="group-heading">
              <strong>Group {index + 1} · {result.sourceNodeIds.length} focal nodes</strong>
              <button type="button" aria-pressed={selectedResultKey === pairWitnessKey(result)} on:click={() => highlight(result)}>Highlight in 3D and open the 2D view</button>
            </div>
            <span class="members">
              {result.sourceNodeIds.slice(0, 20).map((sourceId, memberIndex) => displayNode(result.nodeIds[memberIndex], sourceId)).join(" · ")}
              {#if result.sourceNodeIds.length > 20} · +{result.sourceNodeIds.length - 20} more nodes{/if}
            </span>
            <details class="member-evidence">
              <summary>Full list of focal nodes · {result.sourceNodeIds.length}</summary>
              <ProgressiveList items={result.sourceNodeIds} resetKey={result} label="focal nodes" let:item let:index>
                <span>{displayNode(result.nodeIds[index], item)}</span>
              </ProgressiveList>
            </details>
            <details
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
                  label="pair-context witnesses"
                  showMore={() => showMorePairWitnesses(result)}
                />
              {/if}
            </details>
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
  {/if}
</section>

<style>
  .contextual-clique { display: grid; gap: 8px; padding: 12px 0; border-top: 1px solid #cbd5e1; }
  h4 { margin: 0 0 3px; }
  .heading small, .semantics, .readiness { color: #475569; }
  .semantics { margin: 0; }
  .contextual-config, .semantics-detail { min-width: 0; color: #475569; font-size: 0.82rem; }
  .contextual-config summary, .semantics-detail summary { width: fit-content; cursor: pointer; font-weight: 650; }
  .contextual-config summary:focus-visible, .semantics-detail summary:focus-visible { outline: 3px solid #0284c7; outline-offset: 2px; }
  .contextual-config dl { display: grid; gap: 4px; margin: 5px 0 0; }
  .contextual-config dl > div { display: grid; grid-template-columns: minmax(105px, auto) minmax(0, 1fr); gap: 8px; }
  .contextual-config dt { font-weight: 650; }
  .contextual-config dd { min-width: 0; margin: 0; overflow-wrap: anywhere; }
  .semantics-detail p { margin: 5px 0 0; line-height: 1.4; }
  .member-evidence { min-width: 0; margin-top: 4px; color: #475569; font-size: 0.82rem; }
  .member-evidence summary { width: fit-content; cursor: pointer; font-weight: 650; }
  .controls { display: flex; align-items: end; flex-wrap: wrap; gap: 8px; }
  .criteria-change { margin: 0; color: #7c2d12; font-size: 0.9rem; }
  label { display: grid; gap: 3px; font-size: 0.9rem; }
  label :global(.searchable-node-select) { min-width: 150px; }
  .all-optima { display: flex; align-items: center; gap: 6px; }
  .all-optima-help { flex-basis: 100%; margin: -5px 0 0 22px; color: #475569; font-size: 0.78rem; line-height: 1.35; }
  .readiness, .summary { display: grid; gap: 3px; padding: 7px; border-radius: 5px; background: #f8fafc; }
  .readiness-reasons { max-height: 140px; overflow: auto; overflow-wrap: anywhere; }
  .run { min-height: 36px; padding: 7px 10px; border: 1px solid #1e645d; border-radius: 8px; background: #1e645d; color: #fff; font: inherit; font-weight: 650; cursor: pointer; }
  .run:hover:not(:disabled) { border-color: #174f49; background: #174f49; }
  .readiness-action { justify-self: start; min-height: 30px; padding: 5px 8px; border: 1px solid #cbd5e1; border-radius: 6px; background: #fff; color: #0f172a; font: inherit; font-weight: 650; }
  .readiness-action:focus-visible { outline: 3px solid #0284c7; outline-offset: 2px; }
  .no-result-next-step { display: grid; justify-items: start; gap: 7px; padding: 9px; border: 1px solid #e2e8f0; border-radius: 7px; background: #fff; }
  .no-result-next-step p { margin: 0; color: #475569; font-size: 0.84rem; line-height: 1.45; }
  .results-heading, .group-heading { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; }
  .results-heading > div { display: flex; gap: 5px; }
  .results { display: grid; gap: 8px; margin: 0; padding-left: 25px; }
  .results > li { display: grid; gap: 5px; min-width: 0; padding: 8px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc; overflow-wrap: anywhere; }
  .group-heading button[aria-pressed="true"] { border-color: #0f766e; background: #ccfbf1; color: #134e4a; outline: 2px solid #0f766e; outline-offset: 1px; }
  .members { color: #334155; }
  .supporting-records { display: grid; gap: 3px; margin-top: 4px; color: #475569; }
  details summary { cursor: pointer; }
  details ul { display: grid; gap: 5px; margin: 5px 0 0; padding-left: 18px; }
  details small { display: block; color: #475569; }
  button { cursor: pointer; }
</style>
