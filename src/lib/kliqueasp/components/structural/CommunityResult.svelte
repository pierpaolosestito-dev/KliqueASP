<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "../../graph/formatNumber.ts";
  import { displayNodeResultLabel } from "../../graph/nodeResultLabel.ts";
  import { downloadCsvText } from "../../csvExport";
  import { buildModularityCertificateCsv } from "../../graph/structuralCsvExport.ts";
  import { buildCommunityConstraintDiagnosisCsv, type CommunityConstraintDiagnosis, type CommunityConstraintRelaxationSpec } from "../../graph/communityConstraintDiagnosis.ts";
  import { modularityScaleDenominator, nodeSetSignature, summarizeCommunityContributions } from "../../graph/structuralChartData.ts";
  import type { StructuralEdgeEvidence } from "../../graph/structuralEdgeEvidence.ts";
  import type { ModularityPartition } from "../../graph/structuralTasks";
  import AnalysisErrorMessage from "../AnalysisErrorMessage.svelte";
  import ProgressiveList from "../ProgressiveList.svelte";
  import ResultListPager from "../ResultListPager.svelte";
  import StatTiles from "../charts/StatTiles.svelte";
  import BarList from "../charts/BarList.svelte";
  import DivergingBarList from "../charts/DivergingBarList.svelte";
  import ResultActions from "../analysis/ResultActions.svelte";

  export let communityPartitions: ModularityPartition[] = [];
  export let modularity: number | undefined;
  export let timeMs: number | undefined;
  export let enumerateAllOptima = false;
  export let explainCommunityContributions = false;
  export let graphLinksCount: number | undefined;
  export let communityScaledTotalWeight: number | undefined;
  export let communityDisplayTotalWeight: string | undefined;
  export let communityWeightScaleFactor = 1;
  export let communityUsesEdgeWeights = false;
  export let communityResolution: number | string = 1;
  export let communityResolutionNumerator = 1;
  export let communityResolutionDenominator = 1;
  export let communityConstraintDiagnoses: CommunityConstraintDiagnosis[] = [];
  export let communityConstraintDiagnosisError = "";
  export let communityConstraintDiagnosesAllEnumerated = false;
  export let highlightedNodeIds: string[] = [];
  export let selectedGroup = "";
  export let nodeLabelById: Record<string, string> = {};
  export let sourceIdByNodeId: Record<string, string> = {};
  export let sourceIdByEdgeId: Record<string, string> = {};
  export let evidence: StructuralEdgeEvidence;
  export let exportResults: () => void = () => {};

  const dispatch = createEventDispatcher();
  const certificatePageSize = 50;
  const communityPartitionPageSize = 20;
  const communityDiagnosisPageSize = 20;
  let visibleCommunityPartitionLimit = communityPartitionPageSize;
  let visiblePartitionCommunityLimits: Record<number, number> = {};
  let visibleCommunityContributionEdgeLimits: Record<string, number> = {};
  let selectedCommunityKey: string | null = null;
  let chartPartitionIndex = 0;
  /** The contribution chart pages its rows: a partition can hold thousands of communities. */
  const contributionChartPageSize = 20;
  let visibleContributionLimit = contributionChartPageSize;
  let previousCommunityPartitions = communityPartitions;
  let visibleCommunityDiagnosisLimit = communityDiagnosisPageSize;
  let visibleRelaxedConstraintLimits: Record<number, number> = {};
  let visibleDiagnosisPartitionLimits: Record<number, number> = {};
  let previousCommunityConstraintDiagnoses = communityConstraintDiagnoses;

  $: if (communityPartitions !== previousCommunityPartitions) {
    previousCommunityPartitions = communityPartitions;
    visibleCommunityPartitionLimit = communityPartitionPageSize;
    visiblePartitionCommunityLimits = {};
    visibleCommunityContributionEdgeLimits = {};
    selectedCommunityKey = null;
    chartPartitionIndex = 0;
    visibleContributionLimit = contributionChartPageSize;
  }
  $: if (communityConstraintDiagnoses !== previousCommunityConstraintDiagnoses) {
    previousCommunityConstraintDiagnoses = communityConstraintDiagnoses;
    visibleCommunityDiagnosisLimit = communityDiagnosisPageSize;
    visibleRelaxedConstraintLimits = {};
    visibleDiagnosisPartitionLimits = {};
  }
  $: visibleCommunityPartitions = communityPartitions.slice(0, visibleCommunityPartitionLimit);
  $: visibleCommunityConstraintDiagnoses = communityConstraintDiagnoses.slice(0, visibleCommunityDiagnosisLimit);
  $: totalMeasure = communityScaledTotalWeight ?? graphLinksCount;
  $: scaleDenominator = modularityScaleDenominator(totalMeasure, communityResolutionDenominator);
  $: chartPartition = communityPartitions[chartPartitionIndex] ?? communityPartitions[0];
  $: highlightedSignature = nodeSetSignature(highlightedNodeIds);
  $: highlightedCommunityId = chartPartition
    ? String(chartPartition.communities.findIndex((community) => community.length > 0 && nodeSetSignature(community) === highlightedSignature))
    : "-1";
  $: largestCommunitySize = chartPartition ? Math.max(0, ...chartPartition.communities.map((community) => community.length)) : 0;
  $: communitySizeBars = (chartPartition?.communities ?? []).map((community, communityIndex) => ({
    id: String(communityIndex),
    label: `Community ${communityIndex + 1}`,
    value: community.length,
    valueLabel: `${formatNumber(community.length, 0)} ${community.length === 1 ? "node" : "nodes"}`,
    title: `Community ${communityIndex + 1}: ${community.slice(0, 5).map((nodeId) => resultNodeLabel(nodeId)).join(", ")}${community.length > 5 ? ` and ${community.length - 5} more` : ""}. Select to highlight it.`,
    emphasis: community.length === largestCommunitySize
  }));
  $: contributionBars = chartPartition
    ? summarizeCommunityContributions(chartPartition, totalMeasure, communityResolutionDenominator).map((share) => ({
      id: String(share.communityIndex),
      label: `Community ${share.communityIndex + 1}`,
      value: share.contribution,
      valueLabel: formatNumber(share.contribution, 4),
      title: `Community ${share.communityIndex + 1} (${share.size} nodes): contribution ${formatNumber(share.contribution, 4)} to Qγ. Select to highlight it.`
    }))
    : [];
  $: statItems = [
    { label: "Modularity Qγ", value: formatNumber(modularity, 4), emphasis: true, hint: `γ = ${communityResolution}${communityUsesEdgeWeights ? " · weighted" : ""}` },
    { label: "Communities", value: formatNumber(communityPartitions[0]?.communities.length ?? 0, 0) },
    { label: "Optimal partitions", value: formatNumber(communityPartitions.length, 0), hint: enumerateAllOptima ? "all optima" : "one optimum shown" },
    ...(timeMs !== undefined ? [{ label: "Time", value: `${formatNumber(timeMs, 1)} ms` }] : [])
  ];

  function resultNodeLabel(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabelById, sourceIdByNodeId);
  }

  function communityKey(partitionIndex: number, communityIndex: number): string {
    return `${partitionIndex}:${communityIndex}`;
  }

  function communityAttributeBoundsFor(community: string[], partition: ModularityPartition) {
    return (partition.attributeBoundCounts ?? []).filter((bound) => community.includes(bound.communityId));
  }

  function contributionFor(community: string[], partition: ModularityPartition) {
    return partition.communityContributions?.find((item) => community.includes(item.communityId));
  }

  function decimalContribution(scaledContribution: number): string {
    return scaleDenominator === null ? "n/a" : formatNumber(scaledContribution / scaleDenominator, 4);
  }

  function scaledMeasure(value: number): string {
    return communityUsesEdgeWeights && communityWeightScaleFactor > 1
      ? formatNumber(value / communityWeightScaleFactor, 4)
      : formatNumber(value, 0);
  }

  function highlightCommunity(community: string[], partition: ModularityPartition, partitionIndex: number, communityIndex: number) {
    const contribution = contributionFor(community, partition);
    selectedCommunityKey = communityKey(partitionIndex, communityIndex);
    chartPartitionIndex = partitionIndex;
    if (partitionIndex >= visibleCommunityPartitionLimit) visibleCommunityPartitionLimit = partitionIndex + 1;
    const visibleLimit = visiblePartitionCommunityLimits[partitionIndex] ?? certificatePageSize;
    if (communityIndex >= visibleLimit) {
      visiblePartitionCommunityLimits = { ...visiblePartitionCommunityLimits, [partitionIndex]: communityIndex + 1 };
    }
    dispatch("highlightCommunity", {
      nodeIds: community,
      edgeIds: contribution?.supportingEdgeIds ?? [],
      partitionIndex,
      communityIndex
    });
  }

  function selectChartCommunity(id: string) {
    const communityIndex = Number(id);
    const community = chartPartition?.communities[communityIndex];
    if (!chartPartition || !community) return;
    highlightCommunity(community, chartPartition, communityPartitions.indexOf(chartPartition), communityIndex);
  }

  function exportCommunityCertificate(partition: ModularityPartition, partitionIndex: number) {
    if (!partition.communityContributions) return;
    downloadCsvText(`modularity_certificate_partition_${partitionIndex + 1}.csv`, buildModularityCertificateCsv({
      partition,
      resolution: communityResolution,
      resolutionNumerator: communityResolutionNumerator,
      resolutionDenominator: communityResolutionDenominator,
      usesEdgeWeights: communityUsesEdgeWeights,
      totalEdgeCount: communityScaledTotalWeight ?? graphLinksCount ?? 0,
      totalScaledWeight: communityScaledTotalWeight ?? 0,
      displayTotalWeight: communityDisplayTotalWeight,
      weightScaleFactor: communityWeightScaleFactor,
      sourceIdByNodeId,
      sourceIdByEdgeId,
      edgeProvenanceSummary: evidence.provenanceSummary,
      structuredEdgeEvidence: evidence.structuredEvidence
    }));
  }

  function communityConstraintLabel(constraint: CommunityConstraintRelaxationSpec): string {
    if (constraint.kind === "minimumCommunityCount") return `Minimum number of communities: ${constraint.count}`;
    if (constraint.kind === "maximumCommunityCount") return `Maximum number of communities: ${constraint.count}`;
    if (constraint.kind === "mustLink" || constraint.kind === "cannotLink") {
      const pair = constraint.nodeIds ?? [];
      const relationship = constraint.kind === "mustLink" ? "Must be together" : "Must be separate";
      return `${relationship}: ${pair.map(resultNodeLabel).join(" ↔ ") || constraint.pair.join(" ↔ ")}`;
    }
    if (constraint.kind !== "attributeBound") return "Community constraint";
    return `Composition by ${constraint.attributeName ?? "attribute"}=${JSON.stringify(constraint.attributeValue)}${constraint.minPerCommunity !== undefined ? `, minimum ${constraint.minPerCommunity}` : ""}${constraint.maxPerCommunity !== undefined ? `, maximum ${constraint.maxPerCommunity}` : ""} nodes per community`;
  }

  function exportCommunityConstraintDiagnoses() {
    if (communityConstraintDiagnoses.length === 0) return;
    downloadCsvText("modularity_constraint_diagnosis.csv", buildCommunityConstraintDiagnosisCsv({
      diagnoses: communityConstraintDiagnoses,
      sourceIdByNodeId,
      nodeLabels: nodeLabelById,
      selectedGroup: selectedGroup || "All nodes"
    }));
  }
