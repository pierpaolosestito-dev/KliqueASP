<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "../graph/formatNumber.ts";
  import { displayNodeResultLabel } from "../graph/nodeResultLabel.ts";
  import { buildGraph2DOptimizationCompletionLabel } from "../graph/graph2DAnalysisOutcome.ts";
  import AnalysisCompletionStatus from "./AnalysisCompletionStatus.svelte";
  import AnalysisErrorMessage from "./AnalysisErrorMessage.svelte";
  import CounterfactualConfigHint from "./CounterfactualConfigHint.svelte";
  import SearchableNodeSelect from "./SearchableNodeSelect.svelte";
  import ProgressiveList from "./ProgressiveList.svelte";
  import { describeStructuralCounterfactualBlocker } from "../graph/analysisReadiness";
  import { csvCell, downloadCsvText } from "../csvExport";
  import { buildKCoreCompletionWhyNotCsv, buildKCoreMembershipCompletionWhyNotCsv, buildKPlexCompletionWhyNotCsv } from "../graph/structuralCsvExport.ts";
  import ResultListPager from "./ResultListPager.svelte";
  import ResultActions from "./analysis/ResultActions.svelte";
  import type { KPlexCompletionWhyNot, KCoreCompletionWhyNot, KCoreMembershipCompletionWhyNot, StructuralEdgeCompletionProposal } from "../graph/structuralTasks";

  export let running = false;
  let searchPending = false;
  $: if (!running && searchPending) searchPending = false;
  export let title = "Counterfactual completion";
  export let contextText = "";
  export let targetLabel = "Required value";
  export let target = 1;
  export let minimumTarget = 1;
  export let maximumTarget: number | undefined;
  export let targetHelp = "";
  export let unavailableReason = "";
  export let candidateEnabled = false;
  export let candidateCount = 0;
  export let proposals: StructuralEdgeCompletionProposal[] = [];
  export let whyNot: KPlexCompletionWhyNot | null = null;
  export let whyNotMessage = "";
  export let kCoreWhyNot: KCoreCompletionWhyNot | null = null;
  export let kCoreWhyNotMessage = "";
  export let kCoreMembershipWhyNot: KCoreMembershipCompletionWhyNot | null = null;
  export let kCoreMembershipWhyNotMessage = "";
  export let hasRun = false;
  export let error = "";
  export let timeMs: number | undefined;
  export let excludedCandidateCount = 0;
  export let cohortNodeIds: string[] = [];
  export let sourceIdByNodeId: Record<string, string> = {};
  export let nodeLabelById: Record<string, string> = {};
  export let targetNodeSelection = false;
  export let targetNodeId = "";
  export let targetNodeFieldLabel = "Target node";
  export let targetNodeOptions: Array<{ id: string; label: string }> = [];
  export let enumerateAllOptima = false;
  export let showEnumeration = false;

  const dispatch = createEventDispatcher();
  const counterfactualPageSize = 25;
  let visibleProposalLimit = counterfactualPageSize;
  let visibleWhyNotBlockerLimit = counterfactualPageSize;
  let visibleKCoreWhyNotBlockerLimit = counterfactualPageSize;
  let visibleKCoreMembershipPeelingLimit = counterfactualPageSize;
  let visibleProposalEdgeLimits: Record<number, number> = {};
  let selectedProposalIndex: number | null = null;
  let previousProposals = proposals;
  let previousWhyNot = whyNot;
  let previousKCoreWhyNot = kCoreWhyNot;
  let previousKCoreMembershipWhyNot = kCoreMembershipWhyNot;
  $: if (proposals !== previousProposals) {
    previousProposals = proposals;
    visibleProposalLimit = counterfactualPageSize;
    visibleProposalEdgeLimits = {};
    selectedProposalIndex = null;
  }
  $: visibleProposals = proposals.slice(0, visibleProposalLimit);
  $: if (whyNot !== previousWhyNot) {
    previousWhyNot = whyNot;
    visibleWhyNotBlockerLimit = counterfactualPageSize;
  }
  $: visibleWhyNotBlockers = whyNot?.blockers.slice(0, visibleWhyNotBlockerLimit) ?? [];
  $: if (kCoreWhyNot !== previousKCoreWhyNot) {
    previousKCoreWhyNot = kCoreWhyNot;
    visibleKCoreWhyNotBlockerLimit = counterfactualPageSize;
  }
  $: visibleKCoreWhyNotBlockers = kCoreWhyNot?.blockers.slice(0, visibleKCoreWhyNotBlockerLimit) ?? [];
  $: if (kCoreMembershipWhyNot !== previousKCoreMembershipWhyNot) {
    previousKCoreMembershipWhyNot = kCoreMembershipWhyNot;
    visibleKCoreMembershipPeelingLimit = counterfactualPageSize;
  }
  $: visibleKCoreMembershipPeeling = kCoreMembershipWhyNot?.peeling.slice(0, visibleKCoreMembershipPeelingLimit) ?? [];

  function showMoreProposalEdges(proposalIndex: number) {
    visibleProposalEdgeLimits = {
      ...visibleProposalEdgeLimits,
      [proposalIndex]: (visibleProposalEdgeLimits[proposalIndex] ?? counterfactualPageSize) + counterfactualPageSize
    };
  }
  $: invalidTarget = !Number.isSafeInteger(Number(target)) || Number(target) < minimumTarget ||
    (maximumTarget !== undefined && Number(target) > maximumTarget);
  $: prerequisiteMessage = describeStructuralCounterfactualBlocker({
    invalidTarget,
    minimumTarget,
    maximumTarget,
    cohortNodeCount: cohortNodeIds.length,
    targetNodeSelection,
    targetNodeCount: targetNodeOptions.length,
    targetNodeSelected: targetNodeOptions.some((option) => option.id === targetNodeId)
  });
  $: runBlockerDescriptionIds = [
    running ? "analysis-in-progress-status" : "",
    unavailableReason ? "structural-counterfactual-unavailable" : "",
    !unavailableReason && !candidateEnabled ? "structural-counterfactual-config" : "",
    !unavailableReason && prerequisiteMessage && !invalidTarget ? "structural-counterfactual-readiness" : "",
    invalidTarget && !running ? "structural-counterfactual-target-error" : ""
  ].filter(Boolean).join(" ") || undefined;
  $: completionLabel = hasRun
    ? buildGraph2DOptimizationCompletionLabel({
        optimizationProven: true,
        hasSolution: proposals.length > 0,
        enumerateAllOptima,
        allOptimaEnumerationComplete: hasRun
      })
    : "";
  $: searchableTargetNodeOptions = targetNodeOptions.map((option) => ({
    value: option.id,
    label: displayNodeResultLabel(option.id, nodeLabelById, sourceIdByNodeId)
  }));

  function resultNodeLabel(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabelById, sourceIdByNodeId);
  }

  function run() {
    if (running || !candidateEnabled || invalidTarget || cohortNodeIds.length === 0 ||
      (targetNodeSelection && !targetNodeOptions.some((option) => option.id === targetNodeId))) return;
    searchPending = true;
    selectedProposalIndex = null;
    dispatch("run", {
      target: Number(target),
      cohortNodeIds: [...cohortNodeIds],
      targetNodeId: targetNodeSelection ? targetNodeId : undefined,
      enumerateAllOptima
    });
  }

  function criteriaChanged() {
    selectedProposalIndex = null;
    dispatch("criteriaChange");
  }

  function highlight(proposal: StructuralEdgeCompletionProposal) {
    const nodeIds = [...new Set([
      ...(proposal.coreWitnessNodeIds?.length ? proposal.coreWitnessNodeIds : cohortNodeIds),
      ...proposal.addedEdges.flatMap((edge) => [edge.sourceNodeId, edge.targetNodeId])
    ])];
    if (nodeIds.length > 0) {
      selectedProposalIndex = proposals.indexOf(proposal);
      dispatch("highlight", nodeIds);
      dispatch("highlightCounterfactual", { proposal, nodeIds, title, completionLabel });
    }
  }

  function highlightWhyNot() {
    if (!whyNot) return;
    const nodeIds = [...new Set([
      ...whyNot.blockers.map((blocker) => blocker.nodeId),
      ...whyNot.blockers.flatMap((blocker) => blocker.unfillableMissingNeighborIds)
    ])];
    if (nodeIds.length > 0) dispatch("highlight", nodeIds);
  }

  function exportWhyNot() {
    if (!whyNot) return;
    downloadCsvText("k_plex_completion_why_not.csv", buildKPlexCompletionWhyNotCsv(whyNot, sourceIdByNodeId));
  }

  function highlightKCoreWhyNot() {
    if (!kCoreWhyNot) return;
    const nodeIds = [...new Set(kCoreWhyNot.blockers.flatMap((blocker) => [
      blocker.nodeId,
      ...blocker.currentNeighborIds,
      ...blocker.additionalCandidateNeighborIds
    ]))];
    if (nodeIds.length > 0) dispatch("highlight", nodeIds);
  }

  function exportKCoreWhyNot() {
    if (!kCoreWhyNot) return;
    downloadCsvText("k_core_completion_why_not.csv", buildKCoreCompletionWhyNotCsv(kCoreWhyNot, sourceIdByNodeId));
  }

  function highlightKCoreMembershipWhyNot() {
    if (!kCoreMembershipWhyNot) return;
    const nodeIds = [...new Set(kCoreMembershipWhyNot.peeling.flatMap((step) => [
      step.nodeId,
      ...step.survivingNeighborIds
    ]))];
    if (nodeIds.length > 0) dispatch("highlight", nodeIds);
  }

  function exportKCoreMembershipWhyNot() {
    if (!kCoreMembershipWhyNot) return;
    downloadCsvText("k_core_membership_completion_why_not.csv",
      buildKCoreMembershipCompletionWhyNotCsv(kCoreMembershipWhyNot, sourceIdByNodeId));
  }

  function exportProposals() {
    if (!hasRun) return;
    const headers = [
      "candidate_edge_id", "source_node_id", "target_node_id", "edge_type", "candidate_cost",
      "total_cost", "target", "cohort_node_ids",
      ...(targetNodeSelection ? ["target_node_id", "core_witness_node_ids"] : []),
      "hypothetical", "structured_witness_json"
    ];
    const rows = [headers.map(csvCell).join(",")];
    for (const proposal of proposals) {
      const witnessNodeIds = proposal.coreWitnessNodeIds ?? cohortNodeIds;
      const sourceCohort = witnessNodeIds.map((nodeId) => sourceIdByNodeId[nodeId] ?? nodeId);
      const sourceTargetNodeId = sourceIdByNodeId[targetNodeId] ?? targetNodeId;
      if (proposal.addedEdges.length === 0) {
        rows.push(["", "", "", "", 0, proposal.totalCost, target, sourceCohort.join(" | "),
          ...(targetNodeSelection ? [sourceTargetNodeId, sourceCohort.join(" | ")] : []), true,
          JSON.stringify({
            kind: targetNodeSelection ? "k_core_membership_counterfactual" : "structural_edge_completion_counterfactual",
            target,
            cohort_node_ids: sourceCohort,
            ...(targetNodeSelection ? { target_node_id: sourceTargetNodeId, core_witness_node_ids: sourceCohort } : {}),
            added_edges: []
          })]
          .map(csvCell).join(","));
      }
      for (const edge of proposal.addedEdges) {
        const sourceNodeId = sourceIdByNodeId[edge.sourceNodeId] ?? edge.sourceNodeId;
        const targetNodeId = sourceIdByNodeId[edge.targetNodeId] ?? edge.targetNodeId;
        rows.push([
          edge.id, sourceNodeId, targetNodeId, edge.edgeType, edge.cost, proposal.totalCost,
          target, sourceCohort.join(" | "),
          ...(targetNodeSelection ? [sourceTargetNodeId, sourceCohort.join(" | ")] : []), true,
          JSON.stringify({
            kind: targetNodeSelection ? "k_core_membership_counterfactual" : "structural_edge_completion_counterfactual",
            target,
            cohort_node_ids: sourceCohort,
            ...(targetNodeSelection ? { target_node_id: sourceTargetNodeId, core_witness_node_ids: sourceCohort } : {}),
            added_edge: { id: edge.id, source_node_id: sourceNodeId, target_node_id: targetNodeId, edge_type: edge.edgeType, cost: edge.cost }
          })
        ].map(csvCell).join(","));
      }
    }
    downloadCsvText("structural_counterfactual_proposals.csv", rows.join("\n"));
  }
