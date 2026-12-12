<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "../../graph/formatNumber.ts";
  import { displayNodeResultLabel } from "../../graph/nodeResultLabel.ts";
  import { downloadCsvText } from "../../csvExport";
  import { buildKPlexMaximumMembershipDiagnosisCsv } from "../../graph/structuralCsvExport.ts";
  import { describeKPlexMembershipBlocker } from "../../graph/analysisReadiness.ts";
  import {
    summarizeMaximumKPlexMembershipAcrossOptima,
    type KPlexMaximumMembershipDiagnosis,
    type KPlexMaximumMembershipOptimaSummary
  } from "../../graph/kplexMembershipDiagnosis.ts";
  import {
    MAX_KPLEX_MEMBERSHIP_COUNTERFACTUAL_CANDIDATES,
    buildKPlexMaximumMembershipCounterfactualCsv,
    type KPlexMaximumMembershipCounterfactualResult,
    type KPlexMaximumMembershipCounterfactualSearchOutcome
  } from "../../graph/kplexMembershipCounterfactual.ts";
  import AnalysisErrorMessage from "../AnalysisErrorMessage.svelte";
  import CounterfactualConfigHint from "../CounterfactualConfigHint.svelte";
  import ProgressiveList from "../ProgressiveList.svelte";
  import ResultListPager from "../ResultListPager.svelte";
  import SearchableNodeSelect from "../SearchableNodeSelect.svelte";
  import StatTiles from "../charts/StatTiles.svelte";
  import ResultActions from "../analysis/ResultActions.svelte";

  export let running = false;
  export let parameter: number | string = 2;
  export let resultSets: string[][] = [];
  export let enumerateAllOptima = false;
  export let selectedGroup = "";
  export let nodeLabelById: Record<string, string> = {};
  export let sourceIdByNodeId: Record<string, string> = {};
  export let kPlexMembershipNodes: Array<{ id: string; label: string }> = [];
  export let kPlexMembershipTargetNodeId = "";
  export let kPlexMembershipDiagnosis: KPlexMaximumMembershipDiagnosis | null = null;
  export let kPlexMembershipDiagnosisRunning = false;
  export let kPlexMembershipDiagnosisError = "";
  export let kPlexMembershipDiagnosisTimeMs: number | undefined;
  export let kPlexMembershipCounterfactualEnabled = false;
  export let kPlexMembershipCounterfactualConfiguredCount = 0;
  export let kPlexMembershipCounterfactualCandidateCount = 0;
  export let kPlexMembershipCounterfactual: KPlexMaximumMembershipCounterfactualSearchOutcome | null = null;
  export let kPlexMembershipCounterfactualRunning = false;
  export let kPlexMembershipCounterfactualError = "";
  export let kPlexMembershipCounterfactualTimeMs: number | undefined;

  const dispatch = createEventDispatcher();
  const certificatePageSize = 50;
  let kPlexMembershipAcrossOptima: KPlexMaximumMembershipOptimaSummary | null = null;
  let kPlexMembershipAcrossOptimaError = "";
  let kPlexMembershipEnumerationConflict = false;
  let visibleMembershipMissingPairLimit = certificatePageSize;
  let previousMembershipMissingPairs = kPlexMembershipDiagnosis?.missingPairs;
  let highlightedCounterfactual: KPlexMaximumMembershipCounterfactualResult | null = null;

  $: kPlexMembershipAnalysisRunning = kPlexMembershipDiagnosisRunning || kPlexMembershipCounterfactualRunning;
  $: kPlexMembershipAnalysisDescriptionIds = [
    running ? "analysis-in-progress-status" : "",
    kPlexMembershipDiagnosisRunning ? "kplex-membership-diagnosis-in-progress" : "",
    kPlexMembershipCounterfactualRunning ? "kplex-membership-counterfactual-in-progress" : ""
  ].filter(Boolean).join(" ") || undefined;
  $: kPlexMembershipBlocker = describeKPlexMembershipBlocker({
    maximumAvailable: resultSets.length > 0,
    targetNodeId: kPlexMembershipTargetNodeId
  });
  $: if (resultSets.length > 0 &&
    !kPlexMembershipNodes.some((node) => node.id === kPlexMembershipTargetNodeId)) {
    kPlexMembershipTargetNodeId = kPlexMembershipNodes[0]?.id ?? "";
  }
  $: {
    kPlexMembershipAcrossOptima = null;
    kPlexMembershipAcrossOptimaError = "";
    if (enumerateAllOptima && resultSets.length > 0) {
      try {
        kPlexMembershipAcrossOptima = summarizeMaximumKPlexMembershipAcrossOptima(
          kPlexMembershipTargetNodeId,
          resultSets,
          {
            candidateNodeIds: kPlexMembershipNodes.map((node) => node.id),
            globalMaximumSize: resultSets[0]?.length ?? 0
          }
        );
      } catch (error) {
        kPlexMembershipAcrossOptimaError = error instanceof Error
          ? error.message
          : "The enumeration of maximum s-plexes cannot be verified.";
      }
    }
    kPlexMembershipEnumerationConflict = Boolean(
      kPlexMembershipDiagnosis && kPlexMembershipAcrossOptima &&
      (kPlexMembershipDiagnosis.outcome === "included-in-maximum") !==
        (kPlexMembershipAcrossOptima.targetOptimalKplexes > 0)
    );
  }
  $: if (kPlexMembershipDiagnosis?.missingPairs !== previousMembershipMissingPairs) {
    previousMembershipMissingPairs = kPlexMembershipDiagnosis?.missingPairs;
    visibleMembershipMissingPairLimit = certificatePageSize;
  }
  $: visibleMembershipMissingPairs = kPlexMembershipDiagnosis?.missingPairs.slice(0, visibleMembershipMissingPairLimit) ?? [];
  $: kPlexMembershipSearchOptions = kPlexMembershipNodes.map((node) => ({
    value: node.id,
    label: resultNodeLabel(node.id)
  }));
  $: if (highlightedCounterfactual &&
    (kPlexMembershipCounterfactual?.status !== "found" || kPlexMembershipCounterfactual.result !== highlightedCounterfactual)) {
    highlightedCounterfactual = null;
  }
  $: diagnosisTiles = kPlexMembershipDiagnosis
    ? [
      { label: "Global optimum", value: `${formatNumber(kPlexMembershipDiagnosis.globalMaximumSize, 0)} nodes` },
      { label: "Maximum with the node", value: `${formatNumber(kPlexMembershipDiagnosis.maximumContainingSize, 0)} nodes`, emphasis: true },
      {
        label: "Difference",
        value: formatNumber(kPlexMembershipDiagnosis.sizeGap, 0),
        hint: kPlexMembershipDiagnosisTimeMs !== undefined ? `${formatNumber(kPlexMembershipDiagnosisTimeMs, 1)} ms` : undefined
      }
    ]
    : [];

  function resultNodeLabel(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabelById, sourceIdByNodeId);
  }

  function visualizeKPlexMembershipCounterfactual(counterfactual: KPlexMaximumMembershipCounterfactualResult) {
    const nodeIds = [...new Set([
      ...counterfactual.witnessNodeIds,
      ...counterfactual.selectedEdges.flatMap((edge) => [edge.sourceNodeId, edge.targetNodeId])
    ])];
    dispatch("highlight", nodeIds);
    dispatch("highlightCounterfactual", {
      proposal: { totalCost: counterfactual.totalCost, addedEdges: counterfactual.selectedEdges },
      nodeIds,
      title: "s-plex membership: hypothetical additions"
    });
    highlightedCounterfactual = counterfactual;
  }

  function exportKPlexMaximumMembershipDiagnosis() {
    if (!kPlexMembershipDiagnosis || kPlexMembershipAcrossOptimaError || kPlexMembershipEnumerationConflict) return;
    downloadCsvText("maximum_k_plex_membership_diagnosis.csv", buildKPlexMaximumMembershipDiagnosisCsv(
      {
        ...kPlexMembershipDiagnosis,
        ...(enumerateAllOptima && kPlexMembershipAcrossOptima
          ? { optimalMembershipSummary: kPlexMembershipAcrossOptima }
          : {})
      },
      sourceIdByNodeId,
      selectedGroup
    ));
  }

  function exportKPlexMaximumMembershipCounterfactual() {
    if (kPlexMembershipCounterfactual?.status !== "found") return;
    downloadCsvText("maximum_k_plex_membership_counterfactual.csv", buildKPlexMaximumMembershipCounterfactualCsv({
      result: kPlexMembershipCounterfactual.result,
      sourceIdByNodeId,
      selectedGroup
    }));
  }
