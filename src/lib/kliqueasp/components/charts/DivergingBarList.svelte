<script lang="ts">
  import { createEventDispatcher } from "svelte";

  /**
   * Bars around a zero baseline: positive values to the right, negative to the left.
   * Used for signed contributions (e.g. each community's contribution to modularity).
   */
  export let items: Array<{ id: string; label: string; value: number; valueLabel?: string; title?: string }> = [];
  export let ariaLabel = "Diverging bar chart";
  export let selectable = false;
  export let selectedId = "";
  export let positiveLabel = "Positive";
  export let negativeLabel = "Negative";
  export let labelHeader = "Item";
  export let valueHeader = "Value";

  const dispatch = createEventDispatcher<{ select: { id: string } }>();
  let showTable = false;

  $: scaleMax = Math.max(...items.map((item) => Math.abs(item.value)), 0) || 1;
  $: hasNegative = items.some((item) => item.value < 0);

  function figure(item: { value: number; valueLabel?: string }): string {
    return item.valueLabel ?? new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 }).format(item.value);
  }
</script>

<figure class="diverging" aria-label={ariaLabel}>
  <div class="diverging-toolbar">
    <span class="legend">
      <span class="swatch positive" aria-hidden="true"></span>{positiveLabel}
      {#if hasNegative}<span class="swatch negative" aria-hidden="true"></span>{negativeLabel}{/if}
    </span>
    <button type="button" class="toggle" aria-pressed={showTable} on:click={() => (showTable = !showTable)}>{showTable ? "Chart" : "Table"}</button>
  </div>
  {#if showTable}
    <table>
      <thead><tr><th scope="col">{labelHeader}</th><th scope="col">{valueHeader}</th></tr></thead>
      <tbody>
        {#each items as item (item.id)}
          <tr><th scope="row">{item.label}</th><td>{figure(item)}</td></tr>
        {/each}
      </tbody>
    </table>
  {:else}
    <ul>
      {#each items as item (item.id)}
        {@const width = (Math.abs(item.value) / scaleMax) * 50}
        <li>
          {#if selectable}
            <button type="button" class="row" aria-pressed={selectedId === item.id} title={item.title ?? `${item.label}: ${figure(item)}`} on:click={() => dispatch("select", { id: item.id })}>
            <span class="label">{item.label}</span>
            <span class="track" aria-hidden="true">
              <span class="axis"></span>
              <span
                class="bar"
                class:negative={item.value < 0}
                style={item.value < 0 ? `right: 50%; width: ${width}%` : `left: 50%; width: ${width}%`}
              ></span>
            </span>
            <span class="value">{figure(item)}</span>
            </button>
          {:else}
            <div class="row" title={item.title ?? `${item.label}: ${figure(item)}`}>
            <span class="label">{item.label}</span>
            <span class="track" aria-hidden="true">
              <span class="axis"></span>
              <span
                class="bar"
                class:negative={item.value < 0}
                style={item.value < 0 ? `right: 50%; width: ${width}%` : `left: 50%; width: ${width}%`}
              ></span>
            </span>
            <span class="value">{figure(item)}</span>
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</figure>

<style>
  .diverging {
    display: grid;
    gap: var(--kq-space-1);
    margin: 0;
    font: var(--kq-text-sm)/1.35 var(--kq-font);
  }

  .diverging-toolbar {
    display: flex;
    gap: var(--kq-space-2);
    align-items: center;
    justify-content: space-between;
  }

  .legend {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    color: var(--kq-ink-muted);
    font-size: var(--kq-text-xs);
  }

  .swatch {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 2px;
    background: var(--kq-chart-positive);
  }

  .swatch.negative {
    margin-left: 6px;
    background: var(--kq-chart-negative);
  }

  .toggle {
    padding: 1px 8px;
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: var(--kq-ink-muted);
    font: 600 var(--kq-text-xs)/1.6 var(--kq-font);
    cursor: pointer;
  }

  ul {
    display: grid;
    gap: var(--kq-chart-gap);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .row {
    display: grid;
    grid-template-columns: minmax(70px, 30%) minmax(80px, 1fr) minmax(48px, auto);
    gap: var(--kq-space-2);
    align-items: center;
    width: 100%;
    min-height: 24px;
    padding: 2px 4px;
    border: 1px solid transparent;
    border-radius: var(--kq-radius-sm);
    background: transparent;
    color: var(--kq-ink);
    font: inherit;
    text-align: left;
  }

  button.row {
    cursor: pointer;
  }

  button.row:hover {
    background: var(--kq-surface-sunken);
  }

  button.row:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: 1px;
  }

  button.row[aria-pressed="true"] {
    border-color: var(--kq-selected-border);
    background: var(--kq-selected-bg);
  }

  .label {
    overflow: hidden;
    color: var(--kq-ink-muted);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .track {
    position: relative;
    display: block;
    height: 10px;
    background: var(--kq-chart-track);
  }

  .axis {
    position: absolute;
    top: -2px;
    bottom: -2px;
    left: 50%;
    width: 1px;
    background: var(--kq-chart-neutral);
  }

  .bar {
    position: absolute;
    top: 0;
    bottom: 0;
    border-radius: 0 4px 4px 0;
    background: var(--kq-chart-positive);
  }

  .bar.negative {
    border-radius: 4px 0 0 4px;
    background: var(--kq-chart-negative);
  }

  .value {
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  table {
    width: 100%;
    border-collapse: collapse;
  }

  th,
  td {
    padding: 3px 6px;
    border-bottom: 1px solid var(--kq-border);
    text-align: left;
    font-weight: 400;
  }

  thead th {
    color: var(--kq-ink-subtle);
    font-weight: 600;
  }

  td {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
</style>
