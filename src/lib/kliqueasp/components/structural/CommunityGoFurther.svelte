<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "../../graph/formatNumber.ts";
  import { displayNodeResultLabel } from "../../graph/nodeResultLabel.ts";
  import { downloadCsvText } from "../../csvExport";
  import { describeCommunityPairActionBlocker } from "../../graph/analysisReadiness.ts";
  import {
    buildCommunityCoassignmentCsv,
    buildCommunityPairMembershipCsv,
    getCommunityPairObjectiveLosses,
    summarizeCommunityCoassignment,
    type CommunityCoassignmentSummary,
    type CommunityPairOptimumMembership
  } from "../../graph/communityOptimumStability.ts";
  import { buildCommunityTopologyCounterfactualCsv, type CommunityTopologyCounterfactualResult, type CommunityTopologyEdgeEdit } from "../../graph/communityTopologyCounterfactual.ts";
  import { modularityScaleDenominator, scaledModularityToDecimal, summarizeCoassignmentShares } from "../../graph/structuralChartData.ts";
  import type { ModularityPartition } from "../../graph/structuralTasks";
  import AnalysisCompletionStatus from "../AnalysisCompletionStatus.svelte";
  import AnalysisErrorMessage from "../AnalysisErrorMessage.svelte";
  import ProgressiveList from "../ProgressiveList.svelte";
  import SearchableNodeSelect from "../SearchableNodeSelect.svelte";
  import StatTiles from "../charts/StatTiles.svelte";
  import BarList from "../charts/BarList.svelte";
  import ResultActions from "../analysis/ResultActions.svelte";

  export let running = false;
  export let communityPartitions: ModularityPartition[] = [];
  export let enumerateAllOptima = false;
  export let graphLinksCount: number | undefined;
  export let communityScaledTotalWeight: number | undefined;
  export let communityUsesEdgeWeights = false;
  export let communityResolution: number | string = 1;
  export let communityResolutionNumerator = 1;
  export let communityResolutionDenominator = 1;
  export let selectedGroup = "";
  export let nodeLabelById: Record<string, string> = {};
  export let sourceIdByNodeId: Record<string, string> = {};
  export let communityPairMembershipEnabled = false;
  export let communityPairMembershipResult: CommunityPairOptimumMembership | null = null;
  export let communityPairMembershipError = "";
  export let communityPairMembershipRunning = false;
  export let communityPairMembershipTimeMs: number | undefined;
  export let communityTopologyCounterfactualEnabled = false;
  export let communityTopologyEdgeEdits: CommunityTopologyEdgeEdit[] = [];
  export let communityTopologyCounterfactualResult: CommunityTopologyCounterfactualResult | null = null;
  export let communityTopologyCounterfactualError = "";
  export let communityTopologyCounterfactualRunning = false;
  export let communityTopologyCounterfactualTimeMs: number | undefined;

  const dispatch = createEventDispatcher();
  const certificatePageSize = 50;
  let selectedCommunityStabilityNodeId = "";
  let selectedCommunityPairLeftNodeId = "";
  let selectedCommunityPairRightNodeId = "";
  let selectedCommunityTopologyTarget: "always" | "sometimes" | "never" = "always";
  let communityStabilityError = "";
  let communityCoassignmentSummary: CommunityCoassignmentSummary | null = null;
  let highlightedStabilityNodeId = "";
  let highlightedTopologyResult: CommunityTopologyCounterfactualResult | null = null;

  $: communityPairAnalysisRunning = communityPairMembershipRunning || communityTopologyCounterfactualRunning;
  $: communityPairAnalysisDescriptionIds = [
    running ? "analysis-in-progress-status" : "",
    communityPairMembershipRunning ? "community-pair-membership-in-progress" : "",
    communityTopologyCounterfactualRunning ? "community-topology-counterfactual-in-progress" : ""
  ].filter(Boolean).join(" ") || undefined;
  $: communityStabilityNodeIds = [...new Set(communityPartitions.flatMap((partition) => partition.communities.flat()))]
    .sort((left, right) => left.localeCompare(right));
  $: communityPairMembershipBlocker = describeCommunityPairActionBlocker({
    analysisAvailable: communityPairMembershipEnabled,
    action: "membership",
    leftNodeId: selectedCommunityPairLeftNodeId,
    rightNodeId: selectedCommunityPairRightNodeId
  });
  $: communityTopologyCounterfactualBlocker = describeCommunityPairActionBlocker({
    analysisAvailable: communityTopologyCounterfactualEnabled,
    action: "topologyCounterfactual",
    leftNodeId: selectedCommunityPairLeftNodeId,
    rightNodeId: selectedCommunityPairRightNodeId
  });
  $: communityPairObjectiveLosses = communityPairMembershipResult
    ? getCommunityPairObjectiveLosses(communityPairMembershipResult)
    : null;
  $: if (communityStabilityNodeIds.length > 0 && !communityStabilityNodeIds.includes(selectedCommunityStabilityNodeId)) {
    selectedCommunityStabilityNodeId = communityStabilityNodeIds[0];
  }
  $: if (communityStabilityNodeIds.length > 0 && !communityStabilityNodeIds.includes(selectedCommunityPairLeftNodeId)) {
    selectedCommunityPairLeftNodeId = communityStabilityNodeIds[0];
  }
  $: if (communityStabilityNodeIds.length > 1 &&
    (!communityStabilityNodeIds.includes(selectedCommunityPairRightNodeId) ||
      selectedCommunityPairRightNodeId === selectedCommunityPairLeftNodeId)) {
    selectedCommunityPairRightNodeId = communityStabilityNodeIds.find((nodeId) => nodeId !== selectedCommunityPairLeftNodeId) ?? "";
  }
  $: {
    communityStabilityError = "";
    communityCoassignmentSummary = null;
    if (enumerateAllOptima && communityPartitions.length > 0 && selectedCommunityStabilityNodeId) {
      try {
        communityCoassignmentSummary = summarizeCommunityCoassignment(communityPartitions, selectedCommunityStabilityNodeId);
      } catch (error) {
        communityStabilityError = error instanceof Error ? error.message : "Unable to compute the co-membership summary.";
      }
    }
  }
  $: coassignmentCounts = {
    always: communityCoassignmentSummary?.entries.filter((entry) => entry.relation === "always").length ?? 0,
    sometimes: communityCoassignmentSummary?.entries.filter((entry) => entry.relation === "sometimes").length ?? 0,
    never: communityCoassignmentSummary?.entries.filter((entry) => entry.relation === "never").length ?? 0
  };
  $: coassignmentBars = summarizeCoassignmentShares(communityCoassignmentSummary?.entries ?? []).map((share) => ({
    id: share.nodeId,
    label: resultNodeLabel(share.nodeId),
    value: share.share,
    valueLabel: `${share.together}/${share.total}`,
    title: `${resultNodeLabel(share.nodeId)}: in the same community as the reference node in ${share.together} of ${share.total} optimal partitions. Select to highlight the pair.`
  }));
  $: communityStabilitySearchOptions = communityStabilityNodeIds.map((nodeId) => ({
    value: nodeId,
    label: resultNodeLabel(nodeId)
  }));
  $: communityPairRightSearchOptions = communityStabilitySearchOptions.map((option) => ({
    ...option,
    disabled: option.value === selectedCommunityPairLeftNodeId
  }));
  $: scaleDenominator = modularityScaleDenominator(
    communityScaledTotalWeight ?? graphLinksCount,
    communityResolutionDenominator
  );
  $: if (highlightedTopologyResult && highlightedTopologyResult !== communityTopologyCounterfactualResult) {
    highlightedTopologyResult = null;
  }

  function resultNodeLabel(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabelById, sourceIdByNodeId);
  }

  function pairScore(value: number | null): string {
    if (value === null) return "no feasible partition";
    const decimal = scaledModularityToDecimal(value, scaleDenominator);
    return decimal === null ? `exact objective ${value}` : `Qγ ${formatNumber(decimal, 4)}`;
  }

  function pairLoss(value: number | null | undefined): string {
    if (value === null || value === undefined) return "unavailable";
    const decimal = scaledModularityToDecimal(value, scaleDenominator);
    return decimal === null ? String(value) : formatNumber(decimal, 4);
  }

  function topologyScore(value: number | null, denominator: string): string {
    if (value === null) return "not feasible";
    const decimal = scaledModularityToDecimal(value, denominator);
    return decimal === null ? "n/a" : formatNumber(decimal, 4);
  }

  function highlightStabilityPair(nodeId: string) {
    highlightedStabilityNodeId = nodeId;
    dispatch("highlight", [selectedCommunityStabilityNodeId, nodeId]);
  }

  function requestCommunityPairMembership() {
    if (running || communityPairAnalysisRunning || !communityPairMembershipEnabled) return;
    if (!selectedCommunityPairLeftNodeId || !selectedCommunityPairRightNodeId ||
      selectedCommunityPairLeftNodeId === selectedCommunityPairRightNodeId) return;
    dispatch("probeCommunityPairMembership", [selectedCommunityPairLeftNodeId, selectedCommunityPairRightNodeId]);
  }

  function clearCommunityPairMembershipResult() {
    dispatch("clearCommunityPairMembership");
  }

  function requestCommunityTopologyCounterfactual() {
    if (running || communityPairAnalysisRunning || !communityTopologyCounterfactualEnabled) return;
    if (!selectedCommunityPairLeftNodeId || !selectedCommunityPairRightNodeId ||
      selectedCommunityPairLeftNodeId === selectedCommunityPairRightNodeId) return;
    dispatch("searchCommunityTopologyCounterfactual", {
      pair: [selectedCommunityPairLeftNodeId, selectedCommunityPairRightNodeId],
      relation: selectedCommunityTopologyTarget
    });
  }

  function highlightTopologyChanges(result: CommunityTopologyCounterfactualResult) {
    dispatch("highlightCommunityTopologyCounterfactual", result);
    highlightedTopologyResult = result;
  }

  function exportCommunityCoassignment() {
    if (!communityCoassignmentSummary) return;
    downloadCsvText("modularity_optimum_coassignment.csv", buildCommunityCoassignmentCsv({
      summary: communityCoassignmentSummary,
      sourceIdByNodeId,
      nodeLabels: nodeLabelById,
      selectedGroup: selectedGroup || "All nodes",
      resolution: communityResolution,
      resolutionNumerator: communityResolutionNumerator,
      resolutionDenominator: communityResolutionDenominator,
      weighted: communityUsesEdgeWeights
    }));
  }

  function exportCommunityPairMembership() {
    if (!communityPairMembershipResult) return;
    downloadCsvText("modularity_pair_optimum_membership.csv", buildCommunityPairMembershipCsv({
      result: communityPairMembershipResult,
      sourceIdByNodeId,
      nodeLabels: nodeLabelById,
      selectedGroup: selectedGroup || "All nodes",
      resolution: communityResolution,
      resolutionNumerator: communityResolutionNumerator,
      resolutionDenominator: communityResolutionDenominator,
      weighted: communityUsesEdgeWeights
    }));
  }

  function exportCommunityTopologyCounterfactual() {
    if (!communityTopologyCounterfactualResult) return;
    downloadCsvText("modularity_pair_topology_counterfactual.csv", buildCommunityTopologyCounterfactualCsv({
      result: communityTopologyCounterfactualResult,
      sourceIdByNodeId,
      nodeLabels: nodeLabelById,
      selectedGroup: selectedGroup || "All nodes",
      resolution: communityResolution,
      weighted: communityUsesEdgeWeights
    }));
  }
