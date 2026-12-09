<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "../../graph/formatNumber.ts";
  import { displayNodeResultLabel } from "../../graph/nodeResultLabel.ts";
  import { downloadCsvText } from "../../csvExport";
  import { buildSeparatorCertificateCsv } from "../../graph/structuralCsvExport.ts";
  import { nodeSetSignature, summarizeSeparatorCosts } from "../../graph/structuralChartData.ts";
  import type { StructuralEdgeEvidence } from "../../graph/structuralEdgeEvidence.ts";
  import { getStructuralResultPressedState } from "../../graph/structuralResultSelection";
  import ProgressiveList from "../ProgressiveList.svelte";
  import ResultListPager from "../ResultListPager.svelte";
  import StatTiles from "../charts/StatTiles.svelte";
  import BarList from "../charts/BarList.svelte";
  import SeparatorReachableSide from "./SeparatorReachableSide.svelte";
  import ResultActions from "../analysis/ResultActions.svelte";

  export let task: "minimumNodeSeparator" | "minimumCostNodeSeparator" | "minimumEdgeSeparator" | "minimumCostEdgeSeparator" = "minimumNodeSeparator";
  export let resultSets: string[][] = [];
  export let highlightedNodeIds: string[] = [];
  export let enumerateAllOptima = false;
  export let minimumCutCost: number | undefined;
  export let minimumNodeRemovalCost: number | undefined;
  export let separatorReachableBySet: Record<string, string[]> = {};
  /** Removal cost of each node or edge record, when the graph maps one (cost tasks only). */
  export let separatorRemovalCostById: Record<string, number> = {};
  export let startNodeId = "";
  export let goalNodeId = "";
  export let timeMs: number | undefined;
  export let nodeLabelById: Record<string, string> = {};
  export let sourceIdByNodeId: Record<string, string> = {};
  export let sourceIdByEdgeId: Record<string, string> = {};
  export let evidence: StructuralEdgeEvidence;
  export let exportResults: () => void = () => {};

  const dispatch = createEventDispatcher();
  const resultSetPageSize = 50;
  let visibleResultSetLimit = resultSetPageSize;
  let selectedSeparatorSignature = "";
  let sideHighlighted = false;
  let previousResultSets = resultSets;

  $: if (resultSets !== previousResultSets) {
    previousResultSets = resultSets;
    visibleResultSetLimit = resultSetPageSize;
    selectedSeparatorSignature = "";
    sideHighlighted = false;
  }
  $: visibleResultSets = resultSets.slice(0, visibleResultSetLimit);
  $: edgeTask = task === "minimumEdgeSeparator" || task === "minimumCostEdgeSeparator";
  $: costTask = task === "minimumCostEdgeSeparator" || task === "minimumCostNodeSeparator";
  $: totalCost = task === "minimumCostEdgeSeparator" ? minimumCutCost : minimumNodeRemovalCost;
  $: elementNoun = edgeTask ? "edge" : "node";
  $: resultNoun = task === "minimumNodeSeparator"
    ? "node separator"
    : task === "minimumCostNodeSeparator" ? "minimum-cost node separator" : task === "minimumEdgeSeparator" ? "edge cut" : "minimum-cost edge cut";
  $: resultSize = resultSets[0]?.length ?? 0;
  $: defaultSeparatorSignature = resultSets.length > 0 ? nodeSetSignature(resultSets[0]) : "";
  $: activeSeparatorSignature = selectedSeparatorSignature || defaultSeparatorSignature;
  $: selectedSeparatorReachable = separatorReachableBySet[activeSeparatorSignature] ?? [];
  $: reachableLabels = selectedSeparatorReachable.map((nodeId) => resultNodeLabel(nodeId));
  $: statItems = [
    { label: edgeTask ? "Removed edges" : "Removed nodes", value: formatNumber(resultSize, 0), emphasis: !costTask },
    ...(costTask ? [{ label: "Total cost", value: totalCost === undefined ? "n/a" : formatNumber(totalCost, 0), emphasis: true }] : []),
    { label: costTask ? "Minimum-cost solutions" : "Minimum solutions", value: formatNumber(resultSets.length, 0), hint: enumerateAllOptima ? "all optima" : "one optimum shown" },
    ...(timeMs !== undefined ? [{ label: "Time", value: `${formatNumber(timeMs, 1)} ms` }] : [])
  ];

  function resultNodeLabel(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabelById, sourceIdByNodeId);
  }

  function elementLabel(id: string): string {
    return edgeTask ? sourceIdByEdgeId[id] ?? id : resultNodeLabel(id);
  }

  function costBars(removedIds: string[]) {
    if (!costTask) return [];
    return (summarizeSeparatorCosts(removedIds, separatorRemovalCostById) ?? []).map((row) => ({
      id: row.id,
      label: elementLabel(row.id),
      value: row.cost,
      valueLabel: formatNumber(row.cost, 0)
    }));
  }

  function selectSeparator(ids: string[]) {
    selectedSeparatorSignature = nodeSetSignature(ids);
    sideHighlighted = false;
    if (edgeTask) dispatch("highlightEdges", ids);
    else dispatch("highlight", ids);
  }

  function highlightSeparatorReachableSide() {
    if (selectedSeparatorReachable.length > 0) {
      dispatch("highlightSeparatorSide", selectedSeparatorReachable);
      sideHighlighted = true;
    }
  }

  function exportSeparatorCertificate() {
    if (resultSets.length === 0) return;
    const witnesses = resultSets.map((removedIds) => ({
      removedIds,
      reachableNodeIds: separatorReachableBySet[nodeSetSignature(removedIds)] ?? []
    }));
    const csv = buildSeparatorCertificateCsv({
      task,
      startTerminalId: startNodeId,
      goalTerminalId: goalNodeId,
      witnesses,
      edgeTask,
      sourceIdByNodeId,
      sourceIdByEdgeId,
      edgeProvenanceSummary: evidence.provenanceSummary,
      structuredEdgeEvidence: evidence.structuredEvidence
    });
    downloadCsvText(`${task}_certificate.csv`, csv);
  }
