<script lang="ts">
  import { formatNumber } from "../graph/formatNumber.ts";
  import type { AnalysisProjectionScope } from "../graph/analysisProjectionScope.ts";
  import GraphFilterSummary from "./GraphFilterSummary.svelte";

  export let scope: AnalysisProjectionScope;

  $: directionLabel = scope.direction === "directed" ? "directed graph" : "undirected graph";
  $: confidenceLabel = scope.confidenceThreshold === null
    ? ""
    : formatNumber(scope.confidenceThreshold, 6);
</script>

<div class="analysis-scope-summary" role="group" aria-label="Analysis scope">
  <div class="scope-line">
    <strong>Scope:</strong>
    {scope.usesVisibleProjection ? "filtered graph" : "source graph"}
    · {directionLabel}
    {#if scope.provenanceScenarioAvailable}
      · scenario {scope.provenanceScenarioLabel || "all sources"}
    {/if}
  </div>
  {#if scope.usesVisibleProjection}
    <GraphFilterSummary types={scope.viewTypes} groups={scope.viewGroups} degreeFilters={scope.viewDegreeFilters} />
    {#if scope.periodLabel}<span>Time window: {scope.periodLabel}</span>{/if}
    {#if confidenceLabel}<span>Minimum confidence: ≥ {confidenceLabel}</span>{/if}
    <small>Temporarily focusing on a node changes the view, not the set that is analyzed.</small>
  {:else}
    <small>View filters and time window are not applied.</small>
  {/if}
</div>

<style>
  .analysis-scope-summary {
    display: grid;
    gap: 3px;
    min-width: 0;
    padding: 6px 8px;
    border-left: 3px solid var(--kq-border-strong);
    background: var(--kq-surface-sunken);
    color: var(--kq-ink);
    font: var(--kq-text-sm)/1.4 var(--kq-font);
    overflow-wrap: anywhere;
  }

  .scope-line { min-width: 0; }
  .analysis-scope-summary small { color: var(--kq-ink-muted); }
</style>
