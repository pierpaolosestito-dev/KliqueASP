<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "../../graph/formatNumber.ts";
  import { displayNodeResultLabel } from "../../graph/nodeResultLabel.ts";
  import { downloadCsvText } from "../../csvExport";
  import { buildDominatingSetInfeasibilityCsv, buildDominatingSetWitnessCsv } from "../../graph/structuralCsvExport.ts";
  import { countCoveredTargets, nodeSetSignature, summarizeDominatingCoverageByNode } from "../../graph/structuralChartData.ts";
  import type { StructuralEdgeEvidence } from "../../graph/structuralEdgeEvidence.ts";
  import { getStructuralResultPressedState } from "../../graph/structuralResultSelection";
  import type { DominatingSetCoverageWitness } from "../../graph/structuralTasks";
  import ResultListPager from "../ResultListPager.svelte";
  import SearchableNodeSelect from "../SearchableNodeSelect.svelte";
  import StatTiles from "../charts/StatTiles.svelte";
  import BarList from "../charts/BarList.svelte";
  import ResultActions from "../analysis/ResultActions.svelte";

  export let resultSets: string[][] = [];
  export let highlightedNodeIds: string[] = [];
  export let enumerateAllOptima = false;
  export let coverageTargetCount: number | undefined;
  export let dominatingSetSupportBySet: Record<string, DominatingSetCoverageWitness[]> = {};
  export let dominatingSetUncoverableTargetNodeIds: string[] = [];
  export let selectedGroup = "";
  export let selectedTargetGroup = "";
  export let timeMs: number | undefined;
  export let nodeLabelById: Record<string, string> = {};
  export let sourceIdByNodeId: Record<string, string> = {};
  export let evidence: StructuralEdgeEvidence;
  export let exportResults: () => void = () => {};

  const dispatch = createEventDispatcher();
  const resultSetPageSize = 50;
  const certificatePageSize = 50;
  let visibleResultSetLimit = resultSetPageSize;
  let selectedDominatingSignature = "";
  let selectedDominatingTargetId = "";
  let visibleDominatingTargetCoverageLimit = certificatePageSize;
  let visibleDominatingSupportRecordLimits: Record<string, number> = {};
  let visibleUncoverableTargetLimit = certificatePageSize;
  let previousResultSets = resultSets;
  let previousUncoverableTargetIds = dominatingSetUncoverableTargetNodeIds;

  $: if (resultSets !== previousResultSets) {
    previousResultSets = resultSets;
    visibleResultSetLimit = resultSetPageSize;
    selectedDominatingSignature = "";
    selectedDominatingTargetId = "";
  }
  $: if (dominatingSetUncoverableTargetNodeIds !== previousUncoverableTargetIds) {
    previousUncoverableTargetIds = dominatingSetUncoverableTargetNodeIds;
    visibleUncoverableTargetLimit = certificatePageSize;
  }
  $: visibleResultSets = resultSets.slice(0, visibleResultSetLimit);
  $: visibleUncoverableTargetIds = dominatingSetUncoverableTargetNodeIds.slice(0, visibleUncoverableTargetLimit);
  $: resultSize = resultSets[0]?.length ?? 0;
  $: selectedDominatingCoverage = dominatingSetSupportBySet[selectedDominatingSignature] ?? [];
  $: selectedDominatingTargetIds = [...new Set(selectedDominatingCoverage.map((item) => item.targetNodeId))].sort();
  $: selectedDominatingTargetCoverage = selectedDominatingCoverage.filter((item) =>
    item.targetNodeId === selectedDominatingTargetId
  );
  $: visibleSelectedDominatingTargetCoverage = selectedDominatingTargetCoverage.slice(0, visibleDominatingTargetCoverageLimit);
  $: selectedDominatingTargetSearchOptions = selectedDominatingTargetIds.map((targetId) => ({
    value: targetId,
    label: resultNodeLabel(targetId)
  }));
  $: totalTargets = coverageTargetCount ?? 0;
  $: coveredTargets = selectedDominatingCoverage.length > 0 ? countCoveredTargets(selectedDominatingCoverage) : totalTargets;
  $: statItems = [
    { label: "Selected nodes", value: formatNumber(resultSize, 0), emphasis: true },
    {
      label: "Targets covered",
      value: `${formatNumber(coveredTargets, 0)} / ${formatNumber(totalTargets, 0)}`,
      hint: selectedTargetGroup ? `group ${selectedTargetGroup}` : "all visible nodes"
    },
    { label: "Minimum results", value: formatNumber(resultSets.length, 0), hint: enumerateAllOptima ? "all optima" : "one optimum shown" },
    ...(timeMs !== undefined ? [{ label: "Time", value: `${formatNumber(timeMs, 1)} ms` }] : [])
  ];
  $: coverageByNodeBars = summarizeDominatingCoverageByNode(selectedDominatingCoverage).map((row) => ({
    id: row.nodeId,
    label: resultNodeLabel(row.nodeId),
    value: row.targetCount,
    valueLabel: `${formatNumber(row.targetCount, 0)} ${row.targetCount === 1 ? "target" : "targets"}`
  }));

  function resultNodeLabel(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabelById, sourceIdByNodeId);
  }

  function selectResult(nodeIds: string[]) {
    selectedDominatingSignature = nodeSetSignature(nodeIds);
    visibleDominatingTargetCoverageLimit = certificatePageSize;
    visibleDominatingSupportRecordLimits = {};
    const coverage = dominatingSetSupportBySet[selectedDominatingSignature] ?? [];
    selectedDominatingTargetId = [...new Set(coverage.map((item) => item.targetNodeId))].sort()[0] ?? "";
    const edgeIds = coverage.flatMap((item) => item.supportingRecords.map((record) => record.edgeIdentity));
    dispatch("highlightDominatingSet", { nodeIds, edgeIds });
  }

  function highlightDominatingTarget(event: Event) {
    if (!selectedDominatingSignature) return;
    const changeValue = (event as CustomEvent<{ value?: string }>).detail?.value;
    selectedDominatingTargetId = changeValue ?? (event.currentTarget as HTMLSelectElement).value;
    visibleDominatingTargetCoverageLimit = certificatePageSize;
    visibleDominatingSupportRecordLimits = {};
    const nodeIds = selectedDominatingSignature.split("\u0000");
    const coverage = (dominatingSetSupportBySet[selectedDominatingSignature] ?? [])
      .filter((item) => item.targetNodeId === selectedDominatingTargetId);
    const edgeIds = coverage.flatMap((item) =>
      item.supportingRecords.map((record) => record.edgeIdentity)
    );
    dispatch("highlightDominatingSet", { nodeIds, edgeIds, targetNodeId: selectedDominatingTargetId });
  }

  function showMoreDominatingSupportRecords(coveringNodeId: string) {
    visibleDominatingSupportRecordLimits = {
      ...visibleDominatingSupportRecordLimits,
      [coveringNodeId]: (visibleDominatingSupportRecordLimits[coveringNodeId] ?? certificatePageSize) + certificatePageSize
    };
  }

  function exportDominatingSetExplanation() {
    if (!selectedDominatingSignature) return;
    const coverage = dominatingSetSupportBySet[selectedDominatingSignature] ?? [];
    const csv = buildDominatingSetWitnessCsv({
      coverage,
      sourceIdByNodeId,
      edgeProvenanceSummary: evidence.provenanceSummary,
      structuredEdgeEvidence: evidence.structuredEvidence
    });
    downloadCsvText("dominating_set_witnesses.csv", csv);
  }

  function exportDominatingSetWhyNot() {
    if (dominatingSetUncoverableTargetNodeIds.length === 0) return;
    const csv = buildDominatingSetInfeasibilityCsv({
      uncoverableTargetNodeIds: dominatingSetUncoverableTargetNodeIds,
      sourceIdByNodeId,
      nodeLabels: nodeLabelById,
      candidateGroup: selectedGroup,
      targetGroup: selectedTargetGroup
    });
    downloadCsvText("dominating_set_why_not.csv", csv);
  }
