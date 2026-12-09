<script lang="ts">
  import { createEventDispatcher } from "svelte";

  /**
   * Horizontal bars on one baseline, one row per item: name, bar, figure.
   * One hue for magnitude; `emphasis` marks the item the reader must find (e.g. the maximum),
   * `selectedId` the item currently highlighted in the graph. Rows are buttons when `selectable`.
   * A "Table" toggle shows the same figures as a table.
   */
  export let items: Array<{ id: string; label: string; value: number; valueLabel?: string; title?: string; emphasis?: boolean }> = [];
  export let ariaLabel = "Bar chart";
  export let max: number | null = null;
  export let selectable = false;
  export let selectedId = "";
  export let valueHeader = "Value";
  export let labelHeader = "Item";
  export let limit = 0;

  const dispatch = createEventDispatcher<{ select: { id: string } }>();
  let showTable = false;
  let showAll = false;

  $: scaleMax = Math.max(max ?? 0, ...items.map((item) => item.value), 0) || 1;
  $: visibleItems = limit > 0 && !showAll ? items.slice(0, limit) : items;
  $: hiddenCount = items.length - visibleItems.length;

  function figure(item: { value: number; valueLabel?: string }): string {
    return item.valueLabel ?? new Intl.NumberFormat("en-US").format(item.value);
  }
</script>

<figure class="bar-list" aria-label={ariaLabel}>
  <div class="bar-list-toolbar">
    <button type="button" class="bar-list-toggle" aria-pressed={showTable} on:click={() => (showTable = !showTable)}>
      {showTable ? "Chart" : "Table"}
    </button>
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
      {#each visibleItems as item (item.id)}
        <li>
          {#if selectable}
            <button
              type="button"
              class="bar-row"
              class:emphasis={item.emphasis}
              aria-pressed={selectedId === item.id}
              title={item.title ?? `${item.label}: ${figure(item)}`}
              on:click={() => dispatch("select", { id: item.id })}
            >
              <span class="bar-label">{item.label}</span>
              <span class="bar-track" aria-hidden="true"><span class="bar" style={`width: ${Math.max(item.value > 0 ? 2 : 0, (item.value / scaleMax) * 100)}%`}></span></span>
              <span class="bar-value">{figure(item)}</span>
            </button>
          {:else}
            <div class="bar-row" class:emphasis={item.emphasis} title={item.title ?? `${item.label}: ${figure(item)}`}>
              <span class="bar-label">{item.label}</span>
              <span class="bar-track" aria-hidden="true"><span class="bar" style={`width: ${Math.max(item.value > 0 ? 2 : 0, (item.value / scaleMax) * 100)}%`}></span></span>
              <span class="bar-value">{figure(item)}</span>
            </div>
          {/if}
        </li>
      {/each}
    </ul>
    {#if hiddenCount > 0}
      <button type="button" class="bar-list-more" on:click={() => (showAll = true)}>Show {hiddenCount} more</button>
    {/if}
  {/if}
</figure>

<style>
  .bar-list {
    display: grid;
    gap: var(--kq-space-1);
    margin: 0;
    font: var(--kq-text-sm)/1.35 var(--kq-font);
  }

  .bar-list-toolbar {
    display: flex;
    justify-content: flex-end;
  }

  .bar-list-toggle,
  .bar-list-more {
    padding: 1px 8px;
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: var(--kq-ink-muted);
    font: 600 var(--kq-text-xs)/1.6 var(--kq-font);
    cursor: pointer;
  }

  .bar-list-more {
    justify-self: start;
  }

  ul {
    display: grid;
    gap: var(--kq-chart-gap);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .bar-row {
    display: grid;
    grid-template-columns: minmax(70px, 34%) minmax(60px, 1fr) minmax(36px, auto);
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

  button.bar-row {
    cursor: pointer;
  }

  button.bar-row:hover {
    background: var(--kq-surface-sunken);
  }

  button.bar-row:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: 1px;
  }

  button.bar-row[aria-pressed="true"] {
    border-color: var(--kq-selected-border);
    background: var(--kq-selected-bg);
  }

  .bar-label {
    overflow: hidden;
    color: var(--kq-ink-muted);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .bar-track {
    display: block;
    height: 10px;
    border-radius: 0 4px 4px 0;
    background: var(--kq-chart-track);
  }

  .bar {
    display: block;
    height: 100%;
    border-radius: 0 4px 4px 0;
    background: var(--kq-chart-bar);
  }

  .emphasis .bar {
    background: var(--kq-chart-bar-emphasis);
  }

  .emphasis .bar-label,
  .emphasis .bar-value {
    color: var(--kq-ink);
    font-weight: 650;
  }

  .bar-value {
    color: var(--kq-ink);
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

  @media (forced-colors: active) {
    .bar { background: CanvasText; }
    .bar-track { outline: 1px solid CanvasText; }
  }
</style>