</script>

{#if resultSets.length > 0}
  <StatTiles items={statItems} ariaLabel={`${resultNoun} summary`} />
  <div class="results">
    <div class="results-heading">
      <strong>{edgeTask ? "Removed edges" : "Removed nodes"}</strong>
      <button type="button" class="csv-button" aria-label={`Download the ${resultNoun}s as CSV`} on:click={exportResults}>CSV</button>
      <button type="button" class="csv-button" aria-label="Download the separation certificate of every result as CSV" on:click={exportSeparatorCertificate}>Certificate CSV</button>
    </div>
    {#if resultSets[0].length === 0}
      <p class="empty">The terminals were already disconnected: no {edgeTask ? "edges" : "nodes"} need to be removed.</p>
    {:else}
      <ul class="result-list">
        {#each visibleResultSets as removedIds, index}
          {@const resultSignature = nodeSetSignature(removedIds)}
          {@const resultPressed = getStructuralResultPressedState(task, resultSignature, {
            activeSeparatorSignature,
            selectedDominatingSignature: "",
            selectedKcoreSignature: "",
            selectedKplexSignature: "",
            selectedResultSignature: nodeSetSignature(highlightedNodeIds)
          })}
          {@const resultProvenanceEntries = edgeTask ? evidence.provenanceEntries(removedIds) : []}
          {@const elementCostBars = activeSeparatorSignature === resultSignature ? costBars(removedIds) : []}
          <li class="result-item" class:selected={activeSeparatorSignature === resultSignature}>
            <button type="button" class="result" aria-pressed={resultPressed} on:click={() => selectSeparator(removedIds)}>
              <span>{index + 1}. {removedIds.slice(0, 20).map((id) => elementLabel(id)).join(", ")}{removedIds.length > 20 ? ` · +${removedIds.length - 20} more` : ""}</span>
              <span class="size">{removedIds.length}</span>
            </button>
            {#if activeSeparatorSignature === resultSignature}
              <div class="result-expansion separator-explanation" aria-live="polite">
                <details class="result-evidence">
                  <summary>{edgeTask ? "List of removed edges" : "List of removed nodes"} · {removedIds.length}</summary>
                  <ProgressiveList items={removedIds} resetKey={resultSignature} label={edgeTask ? "removed edges" : "removed nodes"} let:item>
                    <span>{elementLabel(item)}</span>
                  </ProgressiveList>
                </details>
                {#if resultProvenanceEntries.length > 0}
                  <details class="result-evidence">
                    <summary>Declared sources · {resultProvenanceEntries.length} edge records</summary>
                    <ProgressiveList items={resultProvenanceEntries} resetKey={resultSignature} label="declared sources of the edges" let:item>
                      <span><code>{item.label}</code>: {item.provenance}</span>
                    </ProgressiveList>
                  </details>
                {/if}
                {#if elementCostBars.length > 0}
                  <strong class="chart-title">Cost of each removed {elementNoun}</strong>
                  <BarList items={elementCostBars} ariaLabel={`Removal cost of each removed ${elementNoun}`} labelHeader={edgeTask ? "Edge" : "Node"} valueHeader="Cost" limit={10} />
                {/if}
                {#if selectedSeparatorReachable.length > 0}
                  <SeparatorReachableSide
                    nodeLabels={reachableLabels}
                    startLabel={resultNodeLabel(startNodeId)}
                    goalLabel={resultNodeLabel(goalNodeId)}
                    highlighted={sideHighlighted}
                    on:highlightSide={highlightSeparatorReachableSide}
                  />
                {/if}
                {#if selectedSeparatorSignature === resultSignature}
                  <ResultActions resultName={`${resultNoun} ${index + 1}${sideHighlighted ? " (source side)" : ""}`} on:export2D />
                {/if}
              </div>
            {/if}
          </li>
        {/each}
      </ul>
      <ResultListPager
        total={resultSets.length}
        visible={visibleResultSets.length}
        pageSize={resultSetPageSize}
        label="results"
        showMore={() => visibleResultSetLimit += resultSetPageSize}
      />
    {/if}
    {#if resultSets[0].length === 0 && selectedSeparatorReachable.length > 0}
      <div class="separator-explanation" aria-live="polite">
        <SeparatorReachableSide
          nodeLabels={reachableLabels}
          startLabel={resultNodeLabel(startNodeId)}
          goalLabel={resultNodeLabel(goalNodeId)}
          highlighted={sideHighlighted}
          on:highlightSide={highlightSeparatorReachableSide}
        />
        {#if sideHighlighted}
          <ResultActions resultName="source side" on:export2D />
        {/if}
      </div>
    {/if}
  </div>
{/if}