</script>

<details class="kplex-counterfactual" open={hasRun || Boolean(error)}>
  <summary>
    <strong>{title}</strong>
    <small role="status" aria-live="polite">
      {#if error}
        Check unavailable
      {:else if hasRun && proposals.length === 0}
        No completion possible
      {:else if hasRun}
        {proposals.length} {proposals.length === 1 ? "minimum-cost proposal" : "minimum-cost proposals"}
      {:else if unavailableReason}
        Not applicable to the graph
      {:else if candidateEnabled}
        {candidateCount} {candidateCount === 1 ? "candidate edge" : "candidate edges"}
      {:else}
        Requires candidate edges
      {/if}
    </small>
  </summary>
  <div class="counterfactual-content">
  <p>{contextText} Proposals remain hypothetical: they do not change the graph data.</p>
  {#if targetNodeSelection}
    {#if targetNodeOptions.length > 0}
      <label class="counterfactual-field">
        {targetNodeFieldLabel}
        <SearchableNodeSelect
          id="structural-counterfactual-target-node"
          bind:value={targetNodeId}
          options={searchableTargetNodeOptions}
          ariaLabel={targetNodeFieldLabel}
          placeholder="Search nodes…"
          disabledDescriptionId={running ? "analysis-in-progress-status" : undefined}
          disabled={running}
          on:change={criteriaChanged}
        />
      </label>
    {/if}
  {/if}
  <label class="counterfactual-field">
    {targetLabel}
    <input type="number" bind:value={target} on:input={criteriaChanged} min={minimumTarget} max={maximumTarget} step="1" disabled={running}
      aria-invalid={invalidTarget ? "true" : undefined}
      aria-describedby={running ? "analysis-in-progress-status" : invalidTarget ? "structural-counterfactual-target-error" : undefined} />
  </label>
  {#if invalidTarget && !running}
    <small id="structural-counterfactual-target-error" class="readiness-message" role="status" aria-live="polite">{prerequisiteMessage}</small>
  {/if}
  <small>{targetHelp}</small>
  {#if unavailableReason}
    <small id="structural-counterfactual-unavailable" role="status" aria-live="polite">{unavailableReason}</small>
  {:else if !candidateEnabled}
    <CounterfactualConfigHint
      descriptionId="structural-counterfactual-config"
      description="Add candidate edges and positive costs to enable the hypothetical completion."
      on:openData={() => dispatch("openData")}
    />
  {:else}
    <small>Configured candidates: {candidateCount}. The edge type remains descriptive information; constraints use undirected adjacency.{showEnumeration ? ` ${enumerateAllOptima ? "All minimum-cost proposals will be shown." : "One minimum proposal will be shown."}` : ""}</small>
  {/if}
  {#if !unavailableReason && candidateEnabled && prerequisiteMessage && !invalidTarget}
    <small id="structural-counterfactual-readiness" class="readiness-message" role="status" aria-live="polite">{prerequisiteMessage}</small>
  {/if}
  {#if showEnumeration && !unavailableReason && candidateEnabled}
    <label class="checkbox-label">
      <span>Proposals</span>
        <span><input type="checkbox" bind:checked={enumerateAllOptima} on:change={criteriaChanged} aria-describedby={running ? "analysis-in-progress-status" : undefined} disabled={running} />All minimum proposals</span>
    </label>
  {/if}
  <button type="button" aria-describedby={runBlockerDescriptionIds} disabled={running || !candidateEnabled || Boolean(unavailableReason) || invalidTarget || cohortNodeIds.length === 0 ||
    (targetNodeSelection && !targetNodeOptions.some((option) => option.id === targetNodeId))} on:click={run}>
    {running && searchPending ? "Search in progress…" : "Compute minimum completion"}
  </button>
  {#if error}
      <AnalysisErrorMessage message={error} />
  {/if}
  {#if hasRun}
    <AnalysisCompletionStatus label={completionLabel} />
    {#if excludedCandidateCount > 0}
      <p>{excludedCandidateCount} candidates excluded because they are outside the witness, outside the filtered graph, or already adjacent.</p>
    {/if}
    <div class="counterfactual-result">
      {#if proposals.length === 0}
        <strong>No completion possible</strong>
        {#if whyNot}
          <p>The check shows why an s-plex of value {whyNot.targetS} cannot be obtained with the authorized candidates. Each node can have at most {Math.max(0, whyNot.targetS - 1)} missing pairs; the following nodes exceed this limit even after adding all available candidate edges:</p>
          <ul>
            {#each visibleWhyNotBlockers as blocker}
              <li>
                <strong>{resultNodeLabel(blocker.nodeId)}</strong>: {blocker.unfillableMissingNeighborIds.length} missing pairs with no candidate.
                {#if blocker.unfillableMissingNeighborIds.length > 0}
                  <div class="counterfactual-evidence-list">
                    <strong>Nodes without a candidate edge</strong>
                    <ProgressiveList items={blocker.unfillableMissingNeighborIds} resetKey={blocker} label="nodes without a candidate edge" let:item>
                      <span>{resultNodeLabel(item)}</span>
                    </ProgressiveList>
                  </div>
                {/if}
              </li>
            {/each}
          </ul>
          <ResultListPager
            total={whyNot.blockers.length}
            visible={visibleWhyNotBlockers.length}
            pageSize={counterfactualPageSize}
            label="blocking nodes"
            showMore={() => visibleWhyNotBlockerLimit += counterfactualPageSize}
          />
          <small>Missing pairs that cannot be filled: {whyNot.unfillableMissingPairs.length}.</small>
          <div class="why-not-actions">
            <button type="button" on:click={highlightWhyNot}>Highlight blocking nodes and neighbors</button>
            <button type="button" class="csv-button" aria-label="Download the s-plex completion diagnosis as CSV" on:click={exportWhyNot}>CSV</button>
          </div>
        {:else if kCoreWhyNot}
          <p>The check shows why a k-core with threshold {kCoreWhyNot.targetK} cannot be obtained using the authorized candidates. For these nodes, even after adding all relevant candidates, the maximum internal degree stays below k:</p>
          <ul>
            {#each visibleKCoreWhyNotBlockers as blocker}
              <li>
                <strong>{resultNodeLabel(blocker.nodeId)}</strong>: current degree {blocker.currentNeighborIds.length}; maximum achievable {blocker.maximumAchievableDegree} &lt; {kCoreWhyNot.targetK}.
                {#if blocker.additionalCandidateNeighborIds.length > 0}
                  <div class="counterfactual-evidence-list">
                    <strong>Addable neighbors · {blocker.additionalCandidateNeighborIds.length}</strong>
                    <ProgressiveList items={blocker.additionalCandidateNeighborIds} resetKey={blocker} label="addable neighbors" let:item>
                      <span>{resultNodeLabel(item)}</span>
                    </ProgressiveList>
                  </div>
                {:else}
                  No additional authorized neighbors.
                {/if}
              </li>
            {/each}
          </ul>
          <ResultListPager
            total={kCoreWhyNot.blockers.length}
            visible={visibleKCoreWhyNotBlockers.length}
            pageSize={counterfactualPageSize}
            label="blocking nodes"
            showMore={() => visibleKCoreWhyNotBlockerLimit += counterfactualPageSize}
          />
          <div class="why-not-actions">
            <button type="button" on:click={highlightKCoreWhyNot}>Highlight blocking nodes and neighbors</button>
            <button type="button" class="csv-button" aria-label="Download the k-core completion diagnosis as CSV" on:click={exportKCoreWhyNot}>CSV</button>
          </div>
        {:else if kCoreMembershipWhyNot}
          {@const targetStep = kCoreMembershipWhyNot.peeling.find((step) => step.nodeId === kCoreMembershipWhyNot.targetNodeId)}
          <p>Even after adding all authorized candidate edges in the selected domain, {resultNodeLabel(kCoreMembershipWhyNot.targetNodeId)} is removed from the {kCoreMembershipWhyNot.targetK}-core in round {targetStep?.round}. The rounds shown are enough to explain the node's exclusion: every subset of these additions produces a graph contained in the maximal graph examined, so the node cannot belong to the core in the permitted completions.</p>
          <ol>
            {#each visibleKCoreMembershipPeeling as step}
              <li>
                Round {step.round}: <strong>{resultNodeLabel(step.nodeId)}</strong> has {step.survivingNeighborIds.length} neighbors still active, fewer than the threshold {kCoreMembershipWhyNot.targetK}.
                {#if step.survivingNeighborIds.length > 0}
                  <div class="counterfactual-evidence-list">
                    <strong>Neighbors still active · {step.survivingNeighborIds.length}</strong>
                    <ProgressiveList items={step.survivingNeighborIds} resetKey={step} label="neighbors still active" let:item>
                      <span>{resultNodeLabel(item)}</span>
                    </ProgressiveList>
                  </div>
                {/if}
              </li>
            {/each}
          </ol>
          <ResultListPager
            total={kCoreMembershipWhyNot.peeling.length}
            visible={visibleKCoreMembershipPeeling.length}
            pageSize={counterfactualPageSize}
            label="peeling rounds"
            showMore={() => visibleKCoreMembershipPeelingLimit += counterfactualPageSize}
          />
          <div class="why-not-actions">
          <button type="button" on:click={highlightKCoreMembershipWhyNot}>Highlight the rounds that remove the target node</button>
            <button type="button" class="csv-button" aria-label="Download the k-core membership diagnosis as CSV" on:click={exportKCoreMembershipWhyNot}>CSV</button>
          </div>
        {:else}
          <p>The authorized candidates are not enough to reach the required value.</p>
          {#if whyNotMessage}<small role="status" aria-live="polite">{whyNotMessage}</small>{/if}
          {#if kCoreWhyNotMessage}<small role="status" aria-live="polite">{kCoreWhyNotMessage}</small>{/if}
          {#if kCoreMembershipWhyNotMessage}<small role="status" aria-live="polite">{kCoreMembershipWhyNotMessage}</small>{/if}
        {/if}
        <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Review candidate edges</button>
      {:else}
        <p class="proposal-count"><strong>{proposals.length}</strong> minimum-cost proposal{proposals.length === 1 ? "" : "s"}{#if timeMs !== undefined}<span>{" · "}{formatNumber(timeMs, 1)} ms</span>{/if}</p>
        {#each visibleProposals as proposal, proposalIndex}
          {@const visibleAddedEdges = proposal.addedEdges.slice(0, visibleProposalEdgeLimits[proposalIndex] ?? counterfactualPageSize)}
          <div class="counterfactual-proposal" class:selected={selectedProposalIndex === proposalIndex}>
            <strong>Proposal {proposalIndex + 1} · total cost {proposal.totalCost}</strong>
            {#if proposal.coreWitnessNodeIds && proposal.coreWitnessNodeIds.length > 0}
              <div class="counterfactual-evidence-list">
                <strong>k-core membership witness · {proposal.coreWitnessNodeIds.length} nodes</strong>
                <ProgressiveList items={proposal.coreWitnessNodeIds} resetKey={proposal} label="k-core witness nodes" let:item>
                  <span>{resultNodeLabel(item)}</span>
                </ProgressiveList>
              </div>
            {/if}
            {#if proposal.addedEdges.length > 0}
              <ul>
                {#each visibleAddedEdges as edge}
                  <li>{resultNodeLabel(edge.sourceNodeId)} — {resultNodeLabel(edge.targetNodeId)} · {edge.edgeType} · cost {edge.cost} · ID {edge.id}</li>
                {/each}
              </ul>
              <ResultListPager
                total={proposal.addedEdges.length}
                visible={visibleAddedEdges.length}
                pageSize={counterfactualPageSize}
                label="proposed edges"
                showMore={() => showMoreProposalEdges(proposalIndex)}
              />
              <button type="button" aria-pressed={selectedProposalIndex === proposalIndex} aria-label={`Highlight proposal ${proposalIndex + 1}: proposed endpoints`} on:click={() => highlight(proposal)}>Highlight</button>
            {:else}
              <p>{targetNodeSelection ? "The target node already belongs to a k-core with this threshold; no edges need to be added." : "The selected nodes already satisfy the required value; no edges need to be added."}</p>
              <button type="button" aria-pressed={selectedProposalIndex === proposalIndex} aria-label={`Highlight proposal ${proposalIndex + 1}`} on:click={() => highlight(proposal)}>Highlight</button>
            {/if}
            {#if selectedProposalIndex === proposalIndex}
              <ResultActions resultName={`proposal ${proposalIndex + 1}`} on:export2D>
                <button type="button" aria-label="Download the minimum proposals as CSV" on:click={exportProposals}>CSV</button>
              </ResultActions>
            {/if}
          </div>
        {/each}
        <ResultListPager
          total={proposals.length}
          visible={visibleProposals.length}
          pageSize={counterfactualPageSize}
          label="minimum proposals"
          showMore={() => visibleProposalLimit += counterfactualPageSize}
        />
        <button type="button" class="csv-button" aria-label="Download the minimum proposals as CSV" on:click={exportProposals}>CSV</button>
      {/if}
    </div>
  {/if}
</div>
</details>

<style>
  .kplex-counterfactual {
    min-width: 0;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--kq-border-strong);
    border-radius: 8px;
    background: var(--kq-surface-sunken);
  }

  .kplex-counterfactual > summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px;
    cursor: pointer;
  }

  .kplex-counterfactual > summary small {
    color: var(--kq-ink-muted);
    font-weight: 500;
    text-align: right;
  }

  .counterfactual-content {
    display: grid;
    gap: 8px;
    min-width: 0;
    padding: 0 10px 10px;
  }

  .counterfactual-content > p {
    margin: 0;
  }

  .counterfactual-field {
    display: grid;
    gap: 4px;
    min-width: 0;
    font-weight: 600;
  }

  .counterfactual-field input {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    padding: 5px 7px;
    font: inherit;
  }

  .counterfactual-content > small {
    display: block;
    color: var(--kq-ink-muted);
    line-height: 1.45;
  }

  .checkbox-label {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  .checkbox-label > span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .checkbox-label input[type="checkbox"] {
    width: auto;
    margin: 0;
  }

  .counterfactual-content > button,
  .counterfactual-proposal button,
  .counterfactual-result > button {
    justify-self: start;
    max-width: 100%;
    padding: 6px 9px;
    border: 1px solid var(--kq-border-strong);
    border-radius: 6px;
    background: var(--kq-surface);
    color: var(--kq-ink);
    font: inherit;
    cursor: pointer;
  }
  .kplex-counterfactual button:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  .counterfactual-result,
  .counterfactual-proposal {
    display: grid;
    gap: 6px;
    min-width: 0;
  }

  .counterfactual-evidence-list {
    display: grid;
    gap: 4px;
    min-width: 0;
    margin-top: 4px;
    padding: 7px;
    border-radius: 5px;
    background: var(--kq-surface-sunken);
    overflow-wrap: anywhere;
  }

  .why-not-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .counterfactual-result > p,
  .counterfactual-proposal > p {
    margin: 0;
    overflow-wrap: anywhere;
  }

  .counterfactual-proposal {
    padding: 8px;
    border-radius: 6px;
    background: var(--kq-surface);
  }

  .counterfactual-proposal.selected {
    outline: 2px solid var(--kq-focus);
    outline-offset: 1px;
  }

  .counterfactual-proposal button[aria-pressed="true"] {
    border-color: var(--kq-selected-border);
    background: var(--kq-selected-bg);
    color: var(--kq-accent);
    outline: 2px solid var(--kq-focus);
    outline-offset: 1px;
  }

  .counterfactual-proposal ul {
    margin: 0;
    padding-inline-start: 20px;
    overflow-wrap: anywhere;
  }

</style>
