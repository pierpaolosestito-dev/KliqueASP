<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "../graph/formatNumber.ts";
  import { displayNodeResultLabel } from "../graph/nodeResultLabel.ts";
  import { buildGraph2DOptimizationCompletionLabel } from "../graph/graph2DAnalysisOutcome.ts";
  import AnalysisCompletionStatus from "./AnalysisCompletionStatus.svelte";
  import AnalysisErrorMessage from "./AnalysisErrorMessage.svelte";
  import CounterfactualConfigHint from "./CounterfactualConfigHint.svelte";
  import { describeTypedPathCounterfactualBlocker } from "../graph/analysisReadiness";
  import { downloadCsvText } from "../csvExport";
  import { buildTypedPathCounterfactualCsv, buildTypedPathCounterfactualWhyNotCsv, buildTypedPathTemporalCounterfactualCsv, buildTypedPathTemporalNoRouteCsv } from "../graph/structuralCsvExport";
  import ResultListPager from "./ResultListPager.svelte";
  import ProgressiveList from "./ProgressiveList.svelte";
  import ResultActions from "./analysis/ResultActions.svelte";
  import type { TypedPathCounterfactualProposal, TypedPathCounterfactualWhyNot, TypedPathTemporalResult, TypedPathTemporalSemantics } from "../graph/structuralTasks";

  export let running = false;
  let searchPending = false;
  $: if (!running && searchPending) searchPending = false;
  export let enabled = false;
  export let requirementReasons: string[] = [];
  export let candidateCount = 0;
  export let excludedCandidateCount = 0;
  export let proposals: TypedPathCounterfactualProposal[] = [];
  export let hasRun = false;
  export let error = "";
  export let timeMs: number | undefined;
  export let edgeTypeSequence: string[] = [];
  export let startNodeId = "";
  export let goalNodeId = "";
  export let selectedGroup = "";
  export let sourceIdByNodeId: Record<string, string> = {};
  export let sourceIdByEdgeId: Record<string, string> = {};
  export let nodeLabelById: Record<string, string> = {};
  export let whyNot: TypedPathCounterfactualWhyNot | undefined;
  export let whyNotError = "";
  export let temporalSemantics: "static" | TypedPathTemporalSemantics = "static";
  export let strictTemporalOrder = false;

  let enumerateAllOptima = false;
  const dispatch = createEventDispatcher();
  const counterfactualPageSize = 25;
  let visibleProposalLimit = counterfactualPageSize;
  let visibleProposalEdgeLimits: Record<number, number> = {};
  let visibleReachableLimits: Record<number, number> = {};
  let previousProposals = proposals;
  let previousWhyNot = whyNot;
  $: if (proposals !== previousProposals) {
    previousProposals = proposals;
    visibleProposalLimit = counterfactualPageSize;
    visibleProposalEdgeLimits = {};
  }
  $: visibleProposals = proposals.slice(0, visibleProposalLimit);
  $: if (whyNot !== previousWhyNot) {
    previousWhyNot = whyNot;
    visibleReachableLimits = {};
  }
  $: prerequisiteMessage = describeTypedPathCounterfactualBlocker({
    enabled,
    requirementReasons,
    startNodeId,
    goalNodeId,
    edgeTypeSequence
  });
  $: runBlockerDescriptionId = [
    running ? "analysis-in-progress-status" : "",
    requirementReasons.length > 0 ? "typed-path-counterfactual-requirements" : "",
    !enabled && requirementReasons.length === 0 ? "typed-path-counterfactual-config" : "",
    prerequisiteMessage ? "typed-path-counterfactual-readiness" : ""
  ].filter(Boolean).join(" ") || undefined;
  $: completionLabel = hasRun
    ? buildGraph2DOptimizationCompletionLabel({
        optimizationProven: true,
        hasSolution: proposals.length > 0,
        enumerateAllOptima,
        allOptimaEnumerationComplete: hasRun
      })
    : "";

  function nodeLabel(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabelById, sourceIdByNodeId);
  }

  function temporalSemanticsLabel(semantics: TypedPathTemporalSemantics): string {
    return semantics === "coValid"
      ? "a single instant at which all edges are valid"
      : "the order of the edges' validity start times";
  }

  function nodeIdForSourceId(sourceId: string): string {
    return Object.entries(sourceIdByNodeId).find(([, value]) => value === sourceId)?.[0] ?? sourceId;
  }

  function showMoreProposalEdges(proposalIndex: number) {
    visibleProposalEdgeLimits = {
      ...visibleProposalEdgeLimits,
      [proposalIndex]: (visibleProposalEdgeLimits[proposalIndex] ?? counterfactualPageSize) + counterfactualPageSize
    };
  }

  function showMoreReachableNodes(step: number) {
    visibleReachableLimits = {
      ...visibleReachableLimits,
      [step]: (visibleReachableLimits[step] ?? counterfactualPageSize) + counterfactualPageSize
    };
  }

  /** Proposal shown in the 2D view; its export actions appear once it is highlighted. */
  let highlightedProposal: TypedPathCounterfactualProposal | null = null;
  $: if (highlightedProposal && !proposals.includes(highlightedProposal)) highlightedProposal = null;

  function highlightProposal(proposal: TypedPathCounterfactualProposal) {
    highlightedProposal = proposal;
    dispatch("highlight", proposal.path.nodeIds);
    dispatch("highlightCounterfactual", {
      proposal,
      nodeIds: proposal.path.nodeIds,
      title: "Counterfactual typed path",
      completionLabel
    });
  }

  function requestRun() {
    if (running || !enabled || requirementReasons.length > 0 || prerequisiteMessage) return;
    searchPending = true;
    dispatch("run", {
      startNodeId,
      goalNodeId,
      edgeTypeSequence: [...edgeTypeSequence],
      group: selectedGroup,
      enumerateAllOptima,
      temporalSemantics,
      strictTemporalOrder
    });
  }

  function exportProposals() {
    if (!hasRun) return;
    if (temporalSemantics === "static") {
      const csv = buildTypedPathCounterfactualCsv({
        proposals,
        edgeTypeSequence,
        selectedGroup,
        sourceIdByNodeId,
        sourceIdByEdgeId
      });
      downloadCsvText("typed_path_counterfactuals.csv", csv);
      return;
    }
    const temporalProposals = proposals.flatMap((proposal) =>
      "temporalSemantics" in proposal.path ? [{ ...proposal, path: proposal.path as TypedPathTemporalResult }] : []
    );
    const csv = buildTypedPathTemporalCounterfactualCsv({
      proposals: temporalProposals,
      edgeTypeSequence,
      selectedGroup,
      sourceIdByNodeId,
      sourceIdByEdgeId
    });
    downloadCsvText("typed_path_temporal_counterfactuals.csv", csv);
  }

  function exportWhyNot() {
    if (!whyNot) return;
    if ("temporalSemantics" in whyNot) {
      const csv = buildTypedPathTemporalNoRouteCsv({
        certificate: whyNot,
        candidateEdgeIds: whyNot.candidateEdgeIds,
        startNodeId,
        goalNodeId,
        selectedGroup,
        sourceIdByNodeId,
        sourceIdByEdgeId
      });
      downloadCsvText("typed_path_temporal_counterfactual_why_not.csv", csv);
      return;
    }
    const csv = buildTypedPathCounterfactualWhyNotCsv({
      certificate: whyNot,
      startNodeId,
      goalNodeId,
      selectedGroup,
      sourceIdByNodeId
    });
    downloadCsvText("typed_path_counterfactual_why_not.csv", csv);
  }
