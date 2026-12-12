<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import type { GraphViewFilterSnapshot } from "../../graph/graphViewFilters.ts";
  import { formatNumber } from "../../graph/formatNumber.ts";
  import { displayNodeResultLabel } from "../../graph/nodeResultLabel.ts";
  import { downloadCsvText } from "../../csvExport";
  import { buildProvenanceScenarioDominatingSetInfeasibilityCsv } from "../../graph/structuralCsvExport.ts";
  import {
    buildProvenanceScenarioComponentsCsv,
    buildProvenanceScenarioDominatingSetCsv,
    buildProvenanceScenarioKCoreCsv,
    buildProvenanceScenarioKPlexCsv,
    type ProvenanceScenarioComponentComparison,
    type ProvenanceScenarioComponentTask,
    type ProvenanceScenarioDominatingSetComparison,
    type ProvenanceScenarioKCoreComparison,
    type ProvenanceScenarioKPlexComparison
  } from "../../graph/provenanceScenarioAnalysis";
  import type { DirectedKCoreMode, StructuralTask } from "../../graph/structuralTasks";
  import AnalysisErrorMessage from "../AnalysisErrorMessage.svelte";
  import GraphFilterSummary from "../GraphFilterSummary.svelte";
  import ProgressiveList from "../ProgressiveList.svelte";
  import ResultListPager from "../ResultListPager.svelte";
  import SearchableNodeSelect from "../SearchableNodeSelect.svelte";
  import StatTiles from "../charts/StatTiles.svelte";

  export let task: StructuralTask = "kCore";
  export let running = false;
  export let parameter: number | string = 2;
  export let directedGraph = false;
  export let kCoreMode: DirectedKCoreMode | "" = "";
  /** Candidate group as used by the main analysis ("" when the task ignores it). */
  export let group = "";
  export let selectedTargetGroup = "";
  export let enumerateAllOptima = false;
  export let taskRequirementsAvailable = true;
  export let invalidParameter = false;
  export let invalidKCoreMode = false;
  export let connectedComponentsAvailable = false;
  export let weakComponentsAvailable = false;
  export let strongComponentsAvailable = false;
  export let descriptionIds: string | undefined = undefined;
  export let nodeLabelById: Record<string, string> = {};
  export let sourceIdByNodeId: Record<string, string> = {};
  export let provenanceScenarioCount = 0;
  export let componentScenarioNodes: Array<{ id: string; label: string }> = [];
  export let componentScenarioTargetNodeId = "";
  export let provenanceKCoreComparison: ProvenanceScenarioKCoreComparison | null = null;
  export let provenanceKCoreComparisonRunning = false;
  export let provenanceKCoreComparisonProgress = "";
  export let provenanceKCoreComparisonError = "";
  export let provenanceKCoreSelectedGroup = "";
  export let provenanceKCoreConfidenceThreshold: number | null = null;
  export let provenanceKCoreTimelineWindow = "";
  export let provenanceKCoreViewFilters: GraphViewFilterSnapshot = { types: [], groups: [] };
  export let provenanceKPlexComparison: ProvenanceScenarioKPlexComparison | null = null;
  export let provenanceKPlexComparisonRunning = false;
  export let provenanceKPlexComparisonProgress = "";
  export let provenanceKPlexComparisonError = "";
  export let provenanceKPlexSelectedGroup = "";
  export let provenanceKPlexConfidenceThreshold: number | null = null;
  export let provenanceKPlexTimelineWindow = "";
  export let provenanceKPlexViewFilters: GraphViewFilterSnapshot = { types: [], groups: [] };
  export let provenanceComponentComparison: ProvenanceScenarioComponentComparison | null = null;
  export let provenanceComponentComparisonRunning = false;
  export let provenanceComponentComparisonProgress = "";
  export let provenanceComponentComparisonError = "";
  export let provenanceComponentSelectedGroup = "";
  export let provenanceComponentConfidenceThreshold: number | null = null;
  export let provenanceComponentTimelineWindow = "";
  export let provenanceComponentViewFilters: GraphViewFilterSnapshot = { types: [], groups: [] };
  export let provenanceDominatingSetComparison: ProvenanceScenarioDominatingSetComparison | null = null;
  export let provenanceDominatingSetComparisonRunning = false;
  export let provenanceDominatingSetComparisonProgress = "";
  export let provenanceDominatingSetComparisonError = "";
  export let provenanceDominatingSetCandidateGroup = "";
  export let provenanceDominatingSetTargetGroup = "";
  export let provenanceDominatingSetConfidenceThreshold: number | null = null;
  export let provenanceDominatingSetTimelineWindow = "";
  export let provenanceDominatingSetViewFilters: GraphViewFilterSnapshot = { types: [], groups: [] };
  export let provenanceDominatingSetScenarioWhyNot: {
    scenarioId: string;
    scenarioLabel: string;
    scenarioSources: string[];
    uncoverableTargetNodeIds: string[];
    candidateGroup: string;
    targetGroup: string;
    confidenceThreshold: number | null;
    timelineWindow: string;
    viewFilters: GraphViewFilterSnapshot;
  } | null = null;

  const dispatch = createEventDispatcher();
  const certificatePageSize = 50;
  const scenarioSummaryPageSize = 20;
  const scenarioMembershipPageSize = 100;
  let pendingScenarioComparison: "kCore" | "kPlex" | "components" | "dominatingSet" | null = null;
  let visibleKCoreScenarioLimit = scenarioSummaryPageSize;
  let visibleKPlexScenarioLimit = scenarioSummaryPageSize;
  let visibleComponentScenarioLimit = scenarioSummaryPageSize;
  let visibleDominatingScenarioLimit = scenarioSummaryPageSize;
  let visibleKCoreMembershipLimit = scenarioMembershipPageSize;
  let visibleKPlexMembershipLimit = scenarioMembershipPageSize;
  let visibleComponentMembershipLimit = scenarioMembershipPageSize;
  let visibleDominatingMembershipLimit = scenarioMembershipPageSize;
  let visibleScenarioUncoverableTargetLimit = certificatePageSize;
  let previousKCoreComparison = provenanceKCoreComparison;
  let previousKPlexComparison = provenanceKPlexComparison;
  let previousComponentComparison = provenanceComponentComparison;
  let previousDominatingComparison = provenanceDominatingSetComparison;
  let previousScenarioWhyNot = provenanceDominatingSetScenarioWhyNot;

  $: if (!running && pendingScenarioComparison !== null) pendingScenarioComparison = null;
  $: componentTask = task === "components" || task === "weakComponents" || task === "strongComponents";
  $: if (componentScenarioTargetNodeId &&
    !componentScenarioNodes.some((node) => node.id === componentScenarioTargetNodeId)) {
    componentScenarioTargetNodeId = "";
  }
  $: componentScenarioSearchOptions = componentScenarioNodes.map((node) => ({ value: node.id, label: `${node.label} · ${node.id}` }));
  $: if (provenanceKCoreComparison !== previousKCoreComparison) {
    previousKCoreComparison = provenanceKCoreComparison;
    visibleKCoreScenarioLimit = scenarioSummaryPageSize;
    visibleKCoreMembershipLimit = scenarioMembershipPageSize;
  }
  $: if (provenanceKPlexComparison !== previousKPlexComparison) {
    previousKPlexComparison = provenanceKPlexComparison;
    visibleKPlexScenarioLimit = scenarioSummaryPageSize;
    visibleKPlexMembershipLimit = scenarioMembershipPageSize;
  }
  $: if (provenanceComponentComparison !== previousComponentComparison) {
    previousComponentComparison = provenanceComponentComparison;
    visibleComponentScenarioLimit = scenarioSummaryPageSize;
    visibleComponentMembershipLimit = scenarioMembershipPageSize;
  }
  $: if (provenanceDominatingSetComparison !== previousDominatingComparison) {
    previousDominatingComparison = provenanceDominatingSetComparison;
    visibleDominatingScenarioLimit = scenarioSummaryPageSize;
    visibleDominatingMembershipLimit = scenarioMembershipPageSize;
  }
  $: if (provenanceDominatingSetScenarioWhyNot !== previousScenarioWhyNot) {
    previousScenarioWhyNot = provenanceDominatingSetScenarioWhyNot;
    visibleScenarioUncoverableTargetLimit = certificatePageSize;
  }
  $: visibleProvenanceKCoreScenarios = provenanceKCoreComparison?.scenarios.slice(0, visibleKCoreScenarioLimit) ?? [];
  $: visibleProvenanceKPlexScenarios = provenanceKPlexComparison?.scenarios.slice(0, visibleKPlexScenarioLimit) ?? [];
  $: visibleProvenanceComponentScenarios = provenanceComponentComparison?.scenarios.slice(0, visibleComponentScenarioLimit) ?? [];
  $: visibleProvenanceDominatingScenarios = provenanceDominatingSetComparison?.scenarios.slice(0, visibleDominatingScenarioLimit) ?? [];
  $: visibleProvenanceKCoreMemberships = provenanceKCoreComparison?.memberships.slice(0, visibleKCoreMembershipLimit) ?? [];
  $: visibleProvenanceKPlexMemberships = provenanceKPlexComparison?.memberships.slice(0, visibleKPlexMembershipLimit) ?? [];
  $: visibleProvenanceComponentMemberships = provenanceComponentComparison?.memberships.slice(0, visibleComponentMembershipLimit) ?? [];
  $: visibleProvenanceDominatingMemberships = provenanceDominatingSetComparison?.memberships.slice(0, visibleDominatingMembershipLimit) ?? [];
  $: visibleScenarioUncoverableTargetIds = provenanceDominatingSetScenarioWhyNot?.uncoverableTargetNodeIds
    .slice(0, visibleScenarioUncoverableTargetLimit) ?? [];
  $: provenanceKCoreBraveOnlyCount = provenanceKCoreComparison?.memberships.filter(
    (membership) => membership.scenarioSupportCount > 0 && !membership.stableAcrossEveryScenario
  ).length ?? 0;
  $: provenanceKCoreNotBraveCount = provenanceKCoreComparison?.memberships.filter(
    (membership) => membership.scenarioSupportCount === 0
  ).length ?? 0;
  $: provenanceKPlexBraveOnlyCount = provenanceKPlexComparison?.memberships.filter(
    (membership) => membership.optimalAnswerSetCount > 0 && !membership.stableAcrossEveryOptimalAnswerSet
  ).length ?? 0;
  $: provenanceKPlexNotBraveCount = provenanceKPlexComparison?.memberships.filter(
    (membership) => membership.optimalAnswerSetCount === 0
  ).length ?? 0;
  $: provenanceDominatingSetBraveOnlyCount = provenanceDominatingSetComparison?.memberships.filter(
    (membership) => membership.selectedMinimumSetCount > 0 && !membership.selectedInEveryScenarioMinimumSet
  ).length ?? 0;
  $: provenanceDominatingSetNotBraveCount = provenanceDominatingSetComparison?.memberships.filter(
    (membership) => membership.selectedMinimumSetCount === 0
  ).length ?? 0;
  $: provenanceComponentBraveOnlyCount = provenanceComponentComparison?.memberships.filter(
    (membership) => membership.sameComponentScenarioCount > 0 && !membership.sameComponentInEveryDeclaredScenario
  ).length ?? 0;
  $: provenanceComponentNotBraveCount = provenanceComponentComparison?.memberships.filter(
    (membership) => membership.sameComponentScenarioCount === 0 && membership.comparableScenarioCount > 0
  ).length ?? 0;
  $: provenanceComponentUndefinedCount = provenanceComponentComparison?.memberships.filter(
    (membership) => membership.comparableScenarioCount === 0
  ).length ?? 0;

  function resultNodeLabel(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabelById, sourceIdByNodeId);
  }

  function count(value: number): string {
    return formatNumber(value, 0);
  }

  function requestScenarioKCoreComparison() {
    pendingScenarioComparison = "kCore";
    dispatch("compareScenarios", {
      k: Number(parameter),
      degreeMode: directedGraph ? kCoreMode : "undirected",
      group
    });
  }

  function requestScenarioKPlexComparison() {
    pendingScenarioComparison = "kPlex";
    dispatch("compareKPlexScenarios", {
      s: Number(parameter),
      group,
      enumerateAllOptima
    });
  }

  function requestScenarioComponentComparison() {
    pendingScenarioComparison = "components";
    dispatch("compareComponentScenarios", {
      task: task as ProvenanceScenarioComponentTask,
      targetNodeId: componentScenarioTargetNodeId,
      group
    });
  }

  function requestScenarioDominatingSetComparison() {
    pendingScenarioComparison = "dominatingSet";
    dispatch("compareDominatingSetScenarios", {
      candidateGroup: group,
      targetGroup: selectedTargetGroup
    });
  }

  function exportScenarioKCoreComparison() {
    if (!provenanceKCoreComparison) return;
    downloadCsvText(
      "kcore_provenance_scenario_stability.csv",
      buildProvenanceScenarioKCoreCsv(
        provenanceKCoreComparison,
        nodeLabelById,
        provenanceKCoreSelectedGroup,
        provenanceKCoreConfidenceThreshold,
        provenanceKCoreTimelineWindow,
        provenanceKCoreViewFilters
      )
    );
  }

  function exportScenarioKPlexComparison() {
    if (!provenanceKPlexComparison) return;
    downloadCsvText(
      "kplex_provenance_scenario_stability.csv",
      buildProvenanceScenarioKPlexCsv(
        provenanceKPlexComparison,
        nodeLabelById,
        provenanceKPlexSelectedGroup,
        provenanceKPlexConfidenceThreshold,
        provenanceKPlexTimelineWindow,
        provenanceKPlexViewFilters
      )
    );
  }

  function exportScenarioComponentComparison() {
    if (!provenanceComponentComparison) return;
    downloadCsvText(
      `${provenanceComponentComparison.task}_provenance_scenario_components.csv`,
      buildProvenanceScenarioComponentsCsv(
        provenanceComponentComparison,
        nodeLabelById,
        provenanceComponentSelectedGroup,
        provenanceComponentConfidenceThreshold,
        provenanceComponentTimelineWindow,
        provenanceComponentViewFilters
      )
    );
  }

  function exportScenarioDominatingSetComparison() {
    if (!provenanceDominatingSetComparison) return;
    downloadCsvText(
      "dominating_set_provenance_scenario_comparison.csv",
      buildProvenanceScenarioDominatingSetCsv(
        provenanceDominatingSetComparison,
        nodeLabelById,
        provenanceDominatingSetConfidenceThreshold,
        provenanceDominatingSetTimelineWindow,
        provenanceDominatingSetViewFilters
      )
    );
  }

  function exportScenarioDominatingSetWhyNot() {
    if (!provenanceDominatingSetScenarioWhyNot) return;
    downloadCsvText(
      "dominating_set_provenance_scenario_why_not.csv",
      buildProvenanceScenarioDominatingSetInfeasibilityCsv({
        ...provenanceDominatingSetScenarioWhyNot,
        sourceIdByNodeId,
        nodeLabels: nodeLabelById
      })
    );
  }
