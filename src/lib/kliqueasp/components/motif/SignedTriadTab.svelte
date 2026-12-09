<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "../../graph/formatNumber.ts";
  import { displayNodeResultLabel } from "../../graph/nodeResultLabel.ts";
  import ResultListPager from "../ResultListPager.svelte";
  import ProgressiveList from "../ProgressiveList.svelte";
  import SearchableNodeSelect from "../SearchableNodeSelect.svelte";
  import { downloadCsvText } from "../../csvExport";
  import AnalysisErrorMessage from "../AnalysisErrorMessage.svelte";
  import GraphFilterSummary from "../GraphFilterSummary.svelte";
  import ResultStatus from "../analysis/ResultStatus.svelte";
  import ResultActions from "../analysis/ResultActions.svelte";
  import MethodDetails from "../analysis/MethodDetails.svelte";
  import StatTiles from "../charts/StatTiles.svelte";
  import BarList from "../charts/BarList.svelte";
  import SegmentedBar from "../charts/SegmentedBar.svelte";
  import type { GraphJsonScalar } from "../../graph/graphModel";
  import { summarizeSignedTriads, type SignedTriadDyad, type SignedTriadResult } from "../../graph/signedTriadTask";
  import { buildSignedTriadCsv } from "../../graph/signedTriadCsvExport";
  import {
    buildSignedTriadScenarioCsv,
    type SignedTriadScenarioComparison,
    type SignedTriadScenarioMembership,
    type SignedTriadScenarioStability
  } from "../../graph/signedTriadScenarioAnalysis";
  import {
    buildSignedTriadScenarioBalanceItems,
    countSignedTriadsByType,
    groupSignedTriadStability,
    signedTriadSigns,
    signedTriadTypeId,
    type SignedTriadTypeId
  } from "../../graph/signedTriadCharts.ts";
  import { getGraphTaskContract, getTaskEnumerationDescription } from "../../graph/graphTaskContracts";

  export let running = false;
  export let activeAnalysisKind = "";
  /** False when another tab of the panel owns the current graph highlight. */
  export let highlightActive = true;
  export let provenanceScenarioCount = 0;
  export let availableGroups: string[] = [];
  export let graphNodesCount = 0;
  export let graphEdgesCount = 0;
  export let signedTriadAttribute = "";
  export let signedTriadPositiveValues: GraphJsonScalar[] = [];
  export let signedTriadNegativeValues: GraphJsonScalar[] = [];
  export let signedTriadEdgeTypes: string[] = [];
  export let signedTriadRequirementsAvailable = false;
  export let signedTriadRequirementReasons: string[] = [];
  export let signedTriadGroup = "";
  export let signedTriadResults: SignedTriadResult[] = [];
  export let signedTriadHasRun = false;
  export let signedTriadError = "";
  export let signedTriadTimeMs: number | undefined;
  export let signedTriadFocusedKey = "";
  export let signedTriadScenarioComparisonAvailable = false;
  export let signedTriadScenarioComparisonRequirementReason = "";
  export let signedTriadScenarioComparison: SignedTriadScenarioComparison | null = null;
  export let signedTriadScenarioComparisonError = "";
  export let signedTriadScenarioComparisonProgress = "";
  export let signedTriadScenarioComparisonTimeMs: number | undefined;
  export let sourceIdByNodeId: Record<string, string> = {};
  export let nodeLabelById: Record<string, string> = {};

  const dispatch = createEventDispatcher();
  const scenarioDetailPageSize = 20;
  const signedTriadContract = getGraphTaskContract("signedTriads");
  let visibleSignedTriadScenarioSummaryLimit = scenarioDetailPageSize;
  let visibleSignedTriadLimit = 100;
  let visibleSignedTriadScenarioLimit = 100;
  let visibleSignedTriadWorldLimits: Record<string, number> = {};
  let visibleSignedTriadEdgeRecordLimits: Record<string, number> = {};
  let selectedSignedTriadKey = "";
  let signedTriadTypeFilter: SignedTriadTypeId | "" = "";
  /** Which list drew the current graph highlight: the 2D actions follow it. */
  let lastHighlightKind: "triad" | "scenario" | null = null;
  let inspectedScenarioWitnessKey = "";
  let previousSignedTriadResults = signedTriadResults;
  let previousSignedTriadScenarioComparison = signedTriadScenarioComparison;
  $: if (signedTriadResults !== previousSignedTriadResults) {
    previousSignedTriadResults = signedTriadResults;
    visibleSignedTriadLimit = 100;
    selectedSignedTriadKey = "";
    signedTriadTypeFilter = "";
  }
  $: if (signedTriadScenarioComparison !== previousSignedTriadScenarioComparison) {
    previousSignedTriadScenarioComparison = signedTriadScenarioComparison;
    visibleSignedTriadScenarioSummaryLimit = scenarioDetailPageSize;
    visibleSignedTriadScenarioLimit = 100;
    visibleSignedTriadWorldLimits = {};
    visibleSignedTriadEdgeRecordLimits = {};
  }
  let pendingScenarioComparison: "signedTriads" | null = null;
  $: if (!running && pendingScenarioComparison !== null) pendingScenarioComparison = null;
  $: searchableGroupOptions = availableGroups.map((group) => ({ value: group, label: group }));
  $: filteredSignedTriads = signedTriadTypeFilter
    ? signedTriadResults.filter((triad) => signedTriadTypeId(triad.negativeDyadCount) === signedTriadTypeFilter)
    : signedTriadResults;
  $: visibleSignedTriads = filteredSignedTriads.slice(0, visibleSignedTriadLimit);
  $: visibleSignedTriadScenarioSummaries = signedTriadScenarioComparison?.scenarios.slice(0, visibleSignedTriadScenarioSummaryLimit) ?? [];
  $: signedTriadSummary = summarizeSignedTriads(signedTriadResults);
  $: signedTriadTypeCounts = countSignedTriadsByType(signedTriadResults);
  $: signedTriadTypeItems = signedTriadTypeCounts.map((type) => ({
    id: type.id,
    label: `${type.signs} · ${type.balanced ? "balanced" : "unbalanced"}`,
    value: type.count,
    title: `${type.signs}: ${type.count} ${type.count === 1 ? "triad" : "triads"} with ${type.negativeDyadCount} negative ${type.negativeDyadCount === 1 ? "tie" : "ties"} (${type.balanced ? "balanced" : "unbalanced"}). Select to filter the list.`
  }));
  $: visibleSignedTriadScenarioMemberships = signedTriadScenarioComparison?.memberships.slice(0, visibleSignedTriadScenarioLimit) ?? [];
  $: scenarioStabilityGroups = groupSignedTriadStability(signedTriadScenarioComparison?.memberships ?? []);
  $: stableBalancedScenarioTriadCount = scenarioStabilityGroups.stableBalanced;
  $: stableUnbalancedScenarioTriadCount = scenarioStabilityGroups.stableUnbalanced;
  $: variableScenarioTriadCount = scenarioStabilityGroups.variable;
  $: signedTriadScenarioBalanceItems = signedTriadScenarioComparison ? buildSignedTriadScenarioBalanceItems(signedTriadScenarioComparison) : [];
  $: classifyRunning = running && activeAnalysisKind === "signedTriads";
  $: signedTriadActionDescriptionIds = [
    running ? "analysis-in-progress-status" : "",
    !signedTriadRequirementsAvailable ? "signed-triad-readiness" : ""
  ].filter(Boolean).join(" ") || undefined;
  $: signedTriadScenarioDescriptionIds = [
    running ? "analysis-in-progress-status" : "",
    !signedTriadRequirementsAvailable ? "signed-triad-readiness" : "",
    !signedTriadScenarioComparisonAvailable ? "signed-triad-scenario-readiness" : ""
  ].filter(Boolean).join(" ") || undefined;

  function signedTriadMembershipKey(membership: SignedTriadScenarioMembership): string {
    return membership.nodeIds.join("\u0000");
  }

  function visibleSignedTriadWorlds(membership: SignedTriadScenarioMembership): SignedTriadScenarioMembership["worlds"] {
    const key = signedTriadMembershipKey(membership);
    return membership.worlds.slice(0, visibleSignedTriadWorldLimits[key] ?? scenarioDetailPageSize);
  }

  function showMoreSignedTriadWorlds(membership: SignedTriadScenarioMembership) {
    const key = signedTriadMembershipKey(membership);
    visibleSignedTriadWorldLimits = {
      ...visibleSignedTriadWorldLimits,
      [key]: (visibleSignedTriadWorldLimits[key] ?? scenarioDetailPageSize) + scenarioDetailPageSize
    };
  }

  function signedTriadDyadEvidenceKey(nodeIds: readonly string[], scenarioId: string, dyad: SignedTriadDyad): string {
    return `${[...nodeIds].sort().join("\u0000")}\u0000${scenarioId}\u0000${dyad.sourceNodeId}\u0000${dyad.targetNodeId}`;
  }

  function visibleSignedTriadEdgeRecords(key: string, records: SignedTriadDyad["edgeRecords"]): SignedTriadDyad["edgeRecords"] {
    return records.slice(0, visibleSignedTriadEdgeRecordLimits[key] ?? scenarioDetailPageSize);
  }

  function showMoreSignedTriadEdgeRecords(key: string) {
    visibleSignedTriadEdgeRecordLimits = {
      ...visibleSignedTriadEdgeRecordLimits,
      [key]: (visibleSignedTriadEdgeRecordLimits[key] ?? scenarioDetailPageSize) + scenarioDetailPageSize
    };
  }

  function runSignedTriads() {
    visibleSignedTriadLimit = 100;
    selectedSignedTriadKey = "";
    signedTriadTypeFilter = "";
    dispatch("runSignedTriads", { group: signedTriadGroup });
  }

  function compareSignedTriadScenarios() {
    visibleSignedTriadScenarioLimit = 100;
    pendingScenarioComparison = "signedTriads";
    dispatch("compareSignedTriadScenarios", { group: signedTriadGroup });
  }

  function clearSignedTriadResults() {
    visibleSignedTriadLimit = 100;
    selectedSignedTriadKey = "";
    signedTriadTypeFilter = "";
    lastHighlightKind = null;
    dispatch("clearSignedTriads");
  }

  function signedTriadResultKey(triad: SignedTriadResult): string {
    return JSON.stringify([
      triad.nodeIds,
      triad.dyads.map((dyad) => [
        dyad.sourceNodeId,
        dyad.targetNodeId,
        dyad.polarity,
        dyad.edgeRecords.map((record) => record.id)
      ])
    ]);
  }

  function highlightSignedTriadResult(triad: SignedTriadResult) {
    selectedSignedTriadKey = signedTriadResultKey(triad);
    lastHighlightKind = "triad";
    dispatch("highlightSignedTriad", triad);
  }

  function focusSignedTriad(triad: SignedTriadResult) {
    selectedSignedTriadKey = signedTriadResultKey(triad);
    lastHighlightKind = "triad";
    dispatch("focusSignedTriad", triad);
  }

  function clearSignedTriadFocus() {
    selectedSignedTriadKey = "";
    dispatch("clearSignedTriadFocus");
  }

  function triadIsFocused(triad: SignedTriadResult): boolean {
    return signedTriadFocusedKey !== "" && signedTriadFocusedKey === triad.nodeIds.join("\u0000");
  }

  function selectTriadType(id: string) {
    signedTriadTypeFilter = signedTriadTypeFilter === id ? "" : id as SignedTriadTypeId;
    visibleSignedTriadLimit = 100;
  }

  function signedTriadNodeDisplay(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabelById, sourceIdByNodeId);
  }

  function exportSignedTriads() {
    downloadCsvText("signed_triad_balance.csv", buildSignedTriadCsv(signedTriadResults, sourceIdByNodeId));
  }

  function exportSignedTriadScenarioComparison() {
    if (!signedTriadScenarioComparison) return;
    downloadCsvText("signed_triad_scenario_comparison.csv", buildSignedTriadScenarioCsv(signedTriadScenarioComparison));
  }

  function inspectSignedTriadScenarioWitness(scenarioId: string, triad?: SignedTriadResult) {
    if (!triad) return;
    lastHighlightKind = "scenario";
    inspectedScenarioWitnessKey = `${triad.nodeIds.join("|")}|scenario:${scenarioId}`;
    dispatch("inspectSignedTriadScenarioWitness", { scenarioId, triad });
  }

  function forwardExport2D(event: CustomEvent<{ format: "svg" | "png" | "customize" }>) {
    dispatch("export2D", event.detail);
  }

  function formatShare(share: number | null): string {
    return share === null ? "n/a" : `${formatNumber(share * 100, 1)}%`;
  }

  function signedTriadStabilityLabel(stability: SignedTriadScenarioStability): string {
    switch (stability) {
      case "stable-balanced": return "Balanced in all scenarios";
      case "stable-unbalanced": return "Unbalanced in all scenarios";
      case "balance-varies": return "Variable: balance varies across scenarios";
      case "classification-varies": return "Variable: classifiable only in some scenarios";
      case "balance-and-classification-vary": return "Variable: classifiability and balance vary";
    }
  }

  function signedTriadWorldStatusLabel(status: "balanced" | "unbalanced" | "not-classified"): string {
    if (status === "balanced") return "balanced";
    if (status === "unbalanced") return "unbalanced";
    return "unclassified";
  }
