<script lang="ts">
  import type { NodeDegreeProjectionFilters } from "../graph/nodeDegreeProjection.ts";
  import ProgressiveList from "./ProgressiveList.svelte";

  export let types: string[] = [];
  export let groups: string[] = [];
  export let degreeFilters: Partial<NodeDegreeProjectionFilters> = {};

  $: degreeFilterLabels = [
    ...(degreeFilters.excludeIsolated ? ["without incident edges"] : []),
    ...(degreeFilters.excludeWithoutIncoming ? ["without incoming edges"] : []),
    ...(degreeFilters.excludeWithoutOutgoing ? ["without outgoing edges"] : [])
  ];
  $: hasFilters = types.length > 0 || groups.length > 0 || degreeFilterLabels.length > 0;
  $: typeCountLabel = types.length === 1 ? "1 type" : `${types.length} types`;
  $: groupCountLabel = groups.length === 1 ? "1 group" : `${groups.length} groups`;
</script>

<div class="graph-filter-summary">
  <span>
    View filters: {types.length ? typeCountLabel : "all types"} · {groups.length ? groupCountLabel : "all groups"}
    {#if degreeFilterLabels.length} · degree: {degreeFilterLabels.join(", ")}{/if}
  </span>
  {#if hasFilters}
    <details>
      <summary>Filter values</summary>
      {#if types.length > 0}
        <div class="filter-values">
          <strong>Node types · {types.length}</strong>
          <ProgressiveList items={types} resetKey={types} label="node types" let:item>
            <code>{item}</code>
          </ProgressiveList>
        </div>
      {/if}
      {#if groups.length > 0}
        <div class="filter-values">
          <strong>Groups · {groups.length}</strong>
          <ProgressiveList items={groups} resetKey={groups} label="filter groups" let:item>
            <code>{item}</code>
          </ProgressiveList>
        </div>
      {/if}
      {#if degreeFilterLabels.length > 0}
        <div class="filter-values">
          <strong>Degree exclusions · {degreeFilterLabels.length}</strong>
          {#each degreeFilterLabels as filterLabel (filterLabel)}
            <span>{filterLabel}</span>
          {/each}
        </div>
      {/if}
    </details>
  {/if}
</div>

<style>
  .graph-filter-summary {
    display: grid;
    gap: 3px;
    min-width: 0;
  }

  .graph-filter-summary details {
    min-width: 0;
  }

  .graph-filter-summary summary {
    width: fit-content;
    cursor: pointer;
    font-weight: 600;
  }

  .filter-values {
    display: grid;
    gap: 3px;
    margin-top: 5px;
  }
</style>
