<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "../../graph/formatNumber.ts";
  import { displayNodeResultLabel } from "../../graph/nodeResultLabel.ts";
  import { downloadCsvText } from "../../csvExport";
  import { buildCompactKCoreWitnessCsv } from "../../graph/structuralCsvExport.ts";
  import { buildKCoreNumbersCsv, buildKCorePeelingCsv } from "../../graph/structuralResultCsv.ts";
  import { getNodeIdsAtCoreThreshold, nodeSetSignature, summarizeCoreNumberLevels } from "../../graph/structuralChartData.ts";
  import type { StructuralEdgeEvidence } from "../../graph/structuralEdgeEvidence.ts";
  import { getStructuralResultPressedState } from "../../graph/structuralResultSelection";
  import type { DirectedKCoreMode, KCoreCompletionWhyNot, KCorePeelingCertificate, KCoreSupportingPair, KPlexCompletionProposal } from "../../graph/structuralTasks";
  import ProgressiveList from "../ProgressiveList.svelte";
  import ResultListPager from "../ResultListPager.svelte";
  import SearchableNodeSelect from "../SearchableNodeSelect.svelte";
  import StructuralCompletionCounterfactualPanel from "../StructuralCompletionCounterfactualPanel.svelte";
  import StatTiles from "../charts/StatTiles.svelte";
  import BarList from "../charts/BarList.svelte";
  import ResultActions from "../analysis/ResultActions.svelte";
  import KCorePeelingBlock from "./KCorePeelingCertificate.svelte";

  export let parameter: number | string = 2;
  export let resultSets: string[][] = [];
  export let highlightedNodeIds: string[] = [];
  export let directedGraph = false;
  export let kCoreMode: DirectedKCoreMode | "" = "";
  export let includeKCoreNumbers = false;
  export let kCoreNumbers: Record<string, number> | null = null;
  export let kCoreProfileTimeMs: number | undefined;
  export let explainKCoreExclusions = false;
  export let kCoreSupportBySet: Record<string, KCoreSupportingPair[]> = {};
  export let kCorePeelingBySet: Record<string, KCorePeelingCertificate[]> = {};
  export let timeMs: number | undefined;
  export let running = false;
  export let selectedGroup = "";
  export let nodeLabelById: Record<string, string> = {};
  export let sourceIdByNodeId: Record<string, string> = {};
  export let evidence: StructuralEdgeEvidence;
  export let kCoreCounterfactualEnabled = false;
  export let kCoreCounterfactualUnavailableReason = "";
  export let kCoreCounterfactualCandidateCount = 0;
  export let kCoreCounterfactualProposals: KPlexCompletionProposal[] = [];
  export let kCoreCounterfactualWhyNot: KCoreCompletionWhyNot | null = null;
  export let kCoreCounterfactualWhyNotMessage = "";
  export let kCoreCounterfactualHasRun = false;
  export let kCoreCounterfactualError = "";
  export let kCoreCounterfactualTimeMs: number | undefined;
  export let kCoreCounterfactualExcludedCandidateCount = 0;
  /** Bound by the panel: the legacy certificate export in Method details uses it. */
  export let selectedKcoreSignature = "";
  export let exportResults: () => void = () => {};

  const dispatch = createEventDispatcher();
  const certificatePageSize = 50;
  let selectedKcoreNodeId = "";
  let selectedCoreLevel: number | null = null;
  let kCoreCompletionTarget = Number(parameter) + 1;
  let kCoreCompletionEnumerateAllOptima = false;
  let previousKCoreSourceParameter = Number(parameter);
  let visibleSelectedKcorePairLimit = certificatePageSize;
  let visibleSupportRecordLimits: Record<string, number> = {};
  let previousResultSets = resultSets;
  let previousSelectedKcoreNodePairs: KCoreSupportingPair[] = [];
  let previousSelectedKcoreNodeId = "";
  let previousKCoreNumbers = kCoreNumbers;

  $: if (resultSets !== previousResultSets) {
    previousResultSets = resultSets;
    selectedKcoreSignature = "";
    selectedKcoreNodeId = "";
  }
  $: if (kCoreNumbers !== previousKCoreNumbers) {
    previousKCoreNumbers = kCoreNumbers;
    selectedCoreLevel = null;
  }
  $: if (Number.isSafeInteger(Number(parameter)) && Number(parameter) !== previousKCoreSourceParameter) {
    previousKCoreSourceParameter = Number(parameter);
    kCoreCompletionTarget = Number(parameter) + 1;
  }
  $: kCoreNeighborLabel = !directedGraph
    ? "neighbors"
    : kCoreMode === "in" ? "predecessors" : kCoreMode === "out" ? "successors" : kCoreMode === "mutual" ? "mutual neighbors" : "neighbors";
  $: kCoreNeighborSingularLabel = !directedGraph
    ? "neighbor"
    : kCoreMode === "in" ? "predecessor" : kCoreMode === "out" ? "successor" : kCoreMode === "mutual" ? "mutual neighbor" : "neighbor";
  $: modeLabel = directedGraph ? kCoreMode : "undirected";
  $: resultEmpty = resultSets.length > 0 && resultSets[0].length === 0;
  $: coreSize = resultSets[0]?.length ?? 0;
  $: coreLevels = includeKCoreNumbers && kCoreNumbers ? summarizeCoreNumberLevels(kCoreNumbers) : [];
  $: highestCoreNumber = coreLevels.at(-1)?.coreNumber;
  $: highlightedSignature = nodeSetSignature(highlightedNodeIds);
  $: highlightedCoreLevel = selectedCoreLevel !== null &&
    nodeSetSignature(getNodeIdsAtCoreThreshold(kCoreNumbers, selectedCoreLevel)) === highlightedSignature &&
    highlightedNodeIds.length > 0
    ? selectedCoreLevel
    : null;
  $: coreLevelBars = coreLevels.map((level) => ({
    id: String(level.coreNumber),
    label: `Core ${level.coreNumber}`,
    value: level.nodeIds.length,
    valueLabel: `${formatNumber(level.nodeIds.length, 0)} ${level.nodeIds.length === 1 ? "node" : "nodes"}`,
    title: `Core number ${level.coreNumber}: ${level.nodeIds.length} ${level.nodeIds.length === 1 ? "node" : "nodes"}; the ${level.coreNumber}-core has ${level.coreSize} ${level.coreSize === 1 ? "node" : "nodes"}. Select to highlight it.`,
    emphasis: level.coreNumber === highestCoreNumber
  }));
  $: selectedLevel = coreLevels.find((level) => level.coreNumber === selectedCoreLevel);
  $: statItems = [
    { label: "Nodes in the k-core", value: formatNumber(coreSize, 0), emphasis: true },
    { label: "Threshold", value: `k = ${parameter}`, hint: directedGraph ? `${kCoreNeighborLabel}` : undefined },
    ...(highestCoreNumber !== undefined ? [{ label: "Highest core number", value: formatNumber(highestCoreNumber, 0) }] : []),
    ...(timeMs !== undefined ? [{ label: "Time", value: `${formatNumber(timeMs, 1)} ms` }] : [])
  ];
  $: selectedKcoreSupportPairs = kCoreSupportBySet[selectedKcoreSignature] ?? [];
  $: selectedKcorePeeling = kCorePeelingBySet[selectedKcoreSignature] ?? [];
  $: selectedKcoreNodePairs = selectedKcoreSupportPairs.filter((pair) =>
    directedGraph && kCoreMode !== ""
      ? pair.sourceNodeId === selectedKcoreNodeId
      : pair.sourceNodeId === selectedKcoreNodeId || pair.targetNodeId === selectedKcoreNodeId
  );
  $: if (selectedKcoreNodePairs !== previousSelectedKcoreNodePairs || selectedKcoreNodeId !== previousSelectedKcoreNodeId) {
    previousSelectedKcoreNodePairs = selectedKcoreNodePairs;
    previousSelectedKcoreNodeId = selectedKcoreNodeId;
    visibleSelectedKcorePairLimit = certificatePageSize;
  }
  $: visibleSelectedKcorePairs = selectedKcoreNodePairs.slice(0, visibleSelectedKcorePairLimit);
  $: selectedKcoreNeighborIds = selectedKcoreNodePairs.map((pair) =>
    directedGraph && kCoreMode !== ""
      ? pair.targetNodeId
      : pair.sourceNodeId === selectedKcoreNodeId ? pair.targetNodeId : pair.sourceNodeId
  );
  $: selectedKcoreSearchOptions = (resultSets.find((set) => nodeSetSignature(set) === selectedKcoreSignature) ?? [])
    .map((nodeId) => ({ value: nodeId, label: resultNodeLabel(nodeId) }));

  function resultNodeLabel(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabelById, sourceIdByNodeId);
  }

  function pairKey(pair: KCoreSupportingPair): string {
    return `${pair.sourceNodeId}\u0000${pair.targetNodeId}`;
  }

  function visibleSupportRecords(pair: KCoreSupportingPair) {
    return pair.supportingRecords.slice(0, visibleSupportRecordLimits[pairKey(pair)] ?? certificatePageSize);
  }

  function showMoreSupportRecords(pair: KCoreSupportingPair) {
    const key = pairKey(pair);
    visibleSupportRecordLimits = {
      ...visibleSupportRecordLimits,
      [key]: (visibleSupportRecordLimits[key] ?? certificatePageSize) + certificatePageSize
    };
  }

  function selectResult(nodeIds: string[]) {
    const nextSignature = nodeSetSignature(nodeIds);
    if (nextSignature !== selectedKcoreSignature) dispatch("kCoreCohortChange");
    selectedKcoreSignature = nextSignature;
    selectedKcoreNodeId = nodeIds[0] ?? "";
    selectedCoreLevel = null;
    visibleSupportRecordLimits = {};
    const supportingEdgeIds = (kCoreSupportBySet[selectedKcoreSignature] ?? []).flatMap((pair) =>
      pair.supportingRecords.map((record) => record.edgeIdentity)
    );
    dispatch("highlightKCore", { nodeIds, edgeIds: supportingEdgeIds });
  }

  function highlightKCoreProfile(threshold: number) {
    const nodeIds = getNodeIdsAtCoreThreshold(kCoreNumbers, threshold);
    selectedKcoreSignature = "";
    selectedKcoreNodeId = "";
    selectedCoreLevel = threshold;
    dispatch("highlightKCoreProfile", nodeIds);
  }

  function exportKCoreNumbers() {
    if (!kCoreNumbers) return;
    const file = buildKCoreNumbersCsv({ coreNumbers: kCoreNumbers, kCoreMode: modeLabel, selectedGroup, sourceIdByNodeId });
    downloadCsvText(file.filename, file.csv);
  }

  function exportCompactKcoreExplanation() {
    if (!selectedKcoreSignature) return;
    const nodes = selectedKcoreSignature.split("\u0000");
    const csv = buildCompactKCoreWitnessCsv({
      nodeIds: nodes,
      supportPairs: kCoreSupportBySet[selectedKcoreSignature] ?? [],
      directedGraph,
      kCoreMode,
      requiredK: Number(parameter),
      sourceIdByNodeId,
      edgeProvenanceSummary: evidence.provenanceSummary,
      structuredEdgeEvidence: evidence.structuredEvidence
    });
    downloadCsvText("k_core_witnesses_v2.csv", csv);
  }

  function exportPeeling(signature: string) {
    if (!Object.prototype.hasOwnProperty.call(kCorePeelingBySet, signature)) return;
    const peeling = kCorePeelingBySet[signature] ?? [];
    if (peeling.length === 0) return;
    const file = buildKCorePeelingCsv({ peeling, parameter, kCoreMode: modeLabel, sourceIdByNodeId, evidence });
    downloadCsvText(file.filename, file.csv);
  }