</script>

<section class="signed-triad-section" aria-label="Balance of signed triads">
  <div class="tab-intro">
    <p class="tab-question">Is the signed network balanced? Every triad of three connected nodes is classified by the signs of its three ties.</p>
  </div>

  <section class="tab-section" aria-labelledby="signed-triad-configure-heading">
    <h4 id="signed-triad-configure-heading" class="section-heading">Configure</h4>
    <div class="controls">
      <label>
        Group
        <SearchableNodeSelect
          id="signed-triad-group"
          bind:value={signedTriadGroup}
          options={searchableGroupOptions}
          ariaLabel="Search for a group for signed triads"
          placeholder="All nodes"
          disabledDescriptionId={running ? "analysis-in-progress-status" : undefined}
          disabled={running}
          on:change={clearSignedTriadResults}
        />
      </label>
    </div>
    {#if !signedTriadRequirementsAvailable}
      <div id="signed-triad-readiness" class="readiness" role="status">
        <strong>Prerequisites not met</strong>
        <span>{graphNodesCount} nodes · {graphEdgesCount} edges in the filtered graph</span>
        {#if signedTriadRequirementReasons.length > 0}
          <div class="readiness-reasons">
            <ProgressiveList items={signedTriadRequirementReasons} label="triad prerequisites" let:item>
              <div>{item}</div>
            </ProgressiveList>
          </div>
        {/if}
        <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Open Data and configuration</button>
      </div>
    {/if}
    <div class="actions">
      <button type="button" class="run" on:click={runSignedTriads} aria-describedby={signedTriadActionDescriptionIds} disabled={running || !signedTriadRequirementsAvailable}>
        {running && activeAnalysisKind === "signedTriads" ? "Classification in progress…" : "Classify triads"}
      </button>
    </div>
  </section>

  <section class="tab-section" aria-labelledby="signed-triad-result-heading">
    <div class="section-heading-row">
      <h4 id="signed-triad-result-heading" class="section-heading">Result</h4>
      {#if signedTriadHasRun || signedTriadResults.length > 0 || signedTriadScenarioComparison}
        <button type="button" class="clear-results" aria-describedby={running ? "analysis-in-progress-status" : undefined} disabled={running} on:click={clearSignedTriadResults}>Clear results</button>
      {/if}
    </div>
    {#if classifyRunning}
      <ResultStatus state="running" message="Classifying triads…" />
    {:else if signedTriadError}
      <AnalysisErrorMessage message={signedTriadError} />
    {:else if !signedTriadHasRun}
      <ResultStatus state="idle" message="Classify the triads to see how balanced the signed network is." />
    {/if}
    {#if signedTriadHasRun && !signedTriadError && signedTriadResults.length === 0 && !classifyRunning}
      <ResultStatus state="empty" message="The filtered graph contains no complete triads.">
        <small>If you expected triads, check the current filters and the mapping of polarity and edge types.</small>
        {#if signedTriadTimeMs !== undefined}<small>Classification time: {formatNumber(signedTriadTimeMs, 1)} ms.</small>{/if}
        <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Review Data and mapping</button>
      </ResultStatus>
    {/if}
    {#if signedTriadHasRun && !signedTriadError && signedTriadResults.length > 0 && !classifyRunning}
      <StatTiles
        ariaLabel="Signed triad summary"
        items={[
          { label: "Complete triads", value: formatNumber(signedTriadSummary.completeTriadCount, 0) },
          { label: "Balanced share", value: formatShare(signedTriadSummary.balancedShare), emphasis: true },
          { label: "Time", value: signedTriadTimeMs === undefined ? "n/a" : `${formatNumber(signedTriadTimeMs, 1)} ms` }
        ]}
      />
      <SegmentedBar
        ariaLabel="Balanced and unbalanced triads"
        unit="triads"
        parts={[
          { id: "balanced", label: "Balanced", value: signedTriadSummary.balancedTriadCount, tone: "positive" },
          { id: "unbalanced", label: "Unbalanced", value: signedTriadSummary.unbalancedTriadCount, tone: "negative" }
        ]}
      />
      <BarList
        items={signedTriadTypeItems}
        ariaLabel="Triads by sign configuration"
        labelHeader="Signs of the three ties"
        valueHeader="Triads"
        selectable
        selectedId={signedTriadTypeFilter}
        on:select={(event) => selectTriadType(event.detail.id)}
      />
      <div class="results-heading">
        <strong>Triads classified by polarity</strong>
        <button type="button" class="csv-button" aria-label="Download all classified triads as CSV" title="Download all classified triads as CSV" on:click={exportSignedTriads}>CSV</button>
      </div>
      {#if signedTriadTypeFilter}
        <div class="filter-status" role="status">
          Showing only {signedTriadSigns(signedTriadTypeCounts.find((type) => type.id === signedTriadTypeFilter)?.negativeDyadCount ?? -1)} triads · {filteredSignedTriads.length} of {signedTriadResults.length}
          <button type="button" class="link-button" on:click={() => selectTriadType(signedTriadTypeFilter)}>Show all triads</button>
        </div>
      {/if}
      {#if signedTriadFocusedKey}
        <div class="signed-triad-focus-status" role="status">
          Only the isolated triad is shown in the graph; data and results are unchanged.
          <button type="button" on:click={clearSignedTriadFocus}>Show full network</button>
        </div>
      {/if}
      <ul class="results">
        {#each visibleSignedTriads as triad, index (`${triad.nodeIds.join("|")}-${index}`)}
          <li class="signed-triad-item" class:selected={selectedSignedTriadKey === signedTriadResultKey(triad)}>
            <button type="button" class="match signed-triad-match" aria-pressed={selectedSignedTriadKey === signedTriadResultKey(triad)} on:click={() => highlightSignedTriadResult(triad)}>
              <strong>{index + 1}. {triad.balanced ? "Balanced" : "Unbalanced"} · {signedTriadSigns(triad.negativeDyadCount)}</strong>
              <span>{triad.nodeIds.map(signedTriadNodeDisplay).join(" · ")}</span>
            </button>
            {#if selectedSignedTriadKey === signedTriadResultKey(triad)}
              <div class="row-expanded">
                <ul class="dyad-evidence" aria-label="Ties of the triad and their edge records">
                  {#each triad.dyads as dyad}
                    {@const evidenceKey = signedTriadDyadEvidenceKey(triad.nodeIds, "current", dyad)}
                    {@const visibleEdgeRecords = visibleSignedTriadEdgeRecords(evidenceKey, dyad.edgeRecords)}
                    <li>
                      <span>{signedTriadNodeDisplay(dyad.sourceNodeId)} — {dyad.polarity} — {signedTriadNodeDisplay(dyad.targetNodeId)}: {visibleEdgeRecords.map((record) => record.id).join(", ")}</span>
                      <ResultListPager
                        total={dyad.edgeRecords.length}
                        visible={visibleEdgeRecords.length}
                        pageSize={scenarioDetailPageSize}
                        label="edge records of the relationship"
                        showMore={() => showMoreSignedTriadEdgeRecords(evidenceKey)}
                      />
                    </li>
                  {/each}
                </ul>
                <ResultActions resultName={`triad ${index + 1}`} disabled={running} show2D={highlightActive && lastHighlightKind === "triad"} on:export2D={forwardExport2D}>
                  <button
                    type="button"
                    class="signed-triad-focus"
                    class:active={triadIsFocused(triad)}
                    aria-pressed={triadIsFocused(triad)}
                    on:click={() => triadIsFocused(triad)
                      ? clearSignedTriadFocus()
                      : focusSignedTriad(triad)}
                  >
                    {triadIsFocused(triad) ? "Show full network" : "Isolate triad"}
                  </button>
                </ResultActions>
              </div>
            {/if}
          </li>
        {/each}
      </ul>
      <ResultListPager
        total={filteredSignedTriads.length}
        visible={visibleSignedTriads.length}
        pageSize={100}
        label="triads"
        showMore={() => visibleSignedTriadLimit += 100}
      />
    {/if}
  </section>

  <section class="tab-section" aria-labelledby="signed-triad-further-heading">
    <h4 id="signed-triad-further-heading" class="section-heading">Go further</h4>
    <details class="scenario-comparison-options" open={signedTriadScenarioComparison !== null || pendingScenarioComparison === "signedTriads"}>
      <summary>
        <span>Scenario comparison</span>
        <span class="scenario-comparison-status">{provenanceScenarioCount === 0 ? "not configured" : `${provenanceScenarioCount} ${provenanceScenarioCount === 1 ? "scenario" : "scenarios"}`}</span>
      </summary>
      <div class="scenario-comparison-body">
        {#if provenanceScenarioCount > 0}
          <button type="button" class="scenario-run" class:running={pendingScenarioComparison === "signedTriads"} on:click={compareSignedTriadScenarios} aria-describedby={signedTriadScenarioDescriptionIds} disabled={running || !signedTriadScenarioComparisonAvailable}>
            {pendingScenarioComparison === "signedTriads" ? "Comparison in progress…" : "Compare triads across scenarios"}
          </button>
          {#if !signedTriadScenarioComparisonAvailable}
            <small id="signed-triad-scenario-readiness" class="field-note scenario-readiness-note" role="status" aria-live="polite">{signedTriadScenarioComparisonRequirementReason}</small>
            <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Open Data and configuration</button>
          {/if}
        {:else}
          <small class="field-note scenario-readiness-note">Define at least two scenarios to compare triads.</small>
          <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Configure scenarios</button>
        {/if}

        {#if signedTriadScenarioComparisonProgress}
          <ResultStatus state="running" message={signedTriadScenarioComparisonProgress} />
        {/if}
        {#if signedTriadScenarioComparisonError}
          <AnalysisErrorMessage message={signedTriadScenarioComparisonError} />
        {:else if signedTriadScenarioComparison}
          <section class="signed-triad-scenario-comparison" aria-label="Stability of signed triads across scenarios">
            <StatTiles
              ariaLabel="Scenario comparison summary"
              items={[
                { label: "Scenarios compared", value: formatNumber(signedTriadScenarioComparison.scenarios.length, 0) },
                { label: "Triads", value: formatNumber(signedTriadScenarioComparison.memberships.length, 0), hint: "classified in at least one scenario" },
                { label: "Time", value: signedTriadScenarioComparisonTimeMs === undefined ? "n/a" : `${formatNumber(signedTriadScenarioComparisonTimeMs, 1)} ms` }
              ]}
            />
            <SegmentedBar
              ariaLabel="Stability of the triads across scenarios"
              unit="triads"
              parts={[
                { id: "stable-balanced", label: "Balanced in all scenarios", value: stableBalancedScenarioTriadCount, tone: "positive" },
                { id: "stable-unbalanced", label: "Unbalanced in all scenarios", value: stableUnbalancedScenarioTriadCount, tone: "negative" },
                { id: "variable", label: "Variable outcome", value: variableScenarioTriadCount, tone: "neutral" }
              ]}
            />
            <BarList
              items={signedTriadScenarioBalanceItems}
              ariaLabel="Balanced share of the classified triads in each scenario"
              labelHeader="Scenario"
              valueHeader="Balanced share"
              max={100}
              limit={10}
            />
            <details class="scenario-figures">
              <summary>Figures per scenario · {signedTriadScenarioComparison.scenarios.length}</summary>
              <div class="signed-triad-world-summaries" aria-label="Balance summary per scenario">
                {#each visibleSignedTriadScenarioSummaries as scenario (scenario.scenarioId)}
                  <div class="signed-triad-world-summary">
                    <strong>{scenario.scenarioLabel}</strong>
                    <span>{scenario.classifiedTriads} complete triads · {scenario.balancedTriads} balanced · {scenario.unbalancedTriads} unbalanced · balanced share {formatShare(scenario.balancedShare)}</span>
                    <span>{scenario.commonTriads} triads classified in all scenarios · balanced share on the common core: {formatShare(scenario.balancedCommonShare)}</span>
                  </div>
                {/each}
              </div>
              <ResultListPager
                total={signedTriadScenarioComparison.scenarios.length}
                visible={visibleSignedTriadScenarioSummaries.length}
                pageSize={scenarioDetailPageSize}
                label="scenario summaries"
                showMore={() => visibleSignedTriadScenarioSummaryLimit += scenarioDetailPageSize}
              />
              <GraphFilterSummary
                types={signedTriadScenarioComparison.queryScope.viewFilters.types}
                groups={signedTriadScenarioComparison.queryScope.viewFilters.groups}
                degreeFilters={signedTriadScenarioComparison.queryScope.viewFilters.degreeFilters}
              />
            </details>
            {#if signedTriadScenarioComparison.memberships.length === 0}
              <div class="signed-triad-next-step">
                <p>No complete triad was classified in any scenario.</p>
                <button type="button" class="readiness-action" on:click={() => dispatch("openData")}>Review types, polarity, and scenarios in Data</button>
                <button type="button" class="csv-button" aria-label="Download the scenario comparison of the triads as CSV" title="Download the scenario comparison of the triads as CSV" on:click={exportSignedTriadScenarioComparison}>CSV</button>
              </div>
            {:else}
              <div class="results-heading">
                <strong>Stability and classifications per scenario</strong>
                <button type="button" class="csv-button" aria-label="Download the scenario comparison of the triads as CSV" title="Download the scenario comparison of the triads as CSV" on:click={exportSignedTriadScenarioComparison}>CSV</button>
              </div>
              <ul class="results signed-triad-scenario-results">
                {#each visibleSignedTriadScenarioMemberships as membership (membership.nodeIds.join("\u0000"))}
                  {@const visibleWorlds = visibleSignedTriadWorlds(membership)}
                  <li class="signed-triad-scenario-item">
                    <strong>{signedTriadStabilityLabel(membership.stability)}</strong>
                    <span>{membership.nodeIds.map(signedTriadNodeDisplay).join(" · ")}</span>
                    <details>
                      <summary>Outcome and relationships present per scenario</summary>
                      <ul>
                        {#each visibleWorlds as world (world.scenarioId)}
                          <li>
                            <strong>{world.scenarioLabel}: {signedTriadWorldStatusLabel(world.classification)}</strong>
                            {#if world.evidence}
                              <div class="signed-triad-world-evidence">
                                {#each world.evidence.dyads as dyad}
                                  {@const evidenceKey = signedTriadDyadEvidenceKey(membership.nodeIds, world.scenarioId, dyad)}
                                  {@const visibleEdgeRecords = visibleSignedTriadEdgeRecords(evidenceKey, dyad.edgeRecords)}
                                  <div class="signed-triad-dyad-evidence">
                                    <span>{signedTriadNodeDisplay(dyad.sourceNodeId)} — {dyad.polarity} — {signedTriadNodeDisplay(dyad.targetNodeId)}: {visibleEdgeRecords.map((record) => record.id).join(", ")}</span>
                                    <ResultListPager
                                      total={dyad.edgeRecords.length}
                                      visible={visibleEdgeRecords.length}
                                      pageSize={scenarioDetailPageSize}
                                      label="edge records of the relationship"
                                      showMore={() => showMoreSignedTriadEdgeRecords(evidenceKey)}
                                    />
                                  </div>
                                {/each}
                              </div>
                              <button
                                type="button"
                                class="inspect-signed-triad-scenario"
                                aria-describedby={running ? "analysis-in-progress-status" : undefined}
                                disabled={running}
                                on:click={() => inspectSignedTriadScenarioWitness(world.scenarioId, world.evidence)}
                              >
                                Show this triad in the scenario
                              </button>
                              {#if highlightActive && lastHighlightKind === "scenario" && inspectedScenarioWitnessKey === `${world.evidence.nodeIds.join("|")}|scenario:${world.scenarioId}`}
                                <ResultActions resultName={`the triad in ${world.scenarioLabel}`} disabled={running} on:export2D={forwardExport2D} />
                              {/if}
                            {/if}
                          </li>
                        {/each}
                      </ul>
                      <ResultListPager
                        total={membership.worlds.length}
                        visible={visibleWorlds.length}
                        pageSize={scenarioDetailPageSize}
                        label="scenarios for this triad"
                        showMore={() => showMoreSignedTriadWorlds(membership)}
                      />
                    </details>
                  </li>
                {/each}
              </ul>
              <ResultListPager
                total={signedTriadScenarioComparison.memberships.length}
                visible={visibleSignedTriadScenarioMemberships.length}
                pageSize={100}
                label="triads"
                showMore={() => visibleSignedTriadScenarioLimit += 100}
              />
            {/if}
          </section>
        {/if}
      </div>
    </details>
  </section>

  <MethodDetails>
    <p>
      <strong>How to read.</strong> A triad is balanced when it contains an even number of negative ties (+++ or +−−) and unbalanced otherwise (++− or −−−).
      The classification describes the configured structure: it does not infer sentiments or causality. The balanced share is computed only over the complete triads classified in the filtered graph.
    </p>
    <dl class="method-config">
      <div><dt>Sign attribute</dt><dd><code>{signedTriadAttribute}</code></dd></div>
      <div><dt>Positive values</dt><dd><code>{JSON.stringify(signedTriadPositiveValues)}</code></dd></div>
      <div><dt>Negative values</dt><dd><code>{JSON.stringify(signedTriadNegativeValues)}</code></dd></div>
      <div><dt>Edge types</dt><dd><code>{signedTriadEdgeTypes.length ? JSON.stringify(signedTriadEdgeTypes) : "all"}</code></dd></div>
    </dl>
    <p>
      <strong>Records.</strong> Concordant parallel records count as one tie and keep all source IDs; discordant records or missing signs prevent the computation.
      Self-loops are excluded from triads and the current filters define the graph examined ({graphNodesCount} nodes · {graphEdgesCount} edges).
    </p>
    <p>
      <strong>Scenario comparison.</strong> The first share uses the complete triads classified in each scenario. The share on the common core uses only the same triad IDs, classified in all scenarios; n/a indicates an empty intersection.
      A triad is compared through its three source IDs regardless of order. “Unclassified” does not mean “unbalanced”: the scenario did not produce a classification for that triple, and triads absent from the observed union remain unclassified.
      Only triads classified in at least one scenario are listed. Shares describe the configured scenarios, which are assumed to include all the cases to consider; they are not a probability or a measure of source reliability.
    </p>
    {#if signedTriadContract}
      <p>
        <strong>Classification rules.</strong> {signedTriadContract.querySemantics}
        {getTaskEnumerationDescription("signedTriads")} · encoding: {signedTriadContract.aspEncoding} v{signedTriadContract.encodingVersion} ·
        input data: {signedTriadContract.inputPredicates.join(", ")} · result: {signedTriadContract.witnessPredicates.join(", ")} ·
        parser: {signedTriadContract.parser}.
      </p>
    {/if}
    <slot name="diagnostics" />
  </MethodDetails>
</section>

<style>
  .signed-triad-section {
    display: grid;
    gap: var(--kq-space-3);
    min-width: 0;
  }

  .tab-intro {
    display: grid;
    gap: var(--kq-space-1);
  }

  .tab-question {
    margin: 0;
    color: var(--kq-ink-muted);
  }

  .tab-section {
    display: grid;
    gap: var(--kq-space-2);
    min-width: 0;
  }

  .section-heading {
    margin: 0;
    color: var(--kq-ink-subtle);
    font: 700 var(--kq-text-xs)/1.3 var(--kq-font);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .section-heading-row,
  .results-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--kq-space-2);
  }

  .controls {
    display: grid;
    gap: var(--kq-space-2);
  }

  label {
    display: grid;
    grid-template-columns: 90px 1fr;
    align-items: center;
    gap: var(--kq-space-2);
  }

  small {
    color: var(--kq-ink-muted);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--kq-space-2);
  }

  button {
    font: inherit;
  }

  .run {
    min-height: 36px;
    padding: 7px 12px;
    border: 1px solid var(--kq-accent);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-accent);
    color: var(--kq-accent-ink);
    font-weight: 650;
    cursor: pointer;
  }

  .run:hover:not(:disabled) {
    border-color: var(--kq-accent-hover);
    background: var(--kq-accent-hover);
  }

  .scenario-run {
    justify-self: start;
    min-height: 36px;
    padding: 7px 12px;
    border: 1px solid var(--kq-border-strong);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: var(--kq-accent-hover);
    font-weight: 600;
    cursor: pointer;
  }

  .scenario-run:hover:not(:disabled) {
    border-color: var(--kq-accent);
    background: var(--kq-accent-soft);
  }

  .scenario-run.running:disabled {
    background: var(--kq-accent-soft);
    color: var(--kq-accent-hover);
    opacity: 1;
  }

  .csv-button,
  .clear-results,
  .readiness-action,
  .signed-triad-focus,
  .signed-triad-focus-status button,
  .inspect-signed-triad-scenario {
    min-height: 28px;
    padding: 4px 10px;
    border: 1px solid var(--kq-border-strong);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: var(--kq-ink);
    font-weight: 600;
    cursor: pointer;
  }

  .readiness-action,
  .inspect-signed-triad-scenario {
    justify-self: start;
  }

  .inspect-signed-triad-scenario {
    margin-top: var(--kq-space-1);
    color: var(--kq-accent);
  }

  .csv-button:focus-visible,
  .clear-results:focus-visible,
  .readiness-action:focus-visible,
  .link-button:focus-visible,
  .inspect-signed-triad-scenario:focus-visible,
  .signed-triad-focus-status button:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: 2px;
  }

  button:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  .link-button {
    padding: 0;
    border: 0;
    background: none;
    color: var(--kq-accent);
    font-weight: 600;
    text-decoration: underline;
    cursor: pointer;
  }

  .readiness {
    display: grid;
    gap: 3px;
    padding: var(--kq-space-2);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-status-warning-bg);
    color: var(--kq-status-warning);
  }

  .readiness span {
    color: var(--kq-ink-muted);
  }

  .readiness-reasons {
    display: grid;
    gap: 3px;
    max-height: 140px;
    overflow: auto;
    overflow-wrap: anywhere;
  }

  .filter-status,
  .signed-triad-focus-status {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 6px;
    padding: 6px var(--kq-space-2);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface-sunken);
    color: var(--kq-ink-muted);
    font-size: var(--kq-text-sm);
  }

  .signed-triad-focus-status {
    background: var(--kq-status-info-bg);
    color: var(--kq-status-info);
  }

  .signed-triad-focus.active {
    border-color: var(--kq-selected-border);
    background: var(--kq-selected-bg);
  }

  .scenario-comparison-options {
    display: grid;
    gap: var(--kq-space-2);
    padding: var(--kq-space-2) var(--kq-space-3);
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-md);
    background: var(--kq-surface-sunken);
  }

  .scenario-comparison-options > summary {
    display: flex;
    min-height: 28px;
    align-items: center;
    justify-content: space-between;
    gap: var(--kq-space-2);
    color: var(--kq-ink);
    cursor: pointer;
    font-size: var(--kq-text-md);
    font-weight: 700;
    list-style-position: inside;
  }

  .scenario-comparison-options > summary:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: 2px;
    border-radius: 4px;
  }

  .scenario-comparison-status {
    color: var(--kq-ink-subtle);
    font-size: var(--kq-text-xs);
    font-weight: 550;
  }

  .scenario-comparison-body,
  .signed-triad-scenario-comparison {
    display: grid;
    gap: var(--kq-space-2);
    min-width: 0;
  }

  .scenario-readiness-note {
    display: block;
    margin: 0;
    padding: 6px var(--kq-space-2);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-status-warning-bg);
    color: var(--kq-status-warning);
  }

  .scenario-figures {
    display: grid;
    gap: var(--kq-space-1);
    color: var(--kq-ink-muted);
  }

  .scenario-figures summary {
    width: fit-content;
    cursor: pointer;
    font-size: var(--kq-text-sm);
    font-weight: 600;
  }

  .signed-triad-world-summaries {
    display: grid;
    gap: 5px;
    margin-top: var(--kq-space-1);
  }

  .signed-triad-world-summary {
    display: grid;
    gap: 2px;
    min-width: 0;
    padding: 7px;
    border: 1px solid var(--kq-border);
    border-radius: 5px;
    background: var(--kq-surface);
    font-size: var(--kq-text-sm);
    overflow-wrap: anywhere;
  }

  .signed-triad-next-step {
    display: grid;
    justify-items: start;
    gap: 7px;
    padding: 9px;
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
  }

  .signed-triad-next-step p {
    margin: 0;
    color: var(--kq-ink-muted);
  }

  .results {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .results > li {
    overflow: hidden;
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
  }

  .results > li.selected {
    border-color: var(--kq-selected-border);
  }

  .match {
    display: grid;
    gap: 3px;
    width: 100%;
    padding: var(--kq-space-2);
    border: 0;
    border-radius: 5px;
    background: var(--kq-surface);
    color: inherit;
    text-align: left;
    cursor: pointer;
    overflow-wrap: anywhere;
  }

  .match:hover {
    background: var(--kq-surface-sunken);
  }

  .match:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: -2px;
  }

  .match[aria-pressed="true"] {
    background: var(--kq-selected-bg);
    outline: 2px solid var(--kq-selected-border);
    outline-offset: -2px;
  }

  .row-expanded {
    display: grid;
    gap: var(--kq-space-2);
    padding: 6px var(--kq-space-2) var(--kq-space-2);
  }

  .dyad-evidence {
    display: grid;
    gap: 3px;
    margin: 0;
    padding: var(--kq-space-2);
    border-radius: 5px;
    background: var(--kq-surface-sunken);
    color: var(--kq-ink-muted);
    font-size: var(--kq-text-sm);
    list-style: none;
    overflow-wrap: anywhere;
  }

  .signed-triad-scenario-item {
    display: grid;
    gap: 5px;
    min-width: 0;
    padding: var(--kq-space-2);
    overflow-wrap: anywhere;
  }

  .signed-triad-scenario-item details > ul {
    display: grid;
    gap: 5px;
    margin: 5px 0 0;
    padding-left: 18px;
  }

  .signed-triad-scenario-item details summary {
    cursor: pointer;
    color: var(--kq-ink-muted);
  }

  .signed-triad-world-evidence {
    display: grid;
    gap: 3px;
    margin-top: 3px;
  }

  .signed-triad-dyad-evidence > span {
    display: block;
    overflow-wrap: anywhere;
  }

  .method-config {
    display: grid;
    gap: var(--kq-space-1);
    margin: 0;
  }

  .method-config > div {
    display: grid;
    grid-template-columns: minmax(110px, auto) minmax(0, 1fr);
    gap: var(--kq-space-2);
  }

  .method-config dt {
    font-weight: 650;
  }

  .method-config dd {
    min-width: 0;
    margin: 0;
    overflow-wrap: anywhere;
  }
</style>
