<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { displayNodeResultLabel } from "../../graph/nodeResultLabel.ts";
  import { nodeSetSignature } from "../../graph/structuralChartData.ts";
  import type { StructuralEdgeEvidence } from "../../graph/structuralEdgeEvidence.ts";
  import type { KCorePeelingCertificate, KCoreSupportingPair } from "../../graph/structuralTasks";
  import ProgressiveList from "../ProgressiveList.svelte";
  import ResultListPager from "../ResultListPager.svelte";

  /** Removal rounds of the nodes outside the k-core (one certificate, shown once). */
  export let peeling: KCorePeelingCertificate[] = [];
  /** False when the run did not request the removal certificate for this result. */
  export let requested = true;
  export let parameter: number | string = 1;
  export let neighborSingularLabel = "neighbor";
  export let neighborPluralLabel = "neighbors";
  export let noRemovalMessage = "All candidate nodes belong to the core; there are no exclusions to explain.";
  export let highlightedNodeIds: string[] = [];
  export let nodeLabelById: Record<string, string> = {};
  export let sourceIdByNodeId: Record<string, string> = {};
  export let evidence: StructuralEdgeEvidence;
  export let exportPeeling: () => void = () => {};

  const dispatch = createEventDispatcher();
  const certificatePageSize = 50;
  let visiblePeelingLimit = certificatePageSize;
  let visibleSupportRecordLimits: Record<string, number> = {};
  let previousPeeling = peeling;

  $: if (peeling !== previousPeeling) {
    previousPeeling = peeling;
    visiblePeelingLimit = certificatePageSize;
    visibleSupportRecordLimits = {};
  }
  $: visiblePeeling = peeling.slice(0, visiblePeelingLimit);
  $: highlightedSignature = nodeSetSignature(highlightedNodeIds);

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

  function highlightKCorePeelingStep(step: KCorePeelingCertificate) {
    const edgeIds = step.supportingPairs.flatMap((pair) =>
      pair.supportingRecords.map((record) => record.edgeIdentity)
    );
    dispatch("highlightKCorePeeling", {
      nodeIds: [step.nodeId, ...step.survivingNeighborIds],
      edgeIds
    });
  }
</script>

<div class="kcore-peeling" aria-live="polite">
  <strong>Why nodes are outside the {parameter}-core</strong>
  <p>In each simultaneous round, the candidate nodes with fewer than {parameter} {Number(parameter) === 1 ? neighborSingularLabel : neighborPluralLabel} still active are removed.</p>
  {#if !requested}
    <small>The certificate was not requested for this result. Run the k-core again with the option turned on.</small>
  {:else if peeling.length > 0}
    <ol>
      {#each visiblePeeling as step}
        <li>
          <button type="button" aria-pressed={highlightedSignature === nodeSetSignature([step.nodeId, ...step.survivingNeighborIds])} on:click={() => highlightKCorePeelingStep(step)}>
            Round {step.round}: {resultNodeLabel(step.nodeId)} ({step.survivingNeighborIds.length} &lt; {parameter})
          </button>
          {#if step.survivingNeighborIds.length > 0}
            <div class="kcore-supporting-pair-list">
              <ProgressiveList items={step.supportingPairs} resetKey={step} pageSize={certificatePageSize} label={`neighbors in round ${step.round}`} let:item={pair}>
                {@const neighborId = pair.sourceNodeId === step.nodeId ? pair.targetNodeId : pair.sourceNodeId}
                {@const visibleKcoreRecords = visibleSupportRecords(pair)}
                <div class="kcore-supporting-pair">
                  <span>Active neighbor {resultNodeLabel(neighborId)}{" · "}</span>{#if pair.supportingRecords.length > 0}
                    {#each visibleKcoreRecords as record, recordIndex}{recordIndex > 0 ? ", " : ""}{evidence.recordDescription(record)}{/each}
                    <ResultListPager
                      total={pair.supportingRecords.length}
                      visible={visibleKcoreRecords.length}
                      pageSize={certificatePageSize}
                      label="edge records"
                      showMore={() => showMoreSupportRecords(pair)}
                    />
                  {:else}
                    adjacency without a resolved source record
                  {/if}
                </div>
              </ProgressiveList>
            </div>
          {:else}
            <small>No distinct neighbor was still active.</small>
          {/if}
        </li>
      {/each}
    </ol>
    <ResultListPager
      total={peeling.length}
      visible={visiblePeeling.length}
      pageSize={certificatePageSize}
      label="removal steps"
      showMore={() => visiblePeelingLimit += certificatePageSize}
    />
    <button type="button" class="csv-button" aria-label="Download the removal rounds as CSV" on:click={exportPeeling}>CSV</button>
  {:else}
    <small>{noRemovalMessage}</small>
  {/if}
</div>