</script>

{#if resultSets.length > 0}
  <StatTiles items={statItems} ariaLabel="k-core summary" />
  {#if coreLevels.length > 0}
    <div class="chart-block">
      <strong class="chart-title">Core number distribution{#if kCoreProfileTimeMs !== undefined}<small> · {formatNumber(kCoreProfileTimeMs, 1)} ms</small>{/if}</strong>
      <BarList
        items={coreLevelBars}
        ariaLabel="Number of nodes per core number; select a level to highlight its core"
        labelHeader="Core number"
        valueHeader="Nodes"
        selectable
        selectedId={highlightedCoreLevel === null ? "" : String(highlightedCoreLevel)}
        limit={20}
        on:select={(event) => highlightKCoreProfile(Number(event.detail.id))}
      />
      {#if selectedLevel}
        <div class="result-expansion kcore-profile-level">
          <p>The {selectedLevel.coreNumber}-core has {selectedLevel.coreSize} {selectedLevel.coreSize === 1 ? "node" : "nodes"}; {selectedLevel.nodeIds.length} {selectedLevel.nodeIds.length === 1 ? "has" : "have"} core number exactly {selectedLevel.coreNumber}.</p>
          <details class="result-evidence">
            <summary>Nodes with core number {selectedLevel.coreNumber} · {selectedLevel.nodeIds.length}</summary>
            <ProgressiveList items={selectedLevel.nodeIds} resetKey={selectedLevel} pageSize={certificatePageSize} label="nodes in the level" let:item>
              <span>{resultNodeLabel(item)}</span>
            </ProgressiveList>
          </details>
          {#if highlightedCoreLevel !== null}
            <ResultActions resultName={`${selectedLevel.coreNumber}-core`} on:export2D />
          {/if}
        </div>
      {/if}
      <small class="field-note">{#if directedGraph}Core numbers use the selected {kCoreMode === "in" ? "incoming" : kCoreMode === "out" ? "outgoing" : "mutual"} mode.{:else}Core numbers count internal neighbors.{/if}</small>
      <button type="button" class="csv-button" aria-label="Download the core number of every node as CSV" on:click={exportKCoreNumbers}>CSV</button>
    </div>
  {/if}
  {#if resultEmpty}
    <p class="empty">The k-core is empty for this threshold.</p>
    <small class="empty-next-step">Review the value of k, the group and the filters, then run the analysis again.</small>
    {#if explainKCoreExclusions}
      <KCorePeelingBlock
        peeling={kCorePeelingBySet[""] ?? []}
        requested={Object.prototype.hasOwnProperty.call(kCorePeelingBySet, "")}
        {parameter}
        neighborSingularLabel={kCoreNeighborSingularLabel}
        neighborPluralLabel={kCoreNeighborLabel}
        noRemovalMessage="The certificate contains no removal rounds in the candidate domain."
        {highlightedNodeIds}
        {nodeLabelById}
        {sourceIdByNodeId}
        {evidence}
        exportPeeling={() => exportPeeling("")}
        on:highlightKCorePeeling
      />
    {/if}
  {:else}
    <div class="results">
      <div class="results-heading">
        <strong>k-core nodes</strong>
        <button type="button" class="csv-button" aria-label="Download the k-core as CSV" on:click={exportResults}>CSV</button>
      </div>
      <ul class="result-list">
        {#each resultSets as nodeSet, index}
          {@const resultSignature = nodeSetSignature(nodeSet)}
          {@const resultPressed = getStructuralResultPressedState("kCore", resultSignature, {
            activeSeparatorSignature: "",
            selectedDominatingSignature: "",
            selectedKcoreSignature,
            selectedKplexSignature: "",
            selectedResultSignature: highlightedSignature
          })}
          <li class="result-item" class:selected={selectedKcoreSignature === resultSignature}>
            <button type="button" class="result" aria-pressed={resultPressed} on:click={() => selectResult(nodeSet)}>
              <span>{index + 1}. {nodeSet.slice(0, 20).map((id) => resultNodeLabel(id)).join(", ")}{nodeSet.length > 20 ? ` · +${nodeSet.length - 20} more` : ""}</span>
              <span class="size">{nodeSet.length}</span>
            </button>
            {#if selectedKcoreSignature === resultSignature}
              <div class="result-expansion kcore-explanation" aria-live="polite">
                <strong>Degree certificate for the {parameter}-core</strong>
                <label>
                  Node to check
                  <SearchableNodeSelect
                    id="kcore-certificate-node"
                    bind:value={selectedKcoreNodeId}
                    options={selectedKcoreSearchOptions}
                    ariaLabel="Search for the node to check in the k-core"
                    placeholder="Search for a node in the k-core…"
                  />
                </label>
                {#if Number(parameter) === 0}
                  <p>With k=0 every candidate node satisfies the degree constraint; the result includes all candidates.</p>
                {:else}
                  <p>The node has {selectedKcoreNeighborIds.length} distinct {selectedKcoreNeighborIds.length === 1 ? kCoreNeighborSingularLabel : kCoreNeighborLabel} in the core; the requirement is at least {parameter}.</p>
                {/if}
                {#if selectedKcoreNeighborIds.length > 0}
                  <ul>
                    {#each visibleSelectedKcorePairs as pair}
                      {@const neighborId = pair.sourceNodeId === selectedKcoreNodeId ? pair.targetNodeId : pair.sourceNodeId}
                      {@const visibleKcoreRecords = visibleSupportRecords(pair)}
                      <li>
                        {resultNodeLabel(neighborId)}: {#if pair.supportingRecords.length > 0}
                          {#each visibleKcoreRecords as record, recordIndex}{recordIndex > 0 ? ", " : ""}{evidence.recordDescription(record)}{/each}
                          <ResultListPager
                            total={pair.supportingRecords.length}
                            visible={visibleKcoreRecords.length}
                            pageSize={certificatePageSize}
                            label="edge records"
                            showMore={() => showMoreSupportRecords(pair)}
                          />
                        {:else}
                          pair verified, source record not resolved
                        {/if}
                      </li>
                    {/each}
                  </ul>
                  <ResultListPager
                    total={selectedKcoreNodePairs.length}
                    visible={visibleSelectedKcorePairs.length}
                    pageSize={certificatePageSize}
                    label="neighbors"
                    showMore={() => visibleSelectedKcorePairLimit += certificatePageSize}
                  />
                {:else}
                  <small>This node has no neighbors in the result; it is valid only with k=0.</small>
                {/if}
                <ResultActions resultName="k-core" on:export2D>
                  <button type="button" aria-label="Download the k-core certificate as CSV" on:click={exportCompactKcoreExplanation}>CSV</button>
                </ResultActions>
                {#if explainKCoreExclusions}
                  <KCorePeelingBlock
                    peeling={selectedKcorePeeling}
                    requested={Object.prototype.hasOwnProperty.call(kCorePeelingBySet, selectedKcoreSignature)}
                    {parameter}
                    neighborSingularLabel={kCoreNeighborSingularLabel}
                    neighborPluralLabel={kCoreNeighborLabel}
                    {highlightedNodeIds}
                    {nodeLabelById}
                    {sourceIdByNodeId}
                    {evidence}
                    exportPeeling={() => exportPeeling(selectedKcoreSignature)}
                    on:highlightKCorePeeling
                  />
                {/if}
                <StructuralCompletionCounterfactualPanel
                  title="Counterfactual completion of the k-core"
                  bind:target={kCoreCompletionTarget}
                  bind:enumerateAllOptima={kCoreCompletionEnumerateAllOptima}
                  running={running}
                  contextText="Keep the selected nodes fixed and look for hypothetical edges to bring each one's internal degree up to the threshold k."
                  targetLabel="Threshold k"
                  minimumTarget={Number(parameter)}
                  maximumTarget={undefined}
                  targetHelp={`The threshold must be at least ${parameter}. The group stays fixed and each node must have at least k distinct neighbors within it. The endpoints of candidate edges must belong to the group; type and validity intervals are ignored in this static check.`}
                  unavailableReason={kCoreCounterfactualUnavailableReason}
                  candidateEnabled={kCoreCounterfactualEnabled && !directedGraph}
                  candidateCount={kCoreCounterfactualCandidateCount}
                  proposals={kCoreCounterfactualProposals}
                  kCoreWhyNot={kCoreCounterfactualWhyNot}
                  kCoreWhyNotMessage={kCoreCounterfactualWhyNotMessage}
                  hasRun={kCoreCounterfactualHasRun}
                  error={kCoreCounterfactualError}
                  timeMs={kCoreCounterfactualTimeMs}
                  excludedCandidateCount={kCoreCounterfactualExcludedCandidateCount}
                  cohortNodeIds={selectedKcoreSignature.split("\u0000")}
                  sourceIdByNodeId={sourceIdByNodeId}
                  nodeLabelById={nodeLabelById}
                  showEnumeration={true}
                  on:criteriaChange={() => dispatch("kCoreCohortChange")}
                  on:openData
                  on:run={(event) => dispatch("kCoreCompletion", { targetK: event.detail.target, cohortNodeIds: event.detail.cohortNodeIds, enumerateAllOptima: event.detail.enumerateAllOptima })}
                  on:highlight
                  on:highlightCounterfactual
                  on:export2D
                />
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    </div>
  {/if}
{/if}