</script>

<section class="go-further-item scenario-comparison-block" aria-labelledby="structural-scenario-comparison-title">
  <h5 id="structural-scenario-comparison-title">Compare across scenarios</h5>
  {#if provenanceScenarioCount < 2}
    <small class="field-note scenario-readiness-note">{provenanceScenarioCount === 0
      ? "Define at least two provenance scenarios to compare this analysis."
      : "To compare this analysis, declare at least a second provenance scenario."}</small>
    <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Configure scenarios</button>
  {:else if task === "kCore"}
    <p>Runs the same k-core on every declared scenario, with the current group, filters, time window and confidence threshold.</p>
    <button
      type="button"
      class="run scenario-run"
      class:running={pendingScenarioComparison === "kCore"}
      on:click={requestScenarioKCoreComparison}
      aria-describedby={descriptionIds}
      disabled={running || !taskRequirementsAvailable || invalidParameter || invalidKCoreMode}
    >
      {pendingScenarioComparison === "kCore" ? "Comparison in progress…" : "Compare the k-core across all scenarios"}
    </button>
  {:else if task === "kPlex"}
    <p>Compares the maximum-cardinality s-plexes in each scenario, with the same parameters.</p>
    {#if !enumerateAllOptima}
      <small id="kplex-scenario-optima-readiness" class="field-note scenario-readiness-note">Turn on “All optima” to enable the comparison.</small>
    {/if}
    <button
      type="button"
      class="run scenario-run"
      class:running={pendingScenarioComparison === "kPlex"}
      on:click={requestScenarioKPlexComparison}
      aria-describedby={descriptionIds}
      disabled={running || !taskRequirementsAvailable || invalidParameter || !enumerateAllOptima}
    >
      {pendingScenarioComparison === "kPlex" ? "Comparison in progress…" : "Compare the maximum s-plexes across all scenarios"}
    </button>
  {:else if componentTask}
    <p>Recomputes the components on every scenario and follows the component of a reference node.</p>
    <label>
      Reference node for the comparison
      <SearchableNodeSelect
        id="component-scenario-reference-node"
        bind:value={componentScenarioTargetNodeId}
        options={componentScenarioSearchOptions}
        ariaLabel="Search for the reference node for the comparison"
        placeholder="Search for a reference node…"
        disabled={running}
        required
      />
    </label>
    {#if !componentScenarioTargetNodeId}
      <small id="component-scenario-reference-readiness" class="field-note scenario-readiness-note">Choose the reference node to enable the component comparison.</small>
    {/if}
    <button
      type="button"
      class="run scenario-run"
      class:running={pendingScenarioComparison === "components"}
      on:click={requestScenarioComponentComparison}
      aria-describedby={descriptionIds}
      disabled={running || !taskRequirementsAvailable || !componentScenarioTargetNodeId ||
        (task === "components" && !connectedComponentsAvailable) ||
        (task === "weakComponents" && !weakComponentsAvailable) ||
        (task === "strongComponents" && !strongComponentsAvailable)}
    >
      {pendingScenarioComparison === "components" ? "Comparison in progress…" : "Compare the node's component across all scenarios"}
    </button>
  {:else if task === "dominatingSet"}
    <p>Compares the minimum dominating sets across all scenarios, with the same parameters.</p>
    {#if !enumerateAllOptima}
      <small id="dominating-set-scenario-optima-readiness" class="field-note scenario-readiness-note">Turn on “All optima” to enable the comparison.</small>
    {/if}
    <button
      type="button"
      class="run scenario-run"
      class:running={pendingScenarioComparison === "dominatingSet"}
      on:click={requestScenarioDominatingSetComparison}
      aria-describedby={descriptionIds}
      disabled={running || !taskRequirementsAvailable || !enumerateAllOptima}
    >
      {pendingScenarioComparison === "dominatingSet" ? "Comparison in progress…" : "Compare the minimum coverings across all scenarios"}
    </button>
  {/if}

  {#if task === "kCore"}
    {#if provenanceKCoreComparisonRunning}
      <div class="scenario-status" role="status">{provenanceKCoreComparisonProgress || "Computing the k-core across the declared scenarios…"}</div>
    {/if}
    {#if provenanceKCoreComparisonError}
      <AnalysisErrorMessage message={provenanceKCoreComparisonError} />
    {/if}
    {#if provenanceKCoreComparison}
      {@const exhaustive = provenanceKCoreComparison.worldAssumption === "finite-exhaustive-worlds"}
      <section class="scenario-comparison" aria-label="Stability of the k-core across provenance scenarios">
        <StatTiles
          ariaLabel="k-core stability across scenarios"
          items={[
            { label: exhaustive ? "Present in all k-cores" : "Present in all scenarios", value: count(provenanceKCoreComparison.stableNodeIds.length), emphasis: true },
            { label: exhaustive ? "Present in only some" : "Present but not universal", value: count(provenanceKCoreBraveOnlyCount) },
            { label: exhaustive ? "Candidates never present" : "Candidates never selected", value: count(provenanceKCoreNotBraveCount) }
          ]}
        />
        <div class="scenario-summary" role="status">
          {provenanceKCoreComparison.scenarioCount} scenarios · k={provenanceKCoreComparison.k}
          {#if provenanceKCoreComparison.degreeMode !== "undirected"}
            · {provenanceKCoreComparison.degreeMode === "in" ? "in-degree" : provenanceKCoreComparison.degreeMode === "out" ? "out-degree" : "mutual neighbors"}
          {/if}
        </div>
        <div class="scenario-list">
          {#each visibleProvenanceKCoreScenarios as scenario (scenario.scenarioId)}
            <div class="scenario-row">
              <strong>{scenario.scenarioLabel}</strong>
              <span>{scenario.nodesCount} nodes in the filtered graph · {scenario.candidateNodeCount} candidates · {scenario.linksCount} edges · core {scenario.coreSize}</span>
              <small>{formatNumber(scenario.timeMs, 1)} ms</small>
            </div>
          {/each}
        </div>
        <ResultListPager
          total={provenanceKCoreComparison.scenarios.length}
          visible={visibleProvenanceKCoreScenarios.length}
          pageSize={scenarioSummaryPageSize}
          label="k-core scenarios"
          showMore={() => visibleKCoreScenarioLimit += scenarioSummaryPageSize}
        />
        <small class="scenario-semantics">
          Group: {provenanceKCoreSelectedGroup || "all"} · minimum confidence: {provenanceKCoreConfidenceThreshold ?? "inactive"}
          {#if provenanceKCoreTimelineWindow} · time window: {provenanceKCoreTimelineWindow}{/if}
        </small>
        <GraphFilterSummary types={provenanceKCoreViewFilters.types} groups={provenanceKCoreViewFilters.groups} degreeFilters={provenanceKCoreViewFilters.degreeFilters} />
        <div class="scenario-membership-heading">
          <strong>Nodes in k-cores</strong>
          <button type="button" class="csv-button" aria-label="Download the k-core scenario comparison as CSV" on:click={exportScenarioKCoreComparison}>CSV</button>
        </div>
        {#if provenanceKCoreComparison.memberships.length === 0}
          <p class="empty">No node appears in a scenario's k-core.</p>
          <small class="empty-next-step">If you expected it, reduce k or review the group, filters, and time window, then repeat the comparison.</small>
        {:else}
          <ul class="scenario-memberships">
            {#each visibleProvenanceKCoreMemberships as membership (membership.nodeId)}
              <li>
                <button type="button" class:stable={membership.stableAcrossEveryScenario} on:click={() => dispatch("highlightScenarioMembership", { kind: "kCore", nodeId: membership.nodeId })}>
                  <span>{resultNodeLabel(membership.nodeId)}</span>
                  <small>ID: {membership.nodeId}</small>
                  <span>Candidate in {membership.candidateScenarioSupportCount}/{provenanceKCoreComparison.scenarioCount} scenarios · in the k-core in {membership.scenarioSupportCount}/{provenanceKCoreComparison.scenarioCount}</span>
                  <strong>{exhaustive
                    ? membership.stableAcrossEveryScenario
                      ? "Present in all scenario k-cores"
                      : membership.scenarioSupportCount === 0
                        ? "Candidate but never present in a k-core"
                        : "Present in at least one k-core, but not in all"
                    : membership.stableAcrossEveryScenario
                      ? "Present in all scenarios"
                      : membership.scenarioSupportCount === 0
                        ? "Never selected in the k-core"
                        : membership.stableAcrossEveryEligibleScenario
                          ? "Present whenever eligible"
                          : "Present only in some scenarios"}</strong>
                </button>
              </li>
            {/each}
          </ul>
          <ResultListPager
            total={provenanceKCoreComparison.memberships.length}
            visible={visibleProvenanceKCoreMemberships.length}
            pageSize={scenarioMembershipPageSize}
            label="nodes"
            showMore={() => visibleKCoreMembershipLimit += scenarioMembershipPageSize}
          />
        {/if}
      </section>
    {/if}
  {:else if task === "kPlex"}
    {#if provenanceKPlexComparisonRunning}
      <div class="scenario-status" role="status">{provenanceKPlexComparisonProgress || "Computing the maximum s-plexes across the declared scenarios…"}</div>
    {/if}
    {#if provenanceKPlexComparisonError}
      <AnalysisErrorMessage message={provenanceKPlexComparisonError} />
    {/if}
    {#if provenanceKPlexComparison}
      {@const exhaustive = provenanceKPlexComparison.worldAssumption === "finite-exhaustive-worlds"}
      <section class="scenario-comparison" aria-label="Stability of the maximum s-plexes across provenance scenarios">
        <StatTiles
          ariaLabel="Maximum s-plex stability across scenarios"
          items={exhaustive
            ? [
              { label: "Present in all maximum s-plexes", value: count(provenanceKPlexComparison.stableNodeIds.length), emphasis: true },
              { label: "Present in some", value: count(provenanceKPlexBraveOnlyCount) },
              { label: "Candidates never selected", value: count(provenanceKPlexNotBraveCount) }
            ]
            : [
              { label: "Present in all maximum s-plexes", value: count(provenanceKPlexComparison.stableNodeIds.length), emphasis: true },
              { label: "Not present in all", value: count(provenanceKPlexComparison.nonUniversalNodeIds.length) }
            ]}
        />
        <div class="scenario-summary" role="status">
          {provenanceKPlexComparison.scenarioCount} scenarios · s={provenanceKPlexComparison.s} ·
          {provenanceKPlexComparison.totalOptimalAnswerSetCount} maximum s-plexes computed
        </div>
        <div class="scenario-list">
          {#each visibleProvenanceKPlexScenarios as scenario (scenario.scenarioId)}
            <div class="scenario-row">
              <strong>{scenario.scenarioLabel}</strong>
              <span>{scenario.nodesCount} visible nodes · {scenario.candidateNodeCount} candidates · {scenario.linksCount} edges · maximum size {scenario.maximumKPlexSize} ({scenario.maximumKPlexCount} tied results)</span>
              <small>{formatNumber(scenario.timeMs, 1)} ms</small>
            </div>
          {/each}
        </div>
        <ResultListPager
          total={provenanceKPlexComparison.scenarios.length}
          visible={visibleProvenanceKPlexScenarios.length}
          pageSize={scenarioSummaryPageSize}
          label="s-plex scenarios"
          showMore={() => visibleKPlexScenarioLimit += scenarioSummaryPageSize}
        />
        <small class="scenario-semantics">
          Group: {provenanceKPlexSelectedGroup || "all"} · minimum confidence: {provenanceKPlexConfidenceThreshold ?? "inactive"}
          {#if provenanceKPlexTimelineWindow} · time window: {provenanceKPlexTimelineWindow}{/if}
        </small>
        <GraphFilterSummary types={provenanceKPlexViewFilters.types} groups={provenanceKPlexViewFilters.groups} degreeFilters={provenanceKPlexViewFilters.degreeFilters} />
        <div class="scenario-membership-heading">
          <strong>Nodes in maximum s-plexes</strong>
          <button type="button" class="csv-button" aria-label="Download the s-plex scenario comparison as CSV" on:click={exportScenarioKPlexComparison}>CSV</button>
        </div>
        {#if provenanceKPlexComparison.memberships.length === 0}
          <p class="empty">No candidate node in the compared scenarios.</p>
          <small class="empty-next-step">If you expected comparable nodes, widen the candidate group or review the filters and threshold s, then repeat the comparison.</small>
        {:else}
          <ul class="scenario-memberships">
            {#each visibleProvenanceKPlexMemberships as membership (membership.nodeId)}
              <li>
                <button
                  type="button"
                  class:stable={membership.stableAcrossEveryOptimalAnswerSet}
                  on:click={() => dispatch("highlightScenarioMembership", { kind: "kPlex", nodeId: membership.nodeId })}
                >
                  <span>{resultNodeLabel(membership.nodeId)}</span>
                  <small>ID: {membership.nodeId}</small>
                  <span>Candidate in {membership.candidateScenarioSupportCount}/{provenanceKPlexComparison.scenarioCount} scenarios · present in {membership.scenarioSupportCount}/{provenanceKPlexComparison.scenarioCount} · in {membership.optimalAnswerSetCount}/{membership.totalOptimalAnswerSetCount} maximum s-plexes computed</span>
                  <strong>{exhaustive
                    ? membership.stableAcrossEveryOptimalAnswerSet
                      ? "Present in all maximum s-plexes of every scenario"
                      : membership.optimalAnswerSetCount === 0
                        ? "Never present in a maximum s-plex"
                        : "Present in at least one maximum s-plex, but not in all"
                    : membership.stableAcrossEveryOptimalAnswerSet
                      ? "Present in all maximum s-plexes"
                      : membership.optimalAnswerSetCount === 0 ? "Never selected in a maximum s-plex" : "Not present in all maximum s-plexes"}</strong>
                </button>
              </li>
            {/each}
          </ul>
          <ResultListPager
            total={provenanceKPlexComparison.memberships.length}
            visible={visibleProvenanceKPlexMemberships.length}
            pageSize={scenarioMembershipPageSize}
            label="nodes"
            showMore={() => visibleKPlexMembershipLimit += scenarioMembershipPageSize}
          />
        {/if}
      </section>
    {/if}
  {:else if componentTask}
    {#if provenanceComponentComparisonRunning}
      <div class="scenario-status" role="status">{provenanceComponentComparisonProgress || "Computing the components across the declared scenarios…"}</div>
    {/if}
    {#if provenanceComponentComparisonError}
      <AnalysisErrorMessage message={provenanceComponentComparisonError} />
    {/if}
    {#if provenanceComponentComparison}
      {@const exhaustive = provenanceComponentComparison.worldAssumption === "finite-exhaustive-worlds"}
      <section class="scenario-comparison" aria-label="Stability of the component across provenance scenarios">
        <div class="scenario-summary" role="status">
          Reference node: <strong>{resultNodeLabel(provenanceComponentComparison.targetNodeId)}</strong> ·
          eligible in <strong>{provenanceComponentComparison.targetEligibleScenarioCount}/{provenanceComponentComparison.scenarioCount}</strong> scenarios
        </div>
        <StatTiles
          ariaLabel="Component stability across scenarios"
          items={exhaustive
            ? [
              { label: "Same component in all scenarios", value: count(provenanceComponentComparison.universallySameComponentNodeIds.length), emphasis: true },
              { label: "In some scenarios", value: count(provenanceComponentBraveOnlyCount) },
              { label: "Never in the same component", value: count(provenanceComponentNotBraveCount) },
              { label: "Undefined", value: count(provenanceComponentUndefinedCount) }
            ]
            : [
              { label: "Same component in all scenarios", value: count(provenanceComponentComparison.universallySameComponentNodeIds.length), emphasis: true },
              { label: "Stable in comparable scenarios only", value: count(provenanceComponentComparison.conditionallySameComponentNodeIds.length) }
            ]}
        />
        <div class="scenario-list">
          {#each visibleProvenanceComponentScenarios as scenario (scenario.scenarioId)}
            <div class="scenario-row">
              <strong>{scenario.scenarioLabel}</strong>
              <span>{scenario.projectedNodeCount} nodes in the filtered graph · {scenario.candidateNodeCount} candidates · {scenario.linksCount} edges · {scenario.componentCount} components</span>
              <span>{scenario.targetEligible ? `Reference node in a component of size ${scenario.targetComponentSize}` : "Reference node not eligible in the filtered graph or group"}</span>
              <small>{formatNumber(scenario.timeMs, 1)} ms</small>
            </div>
          {/each}
        </div>
        <ResultListPager
          total={provenanceComponentComparison.scenarios.length}
          visible={visibleProvenanceComponentScenarios.length}
          pageSize={scenarioSummaryPageSize}
          label="component scenarios"
          showMore={() => visibleComponentScenarioLimit += scenarioSummaryPageSize}
        />
        <small class="scenario-semantics">
          Component type: {provenanceComponentComparison.task === "components" ? "undirected connected" : provenanceComponentComparison.task === "weakComponents" ? "weakly connected" : "strongly connected"} ·
          group: {provenanceComponentSelectedGroup || "all"} · minimum confidence: {provenanceComponentConfidenceThreshold ?? "inactive"}
          {#if provenanceComponentTimelineWindow} · time window: {provenanceComponentTimelineWindow}{/if}
        </small>
        <GraphFilterSummary types={provenanceComponentViewFilters.types} groups={provenanceComponentViewFilters.groups} degreeFilters={provenanceComponentViewFilters.degreeFilters} />
        <div class="scenario-membership-heading">
          <strong>Nodes in the reference component</strong>
          <button type="button" class="csv-button" aria-label="Download the component scenario comparison as CSV" on:click={exportScenarioComponentComparison}>CSV</button>
        </div>
        {#if provenanceComponentComparison.memberships.length === 0}
          <p class="empty">There are no other candidate nodes in the compared scenarios.</p>
          <small class="empty-next-step">If you expected other nodes, review the reference, the candidate group, and the scenario filters, then repeat the comparison.</small>
        {:else}
          <ul class="scenario-memberships">
            {#each visibleProvenanceComponentMemberships as membership (membership.nodeId)}
              <li>
                <button
                  type="button"
                  class:stable={membership.sameComponentInEveryDeclaredScenario}
                  on:click={() => dispatch("highlightScenarioMembership", { kind: "component", nodeId: membership.nodeId })}
                >
                  <span>{resultNodeLabel(membership.nodeId)}</span>
                  <small>ID: {membership.nodeId}</small>
                  <span>In the domain: {membership.candidateScenarioCount}/{provenanceComponentComparison.scenarioCount} · comparable: {membership.comparableScenarioCount}/{provenanceComponentComparison.scenarioCount} · same component: {membership.sameComponentScenarioCount}/{membership.comparableScenarioCount}</span>
                  <strong>{exhaustive
                    ? membership.sameComponentInEveryDeclaredScenario
                      ? "Same component in every scenario"
                      : membership.sameComponentScenarioCount > 0
                        ? "Same component in at least one scenario"
                        : membership.comparableScenarioCount === 0
                          ? "Not comparable: the nodes are not candidates together"
                          : "Never in the same component"
                    : membership.sameComponentInEveryDeclaredScenario
                      ? "Same component in every scenario"
                      : membership.sameComponentInEveryComparableScenario
                        ? "Same component when both are eligible"
                        : membership.comparableScenarioCount === 0
                          ? "No comparable scenario"
                          : membership.sameComponentScenarioCount === 0
                            ? "Never in the same component"
                            : "Variable component"}</strong>
                </button>
                {#if membership.separateComponentScenarioIds.length > 0}
                  <details class="scenario-membership-evidence">
                    <summary>Scenarios with different components · {membership.separateComponentScenarioIds.length}</summary>
                    <ProgressiveList items={membership.separateComponentScenarioIds} resetKey={membership} label="scenarios with different components" let:item>
                      <span>{item}</span>
                    </ProgressiveList>
                  </details>
                {/if}
              </li>
            {/each}
          </ul>
          <ResultListPager
            total={provenanceComponentComparison.memberships.length}
            visible={visibleProvenanceComponentMemberships.length}
            pageSize={scenarioMembershipPageSize}
            label="nodes"
            showMore={() => visibleComponentMembershipLimit += scenarioMembershipPageSize}
          />
        {/if}
      </section>
    {/if}
  {:else if task === "dominatingSet"}
    {#if provenanceDominatingSetComparisonRunning}
      <div class="scenario-status" role="status">{provenanceDominatingSetComparisonProgress || "Computing the minimum coverings across the declared scenarios…"}</div>
    {/if}
    {#if provenanceDominatingSetComparisonError}
      <AnalysisErrorMessage message={provenanceDominatingSetComparisonError} />
    {/if}
    {#if provenanceDominatingSetScenarioWhyNot}
      <section class="dominating-explanation" aria-label="Diagnosis of the covering in the scenario">
        <strong>Target nodes not covered in the scenario: {provenanceDominatingSetScenarioWhyNot.scenarioLabel}</strong>
        <p>No node of the candidate group covers these nodes in the selected scenario, so the comparison is not shown.</p>
        <ul>
          {#each visibleScenarioUncoverableTargetIds as nodeId (nodeId)}
            <li>
              <button type="button" on:click={() => dispatch("highlight", [nodeId])}>
                {resultNodeLabel(nodeId)}
              </button>
            </li>
          {/each}
        </ul>
        <ResultListPager
          total={provenanceDominatingSetScenarioWhyNot.uncoverableTargetNodeIds.length}
          visible={visibleScenarioUncoverableTargetIds.length}
          pageSize={certificatePageSize}
          label="uncovered target nodes"
          showMore={() => visibleScenarioUncoverableTargetLimit += certificatePageSize}
        />
        <small>
          Scenario ID: {provenanceDominatingSetScenarioWhyNot.scenarioId} · declared sources: {provenanceDominatingSetScenarioWhyNot.scenarioSources.length || "none"} · candidates: {provenanceDominatingSetScenarioWhyNot.candidateGroup || "all"} · targets: {provenanceDominatingSetScenarioWhyNot.targetGroup || "all"}
          {#if provenanceDominatingSetScenarioWhyNot.confidenceThreshold !== null} · minimum confidence: {provenanceDominatingSetScenarioWhyNot.confidenceThreshold}{/if}
          {#if provenanceDominatingSetScenarioWhyNot.timelineWindow} · time window: {provenanceDominatingSetScenarioWhyNot.timelineWindow}{/if}
        </small>
        <GraphFilterSummary
          types={provenanceDominatingSetScenarioWhyNot.viewFilters.types}
          groups={provenanceDominatingSetScenarioWhyNot.viewFilters.groups}
          degreeFilters={provenanceDominatingSetScenarioWhyNot.viewFilters.degreeFilters}
        />
        {#if provenanceDominatingSetScenarioWhyNot.scenarioSources.length > 0}
          <details class="scenario-source-evidence">
            <summary>Scenario sources</summary>
            <ProgressiveList items={provenanceDominatingSetScenarioWhyNot.scenarioSources} resetKey={provenanceDominatingSetScenarioWhyNot} label="scenario sources" let:item>
              <span>{item}</span>
            </ProgressiveList>
          </details>
        {/if}
        <button type="button" class="csv-button" aria-label="Download the scenario covering diagnosis as CSV" on:click={exportScenarioDominatingSetWhyNot}>CSV</button>
      </section>
    {/if}
    {#if provenanceDominatingSetComparison}
      {@const exhaustive = provenanceDominatingSetComparison.worldAssumption === "finite-exhaustive-worlds"}
      <section class="scenario-comparison" aria-label="Comparison of minimum coverings across provenance scenarios">
        <StatTiles
          ariaLabel="Minimum covering stability across scenarios"
          items={exhaustive
            ? [
              { label: "Selected in all minimum coverings", value: count(provenanceDominatingSetComparison.universallySelectedNodeIds.length), emphasis: true },
              { label: "In some but not all", value: count(provenanceDominatingSetBraveOnlyCount) },
              { label: "Never selected", value: count(provenanceDominatingSetNotBraveCount) }
            ]
            : [
              { label: "Selected in all minimum coverings of every scenario", value: count(provenanceDominatingSetComparison.universallySelectedNodeIds.length), emphasis: true }
            ]}
        />
        <div class="scenario-summary" role="status">
          Scenarios: <strong>{provenanceDominatingSetComparison.scenarioCount}</strong> ·
          minimum coverings compared: <strong>{provenanceDominatingSetComparison.totalMinimumSetCount}</strong>
        </div>
        <div class="scenario-list">
          {#each visibleProvenanceDominatingScenarios as scenario (scenario.scenarioId)}
            <div class="scenario-row">
              <strong>{scenario.scenarioLabel}</strong>
              <span>{scenario.projectedNodeCount} nodes in the filtered graph · {scenario.candidateNodeCount} candidates · {scenario.targetNodeCount} targets · {scenario.linksCount} edges</span>
              <span>{scenario.targetNodeCount === 0 ? "No target: empty covering" : `Minimum coverings: ${scenario.minimumSetCount} of size ${scenario.minimumSetSize}`}</span>
              <small>{formatNumber(scenario.timeMs, 1)} ms</small>
            </div>
          {/each}
        </div>
        <ResultListPager
          total={provenanceDominatingSetComparison.scenarios.length}
          visible={visibleProvenanceDominatingScenarios.length}
          pageSize={scenarioSummaryPageSize}
          label="covering scenarios"
          showMore={() => visibleDominatingScenarioLimit += scenarioSummaryPageSize}
        />
        <small class="scenario-semantics">
          Candidate group: {provenanceDominatingSetCandidateGroup || "all"} · target group: {provenanceDominatingSetTargetGroup || "all"} · minimum confidence: {provenanceDominatingSetConfidenceThreshold ?? "inactive"}
          {#if provenanceDominatingSetTimelineWindow} · time window: {provenanceDominatingSetTimelineWindow}{/if}
        </small>
        <GraphFilterSummary types={provenanceDominatingSetViewFilters.types} groups={provenanceDominatingSetViewFilters.groups} degreeFilters={provenanceDominatingSetViewFilters.degreeFilters} />
        <div class="scenario-membership-heading">
          <strong>Nodes in the minimum coverings</strong>
          <button type="button" class="csv-button" aria-label="Download the covering scenario comparison as CSV" on:click={exportScenarioDominatingSetComparison}>CSV</button>
        </div>
        {#if provenanceDominatingSetComparison.memberships.length === 0}
          <p class="empty">There are no nodes eligible as candidates in at least one scenario.</p>
          <small class="empty-next-step">Review the candidate group, the target group, and the scenario filters, then repeat the comparison.</small>
        {:else}
          <ul class="scenario-memberships">
            {#each visibleProvenanceDominatingMemberships as membership (membership.nodeId)}
              <li>
                <button
                  type="button"
                  class:stable={membership.selectedInEveryScenarioMinimumSet}
                  on:click={() => dispatch("highlightScenarioMembership", { kind: "dominatingSet", nodeId: membership.nodeId })}
                >
                  <span>{resultNodeLabel(membership.nodeId)}</span>
                  <small>ID: {membership.nodeId}</small>
                  <span>Candidate in {membership.candidateScenarioCount}/{provenanceDominatingSetComparison.scenarioCount} scenarios · selected in {membership.selectedMinimumSetCount}/{membership.totalComparableMinimumSetCount} comparable minimum coverings</span>
                  <strong>{exhaustive
                    ? membership.selectedInEveryScenarioMinimumSet
                      ? "Selected in all minimum coverings of every scenario"
                      : membership.selectedMinimumSetCount === 0
                        ? "Never selected in a minimum covering"
                        : "Selected in at least one minimum covering, but not in all"
                    : membership.selectedInEveryScenarioMinimumSet
                      ? "In every minimum covering of every scenario"
                      : membership.selectedInEveryComparableMinimumSet
                        ? "In every minimum covering when a candidate"
                        : membership.selectedMinimumSetCount === 0
                          ? "Never selected in a minimum covering"
                          : "Selection varies across minimum coverings"}</strong>
                </button>
                {#if membership.optimalScenarioIds.length > 0}
                  <details class="scenario-membership-evidence">
                    <summary>Scenarios with a minimum covering that includes the node · {membership.optimalScenarioIds.length}</summary>
                    <ProgressiveList items={membership.optimalScenarioIds} resetKey={membership} label="scenarios with a minimum covering" let:item>
                      <span>{item}</span>
                    </ProgressiveList>
                  </details>
                {/if}
              </li>
            {/each}
          </ul>
          <ResultListPager
            total={provenanceDominatingSetComparison.memberships.length}
            visible={visibleProvenanceDominatingMemberships.length}
            pageSize={scenarioMembershipPageSize}
            label="nodes"
            showMore={() => visibleDominatingMembershipLimit += scenarioMembershipPageSize}
          />
        {/if}
      </section>
    {/if}
  {/if}
</section>