</script>

<section class="typed-path-counterfactual">
  <strong>Counterfactual path completion</strong>
  <p>Finds the minimum-cost combination of declared candidate edges that enables the path between the terminals, respecting sequence and direction. Candidates are hypothetical: the observed graph is left unchanged.</p>
  {#if requirementReasons.length > 0}
    <div id="typed-path-counterfactual-requirements" class="requirement-reasons" role="status" aria-live="polite">
      <ProgressiveList items={requirementReasons} label="path prerequisites" let:item>
        <div>{item}</div>
      </ProgressiveList>
    </div>
    <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Open Data and mapping</button>
  {:else if !enabled}
    <CounterfactualConfigHint
      descriptionId="typed-path-counterfactual-config"
      description="Add candidate edges and positive costs in the graph configuration to enable this search."
      on:openData={() => dispatch("openData")}
    />
  {:else}
    <small>Configured candidates: {candidateCount}. {temporalSemantics === "static"
      ? "In static mode, candidates must omit validity; costs and types are those declared in the configuration."
      : "Candidate validity intervals are required and take part in the temporal constraint; cost and type are those declared in the configuration."}</small>
  {/if}
  {#if prerequisiteMessage}
    <small id="typed-path-counterfactual-readiness" class="readiness-message" role="status" aria-live="polite">{prerequisiteMessage}</small>
  {/if}
  <label class="checkbox-label">
    <span>Proposals</span>
    <span><input type="checkbox" bind:checked={enumerateAllOptima} on:change={() => dispatch("criteriaChange")} aria-describedby={running ? "typed-path-counterfactual-enumeration-help analysis-in-progress-status" : "typed-path-counterfactual-enumeration-help"} disabled={running} />All minimum proposals</span>
  </label>
  <small id="typed-path-counterfactual-enumeration-help">By default a single minimum proposal is shown; turn on the option to list all minimum-cost ties.</small>
  <button type="button" aria-describedby={runBlockerDescriptionId} disabled={running || !enabled || requirementReasons.length > 0 || Boolean(prerequisiteMessage)} on:click={requestRun}>
    {running && searchPending ? "Search in progress…" : "Compute minimum additions"}
  </button>
{#if error}<AnalysisErrorMessage message={error} />{/if}
  {#if hasRun}
    <AnalysisCompletionStatus label={completionLabel} />
    {#if timeMs !== undefined}<small>Computation time: {formatNumber(timeMs, 1)} ms.</small>{/if}
    {#if excludedCandidateCount > 0}<small>{excludedCandidateCount} candidates excluded because they are outside the filtered graph or group, irrelevant to the sequence, or already observed with the same type and direction.</small>{/if}
    {#if proposals.length === 0}
      <p>No combination of the authorized candidate edges realizes the required sequence.</p>
      {#if whyNot}
        <div class="why-not" aria-label="Typed path prefix diagnosis">
          {#if "temporalSemantics" in whyNot}
            <strong>Temporal diagnosis in the maximal declared graph</strong>
            <p>
              Examines {whyNot.candidateEdgeIds.length} candidate edges and the observed ones. Temporal semantics: {temporalSemanticsLabel(whyNot.temporalSemantics)}.
              {#if whyNot.goalReachableAsWalk}
                The goal is reachable only by repeating nodes; no simple path exists ({whyNot.repeatedNodeIds.length} nodes revisited).
              {:else if whyNot.firstBlockedStep !== undefined}
                Stops after {whyNot.maximumPrefixLength} steps: type {edgeTypeSequence[whyNot.firstBlockedStep - 1] ?? "unavailable"} at step {whyNot.firstBlockedStep} does not respect intervals and order.
              {/if}
            </p>
            {#if whyNot.goalReachableAsWalk && whyNot.repeatedNodeIds.length > 0}
              <div class="path-sequence">
                <strong>Revisited nodes in the path · {whyNot.repeatedNodeIds.length}</strong>
                <ProgressiveList items={whyNot.repeatedNodeIds} resetKey={whyNot} label="revisited nodes" let:item>
                  <span>{nodeLabel(item)}</span>
                </ProgressiveList>
              </div>
            {/if}
            {#if whyNot.commonTimeValue !== undefined}<small>Common instant: {whyNot.commonTimeValue}.</small>{/if}
            {#if whyNot.startTimeValuesByStep}
              <div class="path-sequence">
                <small>Start times per step · {whyNot.startTimeValuesByStep.length}</small>
                <ProgressiveList items={whyNot.startTimeValuesByStep} resetKey={whyNot} label="start times" let:item let:index>
                  <span>{index + 1}. {item}</span>
                </ProgressiveList>
              </div>
            {/if}
            <details class="candidate-records">
              <summary>Included candidates · {whyNot.candidateEdgeIds.length}</summary>
              <ProgressiveList items={whyNot.candidateEdgeIds} resetKey={whyNot} label="candidate edges" let:item>
                <code>{item}</code>
              </ProgressiveList>
            </details>
            <div class="proposal-heading">
              <span>Maximum reachable prefix · {whyNot.maximumPrefixLength} steps · {whyNot.walk.nodeIds.length} nodes</span>
              <button type="button" on:click={() => dispatch("highlight", whyNot.walk.nodeIds)}>Highlight</button>
            </div>
            <ProgressiveList items={whyNot.walk.nodeIds} resetKey={whyNot} label="prefix nodes" let:item let:index>
              <span>{index + 1}. {nodeLabel(item)}</span>
            </ProgressiveList>
          {:else}
            <strong>Diagnosis in the maximal declared graph</strong>
            <p>
              Maximal graph: {whyNot.candidateEdgeIds.length} candidate edges plus the observed edges.
              {#if whyNot.firstEmptyStep !== undefined}
                No node is reachable after step {whyNot.firstEmptyStep} (type {edgeTypeSequence[whyNot.firstEmptyStep - 1] ?? "unavailable"}).
              {:else if whyNot.goalReachableAsWalk}
                The goal is reachable only by repeating nodes; no simple path exists.
              {:else}
                The full sequence does not reach the goal, but some intermediate prefixes are possible.
              {/if}
            </p>
            <details class="candidate-records">
              <summary>Included candidates · {whyNot.candidateEdgeIds.length}</summary>
              <ProgressiveList items={whyNot.candidateEdgeIds} resetKey={whyNot} label="candidate edges" let:item>
                <code>{item}</code>
              </ProgressiveList>
            </details>
            <ol class="prefix-list">
              {#each whyNot.reachableByStep as layer}
                {@const visibleLayerNodeIds = layer.nodeIds.slice(0, visibleReachableLimits[layer.step] ?? counterfactualPageSize)}
                <li>
                  <div class="proposal-heading">
                    <span>Prefix {layer.step}{layer.step > 0 ? `: ${edgeTypeSequence[layer.step - 1] ?? ""}` : ": initial node"}: {layer.nodeIds.length} nodes</span>
                    <button type="button" aria-describedby={layer.nodeIds.length === 0 ? `typed-path-prefix-nodes-${layer.step}` : undefined} disabled={layer.nodeIds.length === 0} on:click={() => dispatch("highlight", layer.nodeIds)}>Highlight</button>
                  </div>
                  <span id={`typed-path-prefix-nodes-${layer.step}`}>{layer.nodeIds.length > 0 ? visibleLayerNodeIds.map(nodeLabel).join(", ") : "No node reachable in this prefix."}{layer.nodeIds.length > visibleLayerNodeIds.length ? ` · +${layer.nodeIds.length - visibleLayerNodeIds.length} more nodes` : ""}</span>
                  <ResultListPager
                    total={layer.nodeIds.length}
                    visible={visibleLayerNodeIds.length}
                    pageSize={counterfactualPageSize}
                    label="reachable nodes"
                    showMore={() => showMoreReachableNodes(layer.step)}
                  />
                </li>
              {/each}
            </ol>
          {/if}
          <button type="button" class="csv-button" aria-label="Download the typed path diagnosis as CSV" on:click={exportWhyNot}>CSV</button>
        </div>
      {:else if whyNotError}
        <AnalysisErrorMessage message={whyNotError} />
      {/if}
      <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Review candidate edges in Data</button>
    {:else}
      <ol class="proposal-list">
        {#each visibleProposals as proposal, index}
          {@const visibleAddedEdges = proposal.addedEdges.slice(0, visibleProposalEdgeLimits[index] ?? counterfactualPageSize)}
          <li>
            <div class="proposal-heading">
              <strong>Proposal {index + 1} · total cost {proposal.totalCost}</strong>
              <button type="button" aria-pressed={highlightedProposal === proposal} aria-label={`Highlight proposal ${index + 1}`} on:click={() => highlightProposal(proposal)}>Highlight</button>
            </div>
            {#if highlightedProposal === proposal}
              <ResultActions resultName={`proposal ${index + 1}`} on:export2D>
                <button type="button" aria-label="Download the typed path proposals as CSV" on:click={exportProposals}>CSV</button>
              </ResultActions>
            {/if}
            <div class="path-sequence">
              <strong>Path · {proposal.path.nodeIds.length} nodes</strong>
              <ProgressiveList items={proposal.path.nodeIds} resetKey={proposal} label="path nodes" let:item let:index>
                <span>{index + 1}. {nodeLabel(item)}</span>
              </ProgressiveList>
            </div>
            {#if "temporalSemantics" in proposal.path && proposal.path.temporalSemantics === "coValid"}
              <small>First common instant: {proposal.path.commonTimeValue}</small>
            {:else if "temporalSemantics" in proposal.path && proposal.path.temporalSemantics === "orderedByStart"}
              <div class="path-sequence">
                <small>Validity start times per step · {proposal.path.startTimeValuesByStep?.length ?? 0}{strictTemporalOrder ? " · strict order" : " · non-strict order"}</small>
                {#if proposal.path.startTimeValuesByStep}
                  <ProgressiveList items={proposal.path.startTimeValuesByStep} resetKey={proposal} label="start times" let:item let:index>
                    <span>{index + 1}. {item}</span>
                  </ProgressiveList>
                {:else}
                  <span>Unavailable</span>
                {/if}
              </div>
            {/if}
            <ul>
              {#each visibleAddedEdges as edge}
                <li><strong>{edge.id}</strong>: {nodeLabel(nodeIdForSourceId(edge.sourceNodeId))} → {nodeLabel(nodeIdForSourceId(edge.targetNodeId))} · {edge.edgeType} · cost {edge.cost}</li>
              {/each}
            </ul>
            <ResultListPager
              total={proposal.addedEdges.length}
              visible={visibleAddedEdges.length}
              pageSize={counterfactualPageSize}
              label="proposed edges"
              showMore={() => showMoreProposalEdges(index)}
            />
          </li>
        {/each}
        <ResultListPager
          total={proposals.length}
          visible={visibleProposals.length}
          pageSize={counterfactualPageSize}
          label="minimum proposals"
          showMore={() => visibleProposalLimit += counterfactualPageSize}
        />
      </ol>
      <small>{enumerateAllOptima ? "All feasible minimum-cost combinations are shown." : "One minimum combination is shown; other combinations of the same cost may exist."}</small>
    {/if}
    {#if proposals.length > 0}
      <button type="button" class="csv-button" aria-label="Download the typed path proposals as CSV" on:click={exportProposals}>CSV</button>
    {/if}
  {/if}
</section>

<style>
  .typed-path-counterfactual { display: grid; gap: 0.55rem; margin-top: 0.8rem; padding: 0.75rem; border: 1px solid var(--kq-border); border-radius: var(--kq-radius-md); font-family: var(--kq-font); }
  .typed-path-counterfactual p, .typed-path-counterfactual small { margin: 0; }
  .proposal-list, .proposal-list ul { margin: 0; padding-left: 1.25rem; }
  .proposal-list > li { margin-top: 0.5rem; }
  .why-not { display: grid; gap: 0.4rem; }
  .path-sequence { display: grid; gap: 0.3rem; min-width: 0; }
  .candidate-records summary { width: fit-content; cursor: pointer; font-weight: 600; }
  .candidate-records code { overflow-wrap: anywhere; }
  .prefix-list { margin: 0; padding-left: 1.25rem; }
  .prefix-list > li { margin-top: 0.25rem; }
  .proposal-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .readiness-action, .csv-button { justify-self: start; color: var(--kq-accent); }
  .requirement-reasons { display: grid; gap: 3px; max-height: 140px; overflow: auto; overflow-wrap: anywhere; }
</style>