</script>

{#if enumerateAllOptima && communityPartitions.length > 0}
  <section class="go-further-item community-optimum-stability" aria-labelledby="community-stability-title">
    <h5 id="community-stability-title">Co-membership stability</h5>
    <p>How often each node shares the reference node's community across all {communityPartitions.length} optimal partitions.</p>
    {#if communityStabilityError}
      <AnalysisErrorMessage message={"The summary is unavailable: " + communityStabilityError} />
    {:else if communityCoassignmentSummary}
      <label class="community-stability-node">
        Reference node
        <SearchableNodeSelect
          id="community-stability-reference-node"
          bind:value={selectedCommunityStabilityNodeId}
          options={communityStabilitySearchOptions}
          ariaLabel="Search for the reference node for stability"
          placeholder="Search nodes…"
        />
      </label>
      {#if communityCoassignmentSummary.entries.length === 0}
        <small>The domain contains a single node, so there are no other nodes to compare.</small>
      {:else}
        <StatTiles
          items={[
            { label: "Always together", value: formatNumber(coassignmentCounts.always, 0), emphasis: true },
            { label: "Sometimes together", value: formatNumber(coassignmentCounts.sometimes, 0) },
            { label: "Never together", value: formatNumber(coassignmentCounts.never, 0) }
          ]}
          ariaLabel="Co-membership with the reference node"
        />
        <BarList
          items={coassignmentBars}
          max={1}
          ariaLabel="Share of optimal partitions in which each node is in the reference node's community; select a node to highlight the pair"
          labelHeader="Node"
          valueHeader="Optima together"
          selectable
          selectedId={highlightedStabilityNodeId}
          limit={10}
          on:select={(event) => highlightStabilityPair(event.detail.id)}
        />
        {#if highlightedStabilityNodeId}
          <ResultActions resultName={`pair ${resultNodeLabel(selectedCommunityStabilityNodeId)} and ${resultNodeLabel(highlightedStabilityNodeId)}`} on:export2D />
        {/if}
      {/if}
      <button type="button" class="csv-button" aria-label="Download the co-membership stability as CSV" on:click={exportCommunityCoassignment}>CSV</button>
    {/if}
  </section>
{/if}

{#if communityPartitions.length > 0}
  <section class="go-further-item community-optimum-stability" aria-labelledby="community-pair-membership-title">
    <h5 id="community-pair-membership-title">Co-membership of a pair across optima</h5>
    <p>Checks whether optimal partitions exist with the two nodes together and with the two nodes separate, with the same settings as the result above.</p>
    <div class="community-pair-controls">
      <label>
        First node
        <SearchableNodeSelect
          id="community-pair-first-node"
          bind:value={selectedCommunityPairLeftNodeId}
          options={communityStabilitySearchOptions}
          ariaLabel="Search for the first node of the pair"
          placeholder="Search for the first node…"
          disabledDescriptionId={communityPairAnalysisDescriptionIds}
          disabled={running || communityPairAnalysisRunning}
          on:change={clearCommunityPairMembershipResult}
        />
      </label>
      <label>
        Second node
        <SearchableNodeSelect
          id="community-pair-second-node"
          bind:value={selectedCommunityPairRightNodeId}
          options={communityPairRightSearchOptions}
          ariaLabel="Search for the second node of the pair"
          placeholder="Search for the second node…"
          disabledDescriptionId={communityPairAnalysisDescriptionIds}
          disabled={running || communityPairAnalysisRunning}
          on:change={clearCommunityPairMembershipResult}
        />
      </label>
      <button
        type="button"
        class="run secondary-run"
        on:click={requestCommunityPairMembership}
        aria-describedby={communityPairAnalysisDescriptionIds || (communityPairMembershipBlocker ? "community-pair-membership-blocker" : undefined)}
        disabled={running || communityPairAnalysisRunning || !communityPairMembershipEnabled ||
          !selectedCommunityPairLeftNodeId || !selectedCommunityPairRightNodeId ||
          selectedCommunityPairLeftNodeId === selectedCommunityPairRightNodeId}
      >
        Check the pair's relationship
      </button>
    </div>
    {#if !running && !communityPairAnalysisRunning && communityPairMembershipBlocker}
      <small id="community-pair-membership-blocker" class="field-note" role="status" aria-live="polite">{communityPairMembershipBlocker}</small>
    {/if}
    {#if communityPairMembershipRunning}
      <div id="community-pair-membership-in-progress" class="scenario-status" role="status">Checking the pair…</div>
    {/if}
    {#if communityPairMembershipError}
      <AnalysisErrorMessage message={communityPairMembershipError} />
    {/if}
    {#if communityPairMembershipResult}
      <div class="scenario-summary" role="status">
        {#if communityPairMembershipResult.relation === "always"}
          {resultNodeLabel(communityPairMembershipResult.nodeIds[0])} and {resultNodeLabel(communityPairMembershipResult.nodeIds[1])} are in the same community in every optimum.
        {:else if communityPairMembershipResult.relation === "sometimes"}
          The pair {resultNodeLabel(communityPairMembershipResult.nodeIds[0])} and {resultNodeLabel(communityPairMembershipResult.nodeIds[1])} is together in some optima and separate in others.
        {:else}
          The pair {resultNodeLabel(communityPairMembershipResult.nodeIds[0])} and {resultNodeLabel(communityPairMembershipResult.nodeIds[1])} is separate in every optimum.
        {/if}
        {#if communityPairMembershipTimeMs !== undefined}<span> · {formatNumber(communityPairMembershipTimeMs, 1)} ms</span>{/if}
      </div>
      <details class="field-note community-pair-score-details">
        <summary>Score details</summary>
        <p>Best modularity: {pairScore(communityPairMembershipResult.globalScaledScore)}.</p>
        <p>
          Force the pair into the same community:
          {#if communityPairMembershipResult.togetherScaledScore === null}
            no feasible partition.
          {:else}
            {pairScore(communityPairMembershipResult.togetherScaledScore)} (loss {pairLoss(communityPairObjectiveLosses?.togetherScaledLoss)}).
          {/if}
        </p>
        <p>
          Force the pair into separate communities:
          {#if communityPairMembershipResult.separateScaledScore === null}
            no feasible partition.
          {:else}
            {pairScore(communityPairMembershipResult.separateScaledScore)} (loss {pairLoss(communityPairObjectiveLosses?.separateScaledLoss)}).
          {/if}
        </p>
      </details>
      <button type="button" class="csv-button" aria-label="Download the pair check as CSV" on:click={exportCommunityPairMembership}>CSV</button>
    {/if}
  </section>
  {#if communityTopologyEdgeEdits.length > 0}
    <section class="go-further-item community-topology-counterfactual" aria-labelledby="community-topology-counterfactual-title">
      <h5 id="community-topology-counterfactual-title">Hypothetical topological changes for the pair</h5>
      <p>Evaluates the candidate edge changes in the project to obtain the required relationship between the nodes. Their cost is distinct from the modularity score; the original graph remains unchanged.</p>
      <div class="community-pair-controls">
        <label>
          Target relationship
          <select bind:value={selectedCommunityTopologyTarget} on:change={clearCommunityPairMembershipResult} aria-describedby={communityPairAnalysisDescriptionIds} disabled={running || communityPairAnalysisRunning}>
            <option value="always">Always together in every optimum</option>
            <option value="sometimes">Together in some optima</option>
            <option value="never">Separate in every optimum</option>
          </select>
        </label>
        <button
          type="button"
          class="run secondary-run"
          on:click={requestCommunityTopologyCounterfactual}
          aria-describedby={communityPairAnalysisDescriptionIds || (communityTopologyCounterfactualBlocker ? "community-topology-counterfactual-blocker" : undefined)}
          disabled={running || communityPairAnalysisRunning || !communityTopologyCounterfactualEnabled ||
            !selectedCommunityPairLeftNodeId || !selectedCommunityPairRightNodeId ||
            selectedCommunityPairLeftNodeId === selectedCommunityPairRightNodeId}
        >
          Find minimum-cost changes
        </button>
        {#if !running && !communityPairAnalysisRunning && communityTopologyCounterfactualBlocker}
          <small id="community-topology-counterfactual-blocker" class="field-note" role="status" aria-live="polite">{communityTopologyCounterfactualBlocker}</small>
        {/if}
      </div>
      {#if communityTopologyCounterfactualRunning}
        <div id="community-topology-counterfactual-in-progress" class="scenario-status" role="status">Evaluating hypothetical graphs in order of cost…</div>
      {/if}
      {#if communityTopologyCounterfactualError}
        <AnalysisErrorMessage message={communityTopologyCounterfactualError} />
      {/if}
      {#if communityTopologyCounterfactualResult}
        {@const result = communityTopologyCounterfactualResult}
        <div class="community-topology-result">
          <AnalysisCompletionStatus
            label={result.selectedEdits.length === 0
              ? "Relationship already satisfied · no change needed"
              : "Minimum cost proven · one proposal among any ties"}
          />
          <p class="community-topology-relation" role="status" aria-live="polite">
            {#if result.selectedEdits.length === 0}
              The required relationship already holds in the current graph: no changes are needed (cost 0).
            {:else}
              Relationship verified: <strong>{result.relation === "always" ? "always together" : result.relation === "sometimes" ? "together in some optima" : "always separate"}</strong> with total cost {result.totalEditCost}.
            {/if}
          </p>
          <small class="field-note">
            Minimum among {result.candidateCount} applicable configured candidates, after {result.testedEditSets} graphs tried.
            {#if communityTopologyCounterfactualTimeMs !== undefined} · {formatNumber(communityTopologyCounterfactualTimeMs, 1)} ms{/if}
          </small>
          <details class="field-note">
            <summary>Modularity of the changed graph</summary>
            <p>
              Best Qγ: {topologyScore(result.globalScaledScore, result.modularityDenominator)}.
              With the nodes together: {topologyScore(result.togetherScaledScore, result.modularityDenominator)}.
              With the nodes separate: {topologyScore(result.separateScaledScore, result.modularityDenominator)}.
            </p>
          </details>
          {#if result.selectedEdits.length > 0}
            <div class="selected-edit-list">
              <ProgressiveList items={result.selectedEdits} resetKey={result} pageSize={certificatePageSize} label="selected changes" let:item={edit}>
                <div class="selected-edit-item">
                  <strong>{edit.id}</strong> · cost {edit.cost} ·
                  {#if edit.action === "add"}
                    adds {edit.sourceNodeId} — {edit.targetNodeId}{communityUsesEdgeWeights ? ` (weight ${edit.weight})` : ""}
                  {:else}
                    removes edge record {edit.edgeId}
                  {/if}
                </div>
              </ProgressiveList>
            </div>
          {/if}
        </div>
        <button type="button" aria-pressed={highlightedTopologyResult === result} on:click={() => highlightTopologyChanges(result)}>Highlight changes</button>
        {#if highlightedTopologyResult === result}
          <ResultActions resultName="hypothetical changes for the pair" on:export2D>
            <button type="button" aria-label="Download the hypothetical changes for the pair as CSV" on:click={exportCommunityTopologyCounterfactual}>CSV</button>
          </ResultActions>
        {:else}
          <button type="button" class="csv-button" aria-label="Download the hypothetical changes for the pair as CSV" on:click={exportCommunityTopologyCounterfactual}>CSV</button>
        {/if}
      {/if}
    </section>
  {:else}
    <section class="go-further-item community-topology-counterfactual" aria-label="Counterfactual of the community topology">
      <h5>Hypothetical topological changes for the pair</h5>
      <p>To compare the effect of additions or removals, configure the candidate changes and their costs in the project.</p>
      <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Open Data and configuration</button>
    </section>
  {/if}
{/if}