</script>

{#if dominatingSetUncoverableTargetNodeIds.length > 0}
  <section class="dominating-explanation" aria-label="Diagnosis of the impossible covering">
    <strong>Why the covering is impossible</strong>
    <p>These target nodes cannot be covered either by selecting them or through an adjacent candidate node in the current undirected graph.</p>
    <StatTiles items={[{ label: "Targets that cannot be covered", value: formatNumber(dominatingSetUncoverableTargetNodeIds.length, 0), emphasis: true }]} ariaLabel="Uncovered targets" />
    <ul>
      {#each visibleUncoverableTargetIds as nodeId (nodeId)}
        <li>
          <button type="button" on:click={() => dispatch("highlight", [nodeId])}>
            {resultNodeLabel(nodeId)}
          </button>
        </li>
      {/each}
    </ul>
    <ResultListPager
      total={dominatingSetUncoverableTargetNodeIds.length}
      visible={visibleUncoverableTargetIds.length}
      pageSize={certificatePageSize}
      label="uncovered target nodes"
      showMore={() => visibleUncoverableTargetLimit += certificatePageSize}
    />
    <button type="button" class="csv-button" aria-label="Download the diagnosis of the impossible covering as CSV" on:click={exportDominatingSetWhyNot}>CSV</button>
  </section>
{/if}

{#if resultSets.length > 0}
  <StatTiles items={statItems} ariaLabel="Minimum dominating set summary" />
  {#if resultSets[0].length === 0}
    <p class="empty">There are no selected nodes: the target domain is empty.</p>
    <small class="empty-next-step">If you expected nodes to cover, review the target group and the filters in View, or check the group mapping in Data.</small>
    <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Review the groups in Data</button>
  {:else}
    <div class="results">
      <div class="results-heading">
        <strong>Selected nodes</strong>
        <button type="button" class="csv-button" aria-label="Download the minimum dominating sets as CSV" on:click={exportResults}>CSV</button>
      </div>
      <ul class="result-list">
        {#each visibleResultSets as nodeSet, index}
          {@const resultSignature = nodeSetSignature(nodeSet)}
          {@const resultPressed = getStructuralResultPressedState("dominatingSet", resultSignature, {
            activeSeparatorSignature: "",
            selectedDominatingSignature,
            selectedKcoreSignature: "",
            selectedKplexSignature: "",
            selectedResultSignature: nodeSetSignature(highlightedNodeIds)
          })}
          <li class="result-item" class:selected={selectedDominatingSignature === resultSignature}>
            <button type="button" class="result" aria-pressed={resultPressed} on:click={() => selectResult(nodeSet)}>
              <span>{index + 1}. {nodeSet.slice(0, 20).map((id) => resultNodeLabel(id)).join(", ")}{nodeSet.length > 20 ? ` · +${nodeSet.length - 20} more` : ""}</span>
              <span class="size">{nodeSet.length}</span>
            </button>
            {#if selectedDominatingSignature === resultSignature}
              <div class="result-expansion dominating-explanation" aria-live="polite">
                {#if coverageByNodeBars.length > 0}
                  <strong class="chart-title">Targets covered by each selected node</strong>
                  <BarList items={coverageByNodeBars} ariaLabel="Number of targets covered by each selected node" labelHeader="Selected node" valueHeader="Targets" limit={10} />
                {/if}
                <strong>Coverage of the selected target</strong>
                <label>
                  Target node
                  <SearchableNodeSelect
                    id="dominating-set-target-node"
                    bind:value={selectedDominatingTargetId}
                    options={selectedDominatingTargetSearchOptions}
                    ariaLabel="Search for the target node to inspect"
                    placeholder="Search for a target node…"
                    on:change={highlightDominatingTarget}
                  />
                </label>
                <ul>
                  {#each visibleSelectedDominatingTargetCoverage as item (item.coveringNodeId)}
                    <li>
                      {#if item.targetNodeId === item.coveringNodeId}
                        Covered by itself because it is selected.
                      {:else}
                        Covered by the selected node {resultNodeLabel(item.coveringNodeId)} through
                        {#if item.supportingRecords.length > 0}
                          {@const visibleSupportingRecords = item.supportingRecords.slice(0, visibleDominatingSupportRecordLimits[item.coveringNodeId] ?? certificatePageSize)}
                          {#each visibleSupportingRecords as record, recordIndex}{recordIndex > 0 ? ", " : ""}{evidence.recordDescription(record)}{/each}.
                          <ResultListPager
                            total={item.supportingRecords.length}
                            visible={visibleSupportingRecords.length}
                            pageSize={certificatePageSize}
                            label={`edge records for ${resultNodeLabel(item.coveringNodeId)}`}
                            showMore={() => showMoreDominatingSupportRecords(item.coveringNodeId)}
                          />
                        {:else}
                          an adjacency without a resolved source record.
                        {/if}
                      {/if}
                    </li>
                  {/each}
                </ul>
                <ResultListPager
                  total={selectedDominatingTargetCoverage.length}
                  visible={visibleSelectedDominatingTargetCoverage.length}
                  pageSize={certificatePageSize}
                  label="coverage relationships"
                  showMore={() => visibleDominatingTargetCoverageLimit += certificatePageSize}
                />
                <ResultActions resultName={`dominating set ${index + 1}`} on:export2D>
                  <button type="button" aria-label={`Download the coverage certificate of dominating set ${index + 1} as CSV`} on:click={exportDominatingSetExplanation}>CSV</button>
                </ResultActions>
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
    </div>
  {/if}
{/if}
