<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import ResultListPager from "../ResultListPager.svelte";

  /** Nodes still reachable from the start terminal after the removals (one block per separator). */
  export let nodeLabels: string[] = [];
  export let startLabel = "";
  export let goalLabel = "";
  export let highlighted = false;

  const dispatch = createEventDispatcher<{ highlightSide: void }>();
  const pageSize = 50;
  let visibleLimit = pageSize;
  let previousNodeLabels = nodeLabels;

  $: if (nodeLabels !== previousNodeLabels) {
    previousNodeLabels = nodeLabels;
    visibleLimit = pageSize;
  }
  $: visibleNodeLabels = nodeLabels.slice(0, visibleLimit);
</script>

<div class="separator-side">
  <strong>Side reachable from the start terminal</strong>
  <p>{startLabel} reaches the nodes listed; the final terminal {goalLabel} stays outside this side.</p>
  <ul>
    {#each visibleNodeLabels as label}
      <li>{label}</li>
    {/each}
  </ul>
  <ResultListPager
    total={nodeLabels.length}
    visible={visibleNodeLabels.length}
    {pageSize}
    label="reachable nodes"
    showMore={() => visibleLimit += pageSize}
  />
  <button type="button" aria-pressed={highlighted} on:click={() => dispatch("highlightSide")}>Highlight source side</button>
</div>