</script>

{#if communityConstraintDiagnoses.length > 0 || communityConstraintDiagnosisError}
  <section class="community-constraint-diagnosis" aria-labelledby="community-diagnosis-title">
    <h5 id="community-diagnosis-title">Diagnosis of community constraints</h5>
    <p>Lists the suspensions of minimum total cost per category (default weight 1). It does not modify the data and does not establish which constraints are wrong.</p>
    {#if communityConstraintDiagnosisError}
      <AnalysisErrorMessage message={"Diagnosis unavailable: " + communityConstraintDiagnosisError} />
    {/if}
    {#if communityConstraintDiagnoses.length > 0}
      <small>{communityConstraintDiagnosesAllEnumerated ? "All minimum diagnoses with equal configured total cost are shown." : "One minimum-cost diagnosis is shown; equivalent alternatives may exist. Turn on All optima to show them."}</small>
      {#each visibleCommunityConstraintDiagnoses as diagnosis, diagnosisIndex}
        {@const visibleConstraints = diagnosis.relaxedConstraints.slice(0, visibleRelaxedConstraintLimits[diagnosisIndex] ?? certificatePageSize)}
        {@const visibleDiagnosisCommunities = diagnosis.partition.communities.slice(0, visibleDiagnosisPartitionLimits[diagnosisIndex] ?? certificatePageSize)}
        <div class="community-constraint-diagnosis-item">
          <strong>Alternative {diagnosisIndex + 1} · total cost {diagnosis.relaxationCost} · suspend {diagnosis.relaxedConstraintCount} {diagnosis.relaxedConstraintCount === 1 ? "rule" : "rules"}</strong>
          <ul>
            {#each visibleConstraints as constraint (constraint.id)}
              <li>
                {#if (constraint.nodeIds ?? []).length > 0}
                  <button type="button" on:click={() => dispatch("highlight", constraint.nodeIds ?? [])}>{communityConstraintLabel(constraint)} (cost {constraint.relaxationCost})</button>
                {:else}
                  {communityConstraintLabel(constraint)} (cost {constraint.relaxationCost})
                {/if}
              </li>
            {/each}
          </ul>
          <ResultListPager
            total={diagnosis.relaxedConstraints.length}
            visible={visibleConstraints.length}
            pageSize={certificatePageSize}
            label="suspended rules"
            showMore={() => visibleRelaxedConstraintLimits = {
              ...visibleRelaxedConstraintLimits,
              [diagnosisIndex]: (visibleRelaxedConstraintLimits[diagnosisIndex] ?? certificatePageSize) + certificatePageSize
            }}
          />
          <details>
            <summary>Example feasible partition after the suspension</summary>
            <ol>
              {#each visibleDiagnosisCommunities as community, communityIndex}
                <li>
                  <button type="button" on:click={() => dispatch("highlight", community)}>Community {communityIndex + 1} · {community.length} nodes</button>
                  <details>
                    <summary>Node list</summary>
                    <ProgressiveList items={community} resetKey={diagnosis} label="nodes of the proposed partition" let:item>
                      <span>{resultNodeLabel(item)}</span>
                    </ProgressiveList>
                  </details>
                </li>
              {/each}
            </ol>
            <ResultListPager
              total={diagnosis.partition.communities.length}
              visible={visibleDiagnosisCommunities.length}
              pageSize={certificatePageSize}
              label="communities"
              showMore={() => visibleDiagnosisPartitionLimits = {
                ...visibleDiagnosisPartitionLimits,
                [diagnosisIndex]: (visibleDiagnosisPartitionLimits[diagnosisIndex] ?? certificatePageSize) + certificatePageSize
              }}
            />
          </details>
        </div>
      {/each}
      <ResultListPager
        total={communityConstraintDiagnoses.length}
        visible={visibleCommunityConstraintDiagnoses.length}
        pageSize={communityDiagnosisPageSize}
        label="diagnoses"
        showMore={() => visibleCommunityDiagnosisLimit += communityDiagnosisPageSize}
      />
      <button type="button" class="csv-button" aria-label="Download the constraint diagnosis as CSV" on:click={exportCommunityConstraintDiagnoses}>CSV</button>
    {/if}
  </section>
{/if}

{#if communityPartitions.length > 0}
  <StatTiles items={statItems} ariaLabel="Community summary" />
  {#if chartPartition}
    <div class="chart-block">
      <strong class="chart-title">Community sizes{communityPartitions.length > 1 ? ` · partition ${communityPartitions.indexOf(chartPartition) + 1}` : ""}</strong>
      <BarList
        items={communitySizeBars}
        ariaLabel="Nodes per community; select a community to highlight it"
        labelHeader="Community"
        valueHeader="Nodes"
        selectable
        selectedId={highlightedCommunityId === "-1" ? "" : highlightedCommunityId}
        limit={12}
        on:select={(event) => selectChartCommunity(event.detail.id)}
      />
      {#if contributionBars.length > 0}
        <strong class="chart-title">Contribution to modularity</strong>
        <DivergingBarList
          items={contributionBars.slice(0, visibleContributionLimit)}
          ariaLabel="Contribution of each community to modularity; select a community to highlight it"
          labelHeader="Community"
          valueHeader="Contribution to Qγ"
          positiveLabel="Raises Qγ"
          negativeLabel="Lowers Qγ"
          selectable
          selectedId={highlightedCommunityId === "-1" ? "" : highlightedCommunityId}
          on:select={(event) => selectChartCommunity(event.detail.id)}
        />
        <ResultListPager
          total={contributionBars.length}
          visible={Math.min(visibleContributionLimit, contributionBars.length)}
          pageSize={contributionChartPageSize}
          label="community contributions"
          showMore={() => visibleContributionLimit += contributionChartPageSize}
        />
      {:else if explainCommunityContributions && !chartPartition.communityContributions}
        <small class="field-note">The contribution breakdown was not active when this partition was computed. Run the analysis again with the option turned on.</small>
      {:else if !explainCommunityContributions}
        <small class="field-note">To compare each community's contribution to modularity, turn on “Break down the contribution of each community” in More options and run again.</small>
      {/if}
    </div>
  {/if}
  <div class="results">
    <div class="results-heading">
      <strong>Optimal partitions and communities</strong>
      <button type="button" class="csv-button" aria-label="Download the communities of every optimal partition as CSV" on:click={exportResults}>CSV</button>
    </div>
    {#each visibleCommunityPartitions as partition, partitionIndex}
      {@const visibleCommunities = partition.communities.slice(0, visiblePartitionCommunityLimits[partitionIndex] ?? certificatePageSize)}
      <div class="community-partition">
        <div class="results-heading">
          <strong>Partition {partitionIndex + 1} · {partition.communities.length} communities</strong>
          {#if explainCommunityContributions && partition.communityContributions}
            <button type="button" class="csv-button" aria-label={`Download the modularity certificate of partition ${partitionIndex + 1} as CSV`} on:click={() => exportCommunityCertificate(partition, partitionIndex)}>Certificate CSV</button>
          {/if}
        </div>
        <ul class="result-list">
          {#each visibleCommunities as community, communityIndex}
            {@const attributeBounds = communityAttributeBoundsFor(community, partition)}
            {@const key = communityKey(partitionIndex, communityIndex)}
            {@const contribution = explainCommunityContributions ? contributionFor(community, partition) : undefined}
            <li class="result-item community-result" class:selected={selectedCommunityKey === key}>
              <button type="button" class="result" aria-pressed={community.length > 0 && nodeSetSignature(community) === highlightedSignature} on:click={() => highlightCommunity(community, partition, partitionIndex, communityIndex)}>
                <span>{communityIndex + 1}. {community.length} nodes · {community.slice(0, 5).map((nodeId) => resultNodeLabel(nodeId)).join(", ")}{community.length > 5 ? ` · +${community.length - 5} more` : ""}</span>
                <span class="size">{community.length}</span>
              </button>
              {#if attributeBounds.length > 0}
                <div class="community-attribute-bounds">
                  <ProgressiveList items={attributeBounds} resetKey={key} label={`attribute values of community ${communityIndex + 1}`} let:item={bound}>
                    <small class="field-note">{bound.attribute}={JSON.stringify(bound.value)}: {bound.count} nodes{bound.minimum !== undefined ? ` (min ${bound.minimum})` : ""}{bound.maximum !== undefined ? ` (max ${bound.maximum})` : ""}</small>
                  </ProgressiveList>
                </div>
              {/if}
              {#if selectedCommunityKey === key}
                <div class="result-expansion community-explanation">
                  <details class="result-evidence">
                    <summary>Node list · {community.length}</summary>
                    <div class="community-node-list">
                      <ProgressiveList items={community} resetKey={community} label="community nodes" let:item>
                        <span>{resultNodeLabel(item)}</span>
                      </ProgressiveList>
                    </div>
                  </details>
                  {#if contribution}
                    {@const supportingEdgeIds = contribution.supportingEdgeIds ?? []}
                    {@const contributionKey = `${partitionIndex}:${contribution.communityId}`}
                    {@const visibleSupportingEdgeIds = supportingEdgeIds.slice(0, visibleCommunityContributionEdgeLimits[contributionKey] ?? certificatePageSize)}
                    <p>
                      Contribution to Qγ: <strong>{decimalContribution(contribution.scaledContribution)}</strong> ·
                      {communityUsesEdgeWeights ? "internal weight" : "internal edges"} {communityUsesEdgeWeights ? scaledMeasure(contribution.internalEdgeWeight) : formatNumber(contribution.internalEdgeCount, 0)} ·
                      {communityUsesEdgeWeights ? "weighted volume" : "degree volume"} {scaledMeasure(contribution.volume)}
                    </p>
                    <details class="result-evidence">
                      <summary>{contribution.internalEdgeCount} internal edge records</summary>
                      {#if supportingEdgeIds.length > 0}
                        <ul>
                          {#each visibleSupportingEdgeIds as edgeId}
                            {@const supportingEdgeProvenance = evidence.provenanceEntries([edgeId])}
                            <li>
                              {sourceIdByEdgeId[edgeId] ?? edgeId}
                              {#if supportingEdgeProvenance.length > 0}
                                <details class="result-evidence">
                                  <summary>Declared sources · {supportingEdgeProvenance.length}</summary>
                                  <ProgressiveList items={supportingEdgeProvenance} resetKey={edgeId} label="provenance references" let:item>
                                    <span>{item.provenance}</span>
                                  </ProgressiveList>
                                </details>
                              {/if}
                            </li>
                          {/each}
                        </ul>
                        <ResultListPager
                          total={supportingEdgeIds.length}
                          visible={visibleSupportingEdgeIds.length}
                          pageSize={certificatePageSize}
                          label="edge records"
                          showMore={() => visibleCommunityContributionEdgeLimits = {
                            ...visibleCommunityContributionEdgeLimits,
                            [contributionKey]: (visibleCommunityContributionEdgeLimits[contributionKey] ?? certificatePageSize) + certificatePageSize
                          }}
                        />
                      {:else}
                        <small>No visible record IDs for this community.</small>
                      {/if}
                    </details>
                  {/if}
                  <ResultActions resultName={`community ${communityIndex + 1} of partition ${partitionIndex + 1}`} on:export2D>
                    {#if explainCommunityContributions && partition.communityContributions}
                      <button type="button" aria-label={`Download the modularity certificate of partition ${partitionIndex + 1} as CSV`} on:click={() => exportCommunityCertificate(partition, partitionIndex)}>CSV</button>
                    {/if}
                  </ResultActions>
                </div>
              {/if}
            </li>
          {/each}
        </ul>
        <ResultListPager
          total={partition.communities.length}
          visible={visibleCommunities.length}
          pageSize={certificatePageSize}
          label="communities in the partition"
          showMore={() => visiblePartitionCommunityLimits = {
            ...visiblePartitionCommunityLimits,
            [partitionIndex]: (visiblePartitionCommunityLimits[partitionIndex] ?? certificatePageSize) + certificatePageSize
          }}
        />
      </div>
    {/each}
    <ResultListPager
      total={communityPartitions.length}
      visible={visibleCommunityPartitions.length}
      pageSize={communityPartitionPageSize}
      label="optimal partitions"
      showMore={() => visibleCommunityPartitionLimit += communityPartitionPageSize}
    />
  </div>
{/if}
