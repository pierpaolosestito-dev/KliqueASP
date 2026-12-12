<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "../../graph/formatNumber.ts";
  import { displayNodeResultLabel } from "../../graph/nodeResultLabel.ts";
  import { downloadCsvText } from "../../csvExport";
  import { buildKPlexWitnessCsv } from "../../graph/structuralCsvExport.ts";
  import { getStructuralResultPressedState } from "../../graph/structuralResultSelection";
  import { nodeSetSignature } from "../../graph/structuralChartData.ts";
  import type { KPlexCompletionProposal, KPlexCompletionWhyNot, MaximalKPlexWitnessExplanation } from "../../graph/structuralTasks";
  import ResultListPager from "../ResultListPager.svelte";
  import StructuralCompletionCounterfactualPanel from "../StructuralCompletionCounterfactualPanel.svelte";
  import StatTiles from "../charts/StatTiles.svelte";
  import ResultActions from "../analysis/ResultActions.svelte";

  export let task: "kPlex" | "maximalKPlex" = "kPlex";
  export let parameter: number | string = 2;
  export let resultSets: string[][] = [];
  export let highlightedNodeIds: string[] = [];
  export let enumerateAllOptima = false;
  export let enumerateAllMaximalKPlex = false;
  export let timeMs: number | undefined;
  export let running = false;
  export let directedGraph = false;
  export let nodeLabelById: Record<string, string> = {};
  export let sourceIdByNodeId: Record<string, string> = {};
  export let kPlexMissingPairsBySet: Record<string, Array<[string, string]>> = {};
  export let kPlexMaximalityBySet: Record<string, MaximalKPlexWitnessExplanation> = {};
  export let kPlexCounterfactualEnabled = false;
  export let kPlexCounterfactualCandidateCount = 0;
  export let kPlexCounterfactualProposals: KPlexCompletionProposal[] = [];
  export let kPlexCounterfactualWhyNot: KPlexCompletionWhyNot | null = null;
  export let kPlexCounterfactualWhyNotMessage = "";
  export let kPlexCounterfactualHasRun = false;
  export let kPlexCounterfactualError = "";
  export let kPlexCounterfactualTimeMs: number | undefined;
  export let kPlexCounterfactualExcludedCandidateCount = 0;
  export let exportResults: () => void = () => {};

  const dispatch = createEventDispatcher();
  const resultSetPageSize = 50;
  const certificatePageSize = 50;
  let visibleResultSetLimit = resultSetPageSize;
  let selectedKplexSignature = "";
  let kPlexCompletionTargetS = 1;
  let visibleSelectedKplexMissingPairLimit = certificatePageSize;
  let visibleMaximalityCandidateLimit = certificatePageSize;
  let previousResultSets = resultSets;
  let previousSelectedKplexMissingPairs: Array<[string, string]> = [];
  let previousSelectedKplexMaximality: MaximalKPlexWitnessExplanation | undefined;

  $: if (resultSets !== previousResultSets) {
    previousResultSets = resultSets;
    visibleResultSetLimit = resultSetPageSize;
    selectedKplexSignature = "";
  }
  $: visibleResultSets = resultSets.slice(0, visibleResultSetLimit);
  $: resultSize = resultSets[0]?.length ?? 0;
  $: missingTieLimit = Math.max(0, Number(parameter) - 1);
  $: selectedKplexMissingPairs = kPlexMissingPairsBySet[selectedKplexSignature] ?? [];
  $: if (selectedKplexMissingPairs !== previousSelectedKplexMissingPairs) {
    previousSelectedKplexMissingPairs = selectedKplexMissingPairs;
    visibleSelectedKplexMissingPairLimit = certificatePageSize;
  }
  $: visibleSelectedKplexMissingPairs = selectedKplexMissingPairs.slice(0, visibleSelectedKplexMissingPairLimit);
  $: selectedKplexMaximality = kPlexMaximalityBySet[selectedKplexSignature];
  $: if (selectedKplexMaximality !== previousSelectedKplexMaximality) {
    previousSelectedKplexMaximality = selectedKplexMaximality;
    visibleMaximalityCandidateLimit = certificatePageSize;
  }
  $: visibleMaximalityCandidateIds = selectedKplexMaximality?.candidateNodeIds.slice(0, visibleMaximalityCandidateLimit) ?? [];
  $: resultNoun = task === "kPlex" ? "maximum s-plex" : "maximal s-plex";
  $: statItems = [
    { label: "Size", value: `${formatNumber(resultSize, 0)} ${resultSize === 1 ? "node" : "nodes"}`, emphasis: true },
    {
      label: task === "kPlex" ? "Maximum s-plexes" : "Maximal s-plexes",
      value: formatNumber(resultSets.length, 0),
      hint: task === "kPlex"
        ? enumerateAllOptima ? "all optima" : "one optimum shown"
        : enumerateAllMaximalKPlex ? "all maximal" : "one found greedily"
    },
    { label: "Missing ties per node", value: `≤ ${missingTieLimit}`, hint: `s = ${parameter}` },
    ...(timeMs !== undefined ? [{ label: "Time", value: `${formatNumber(timeMs, 1)} ms` }] : [])
  ];

  function resultNodeLabel(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabelById, sourceIdByNodeId);
  }

  function selectResult(nodeIds: string[]) {
    const nextSignature = nodeSetSignature(nodeIds);
    if (nextSignature !== selectedKplexSignature) dispatch("kPlexCohortChange");
    selectedKplexSignature = nextSignature;
    dispatch("highlightKPlexWitness", {
      nodeIds,
      missingTiePairs: kPlexMissingPairsBySet[nextSignature] ?? [],
      parameter: Number(parameter),
      task
    });
  }

  function exportKplexExplanation() {
    if (!selectedKplexSignature) return;
    const nodes = selectedKplexSignature.split("\u0000");
    const semantics = task === "maximalKPlex" ? "inclusion_maximal" : "maximum_cardinality";
    const maximality = selectedKplexMaximality;
    if (semantics === "inclusion_maximal" && !maximality) return;
    const csv = buildKPlexWitnessCsv({
      semantics,
      explanation: {
        nodeIds: nodes,
        missingTiePairs: selectedKplexMissingPairs
      },
      sourceIdByNodeId,
      ...(maximality ? { maximality } : {})
    });
    downloadCsvText(`${task === "maximalKPlex" ? "maximal" : "maximum"}_k_plex_witnesses.csv`, csv);
  }