</script>

<section class="go-further-item kplex-membership-diagnosis" aria-labelledby="kplex-membership-diagnosis-title">
  <h5 id="kplex-membership-diagnosis-title">Why is a node in or out of the maximum s-plexes?</h5>
  <p>Compares the best s-plex containing the node with the maximum in the network. A difference of 0 means the node is in at least one maximum s-plex.</p>
  {#if kPlexMembershipDiagnosisRunning}
    <small id="kplex-membership-diagnosis-in-progress" class="scenario-status" role="status" aria-live="polite">Checking membership; wait before changing the node or starting another search.</small>
  {/if}
  {#if kPlexMembershipCounterfactualRunning}
    <small id="kplex-membership-counterfactual-in-progress" class="scenario-status" role="status" aria-live="polite">Searching for hypothetical additions; wait before changing the node or starting another search.</small>
  {/if}
  {#if kPlexMembershipNodes.length > 0 && kPlexMembershipBlocker && !running && !kPlexMembershipAnalysisRunning}
    <small id="kplex-membership-prerequisite" class="scenario-readiness-note" role="status" aria-live="polite">{kPlexMembershipBlocker}</small>
  {/if}
  {#if kPlexMembershipNodes.length > 0}
    <label>
      Node to explain
      <SearchableNodeSelect
        id="kplex-membership-node"
        bind:value={kPlexMembershipTargetNodeId}
        options={kPlexMembershipSearchOptions}
        ariaLabel="Search for the node to explain"
        placeholder="Search nodes…"
        disabledDescriptionId={kPlexMembershipAnalysisDescriptionIds}
        disabled={running || kPlexMembershipAnalysisRunning}
        on:change={() => dispatch("clearKPlexMembershipDiagnosis")}
      />
    </label>
    <button
      type="button"
      class="run secondary-run"
      on:click={() => dispatch("diagnoseKPlexMaximumMembership", kPlexMembershipTargetNodeId)}
      aria-describedby={kPlexMembershipAnalysisDescriptionIds || (kPlexMembershipBlocker ? "kplex-membership-prerequisite" : undefined)}
      disabled={running || kPlexMembershipAnalysisRunning || resultSets.length === 0 || !kPlexMembershipTargetNodeId}
    >
      {kPlexMembershipDiagnosisRunning ? "Verification in progress…" : "Explain membership"}
    </button>
  {:else}
    <small class="empty-next-step" role="status">No node belongs to the candidate domain of the current group. If you expected nodes, review the group and the filters, then recompute the maximum s-plex.</small>
  {/if}
  {#if kPlexMembershipDiagnosisError}
    <AnalysisErrorMessage message={"Diagnosis unavailable: " + kPlexMembershipDiagnosisError} />
  {/if}
  {#if kPlexMembershipDiagnosis && kPlexMembershipDiagnosis.targetNodeId === kPlexMembershipTargetNodeId}
    <div class="membership-diagnosis-result" role="status" aria-live="polite">
      {#if kPlexMembershipAcrossOptimaError}
        <AnalysisErrorMessage message={"Membership not classified: " + kPlexMembershipAcrossOptimaError} />
      {:else if kPlexMembershipEnumerationConflict}
        <div class="error" role="alert">The computations disagree; to be safe, no conclusion about membership is shown.</div>
      {:else}
        <strong>{#if enumerateAllOptima && kPlexMembershipAcrossOptima}
          {#if kPlexMembershipAcrossOptima.status === "all"}
            The node appears in all maximum s-plexes.
          {:else if kPlexMembershipAcrossOptima.status === "some"}
            The node appears in only some of the maximum s-plexes.
          {:else}
            The node does not appear in any maximum s-plex.
          {/if}
        {:else if kPlexMembershipDiagnosis.outcome === "included-in-maximum"}
          The node appears in at least one maximum-cardinality s-plex.
        {:else}
          The node does not appear in any maximum-cardinality s-plex.
        {/if}</strong>
        <StatTiles items={diagnosisTiles} ariaLabel="Membership diagnosis" />
        {#if enumerateAllOptima && kPlexMembershipAcrossOptima}
          <span>Presence in maximum s-plexes: {kPlexMembershipAcrossOptima.targetOptimalKplexes}/{kPlexMembershipAcrossOptima.totalOptimalKplexes}</span>
        {/if}
        <button type="button" on:click={() => dispatch("highlight", kPlexMembershipDiagnosis?.witnessNodeIds ?? [])}>
          Highlight the result · {kPlexMembershipDiagnosis.witnessNodeIds.length} nodes
        </button>
        <details class="membership-witness">
          <summary>List of result nodes</summary>
          <ProgressiveList items={kPlexMembershipDiagnosis.witnessNodeIds} resetKey={kPlexMembershipDiagnosis} label="s-plex result nodes" let:item>
            <span>{resultNodeLabel(item)}</span>
          </ProgressiveList>
        </details>
        {#if kPlexMembershipDiagnosis.missingPairs.length > 0}
          <small>Non-adjacent pairs allowed in the result, with at most {Math.max(0, Number(parameter) - 1)} missing per node:</small>
          <ul>
            {#each visibleMembershipMissingPairs as [left, right]}
              <li>{resultNodeLabel(left)} — {resultNodeLabel(right)}</li>
            {/each}
          </ul>
          <ResultListPager
            total={kPlexMembershipDiagnosis.missingPairs.length}
            visible={visibleMembershipMissingPairs.length}
            pageSize={certificatePageSize}
            label="non-adjacent pairs"
            showMore={() => visibleMembershipMissingPairLimit += certificatePageSize}
          />
        {:else}
          <small>The result contains no missing pairs: it is a clique.</small>
        {/if}
        <button type="button" class="csv-button" aria-label="Download the membership diagnosis as CSV" on:click={exportKPlexMaximumMembershipDiagnosis}>CSV</button>
      {/if}
    </div>
  {/if}
</section>

<section class="go-further-item kplex-membership-counterfactual" aria-labelledby="kplex-membership-counterfactual-title">
  <h5 id="kplex-membership-counterfactual-title">Which additions would make the node part of a maximum s-plex?</h5>
  <p>The search considers the candidate edges and their costs. A proposal is sufficient if, after the hypothetical additions, the node enters an s-plex of the same maximum cardinality as the overall result. The changes are not applied to the data.</p>
  {#if kPlexMembershipCounterfactualEnabled}
    <small>{kPlexMembershipCounterfactualConfiguredCount} declared edges; at most {MAX_KPLEX_MEMBERSHIP_COUNTERFACTUAL_CANDIDATES} eligible candidates per search, after filters and group.</small>
    {#if kPlexMembershipCounterfactualTimeMs !== undefined}
      <small>Last search: {kPlexMembershipCounterfactualCandidateCount} eligible candidates.</small>
    {/if}
    <button
      type="button"
      class="run secondary-run"
      on:click={() => dispatch("searchKPlexMaximumMembershipCounterfactual", kPlexMembershipTargetNodeId)}
      aria-describedby={kPlexMembershipAnalysisDescriptionIds || (kPlexMembershipBlocker ? "kplex-membership-prerequisite" : undefined)}
      disabled={running || kPlexMembershipAnalysisRunning || resultSets.length === 0 || !kPlexMembershipTargetNodeId}
    >
      {kPlexMembershipCounterfactualRunning ? "Evaluating hypothetical graphs…" : "Find minimum additions"}
    </button>
  {:else}
    <CounterfactualConfigHint
      description="Add candidate edges and their costs in the graph configuration to enable this search."
      on:openData
    />
  {/if}
  {#if kPlexMembershipCounterfactualError}
    <AnalysisErrorMessage message={"Search unavailable: " + kPlexMembershipCounterfactualError} />
  {/if}
  {#if kPlexMembershipCounterfactual?.status === "found"}
    {@const counterfactual = kPlexMembershipCounterfactual.result}
    <div class="membership-diagnosis-result" role="status" aria-live="polite">
      {#if counterfactual.selectedEdges.length === 0}
        <strong>No addition is needed: the node already belongs to a maximum s-plex.</strong>
      {:else}
        <strong>The minimum cost found is {counterfactual.totalCost}; the node enters a maximum s-plex of {counterfactual.globalMaximumSize} nodes.</strong>
      {/if}
      <span>Global optimum and maximum including the node: {counterfactual.globalMaximumSize} and {counterfactual.maximumContainingSize}. Candidate subsets evaluated: {counterfactual.testedCandidateSets}/{counterfactual.candidateCount === 0 ? 1 : 2 ** counterfactual.candidateCount}{#if kPlexMembershipCounterfactualTimeMs !== undefined} · {formatNumber(kPlexMembershipCounterfactualTimeMs, 1)} ms{/if}</span>
      {#if counterfactual.selectedEdges.length > 0}
        <h6>Selected candidate additions</h6>
        <div class="selected-edit-list">
          <ProgressiveList items={counterfactual.selectedEdges} resetKey={counterfactual} pageSize={certificatePageSize} label="selected candidate additions" let:item={edge}>
            <div class="selected-edit-item">{resultNodeLabel(edge.sourceNodeId)} — {resultNodeLabel(edge.targetNodeId)} · {edge.edgeType} · cost {edge.cost}</div>
          </ProgressiveList>
        </div>
      {/if}
      <button type="button" aria-pressed={highlightedCounterfactual === counterfactual} on:click={() => visualizeKPlexMembershipCounterfactual(counterfactual)}>
        Highlight changes
      </button>
      {#if highlightedCounterfactual === counterfactual}
        <ResultActions resultName="s-plex membership additions" on:export2D>
          <button type="button" aria-label="Download the s-plex membership additions as CSV" on:click={exportKPlexMaximumMembershipCounterfactual}>CSV</button>
        </ResultActions>
      {:else}
        <button type="button" class="csv-button" aria-label="Download the s-plex membership additions as CSV" on:click={exportKPlexMaximumMembershipCounterfactual}>CSV</button>
      {/if}
    </div>
  {:else if kPlexMembershipCounterfactual?.status === "not-found"}
    <div class="membership-diagnosis-result" role="status" aria-live="polite">
      <strong>No set among the declared candidates makes the node part of a maximum s-plex.</strong>
      <span>Combinations tried: {kPlexMembershipCounterfactual.testedCandidateSets}; eligible edges: {kPlexMembershipCounterfactual.candidateCount}{#if kPlexMembershipCounterfactualTimeMs !== undefined} · {formatNumber(kPlexMembershipCounterfactualTimeMs, 1)} ms{/if}</span>
      <small>The result holds for the configured candidate edges and costs. Add or review them in Data, then repeat the search.</small>
      <button type="button" on:click={() => dispatch("openData")}>Review candidate edges in Data</button>
    </div>
  {/if}
</section>