</script>

{#if resultSets.length > 0}
  <StatTiles items={statItems} ariaLabel={`${resultNoun} summary`} />
  {#if resultSets[0].length === 0}
    <p class="empty">No node was returned in the result.</p>
    <small class="empty-next-step">The candidate domain contains no nodes. If you expected nodes, change the group or remove the filters; if the expected group does not appear, check the mapping in Data.</small>
    <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Review the groups in Data</button>
  {:else}
    <div class="results">
      <div class="results-heading">
        <strong>{task === "kPlex" ? "Maximum-cardinality s-plex" : "Inclusion-maximal s-plexes"}</strong>
        <button type="button" class="csv-button" aria-label={`Download the ${task === "kPlex" ? "maximum" : "maximal"} s-plexes as CSV`} on:click={exportResults}>CSV</button>
      </div>
      <ul class="result-list">
        {#each visibleResultSets as nodeSet, index}
          {@const resultSignature = nodeSetSignature(nodeSet)}
          {@const resultPressed = getStructuralResultPressedState(task, resultSignature, {
            activeSeparatorSignature: "",
            selectedDominatingSignature: "",
            selectedKcoreSignature: "",
            selectedKplexSignature,
            selectedResultSignature: nodeSetSignature(highlightedNodeIds)
          })}
          <li class="result-item" class:selected={selectedKplexSignature === resultSignature}>
            <button type="button" class="result" aria-pressed={resultPressed} on:click={() => selectResult(nodeSet)}>
              <span>{index + 1}. {nodeSet.slice(0, 20).map((id) => resultNodeLabel(id)).join(", ")}{nodeSet.length > 20 ? ` · +${nodeSet.length - 20} more` : ""}</span>
              <span class="size">{nodeSet.length}</span>
            </button>
            {#if selectedKplexSignature === resultSignature}
              <div class="result-expansion kplex-explanation" aria-live="polite">
                <strong>{parameter}-plex certificate</strong>
                {#if task === "maximalKPlex"}
                  <p>No node of the external candidate domain can be added while keeping the property; inclusion-maximality does not claim that this is the largest s-plex.</p>
                  {#if selectedKplexMaximality}
                    {#if selectedKplexMaximality.candidateNodeIds.length > 0}
                      <strong>One constraint blocking the addition of each candidate</strong>
                      <ul>
                        {#each visibleMaximalityCandidateIds as candidateNodeId}
                          {@const blocker = selectedKplexMaximality.blockers.find((item) => item.candidateNodeId === candidateNodeId)}
                          <li>
                            <strong>{resultNodeLabel(candidateNodeId)}</strong>
                            {#if blocker}
                              <ul>
                                {#if blocker.reason === "candidate_degree"}
                                  <li>has {blocker.candidateMissingDegree} non-neighbors in the selected group (fewer than {parameter} would be needed).</li>
                                {:else}
                                  <li>is not adjacent to {resultNodeLabel(blocker.blockingNodeId)}, which already has {blocker.blockingNodeMissingDegree} non-neighbors (the limit is {missingTieLimit}).</li>
                                {/if}
                              </ul>
                            {/if}
                          </li>
                        {/each}
                      </ul>
                      <ResultListPager
                        total={selectedKplexMaximality.candidateNodeIds.length}
                        visible={visibleMaximalityCandidateIds.length}
                        pageSize={certificatePageSize}
                        label="excluded candidates"
                        showMore={() => visibleMaximalityCandidateLimit += certificatePageSize}
                      />
                    {:else}
                      <small>There are no other eligible nodes in the search domain: maximality holds with respect to this domain.</small>
                    {/if}
                  {/if}
                {/if}
                <p>The following pairs are not adjacent; each node appears in no more than {missingTieLimit} {missingTieLimit === 1 ? "pair" : "pairs"}.</p>
                {#if selectedKplexMissingPairs.length > 0}
                  <ul>
                    {#each visibleSelectedKplexMissingPairs as [first, second]}
                      <li>{resultNodeLabel(first)} — {resultNodeLabel(second)}</li>
                    {/each}
                  </ul>
                  <ResultListPager
                    total={selectedKplexMissingPairs.length}
                    visible={visibleSelectedKplexMissingPairs.length}
                    pageSize={certificatePageSize}
                    label="non-adjacent pairs"
                    showMore={() => visibleSelectedKplexMissingPairLimit += certificatePageSize}
                  />
                {:else}
                  <small>There are no missing pairs: this result is a clique.</small>
                {/if}
                {#if task === "maximalKPlex" && !selectedKplexMaximality}
                  <small id="kplex-maximality-export-blocker" class="field-note scenario-readiness-note" role="status">The maximality of this result is not verified; the certificate CSV is not available.</small>
                {/if}
                <ResultActions resultName={`${resultNoun} ${index + 1}`} on:export2D>
                  <button
                    type="button"
                    aria-label={`Download the certificate of ${resultNoun} ${index + 1} as CSV`}
                    aria-describedby={task === "maximalKPlex" && !selectedKplexMaximality ? "kplex-maximality-export-blocker" : undefined}
                    disabled={task === "maximalKPlex" && !selectedKplexMaximality}
                    on:click={exportKplexExplanation}
                  >CSV</button>
                </ResultActions>
                <StructuralCompletionCounterfactualPanel
                  bind:target={kPlexCompletionTargetS}
                  running={running}
                  contextText={`Fixes the nodes of this result and looks for hypothetical edges to make it an s-plex.`}
                  targetLabel="Required value s"
                  minimumTarget={1}
                  maximumTarget={Number(parameter)}
                  targetHelp={`The current group is a ${parameter}-plex; the required value must be between 1 and ${parameter}. Both endpoints of each candidate edge must belong to the group. Type and validity intervals are ignored in this static check.`}
                  unavailableReason={directedGraph ? "S-plex completion requires an undirected graph." : ""}
                  candidateEnabled={kPlexCounterfactualEnabled && !directedGraph}
                  candidateCount={kPlexCounterfactualCandidateCount}
                  proposals={kPlexCounterfactualProposals}
                  whyNot={kPlexCounterfactualWhyNot}
                  whyNotMessage={kPlexCounterfactualWhyNotMessage}
                  hasRun={kPlexCounterfactualHasRun}
                  error={kPlexCounterfactualError}
                  timeMs={kPlexCounterfactualTimeMs}
                  excludedCandidateCount={kPlexCounterfactualExcludedCandidateCount}
                  cohortNodeIds={selectedKplexSignature.split("\u0000")}
                  sourceIdByNodeId={sourceIdByNodeId}
                  nodeLabelById={nodeLabelById}
                  enumerateAllOptima={task === "kPlex" && enumerateAllOptima}
                  showEnumeration={true}
                  on:criteriaChange={() => dispatch("kPlexCohortChange")}
                  on:openData
                  on:run={(event) => dispatch("kPlexCompletion", { targetS: event.detail.target, cohortNodeIds: event.detail.cohortNodeIds, enumerateAllOptima: event.detail.enumerateAllOptima })}
                  on:highlight
                  on:highlightCounterfactual
                  on:export2D
                />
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
