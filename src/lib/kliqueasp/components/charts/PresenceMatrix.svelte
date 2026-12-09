<script lang="ts">
  import { createEventDispatcher } from "svelte";

  /**
   * Rows (e.g. nodes) × columns (e.g. scenarios). Each cell is present, absent or not applicable
   * (null). Shape and fill both encode the state, so identity never depends on color alone.
   */
  export let columns: string[] = [];
  export let rows: Array<{ id: string; label: string; cells: Array<boolean | null>; title?: string }> = [];
  export let ariaLabel = "Presence matrix";
  export let presentLabel = "Present";
  export let absentLabel = "Absent";
  export let notApplicableLabel = "Not a candidate";
  export let selectable = false;
  export let selectedId = "";
  export let limit = 40;

  const dispatch = createEventDispatcher<{ select: { id: string } }>();
  let showAll = false;

  $: visibleRows = showAll ? rows : rows.slice(0, limit);
  $: hasNotApplicable = rows.some((row) => row.cells.some((cell) => cell === null));

  function cellLabel(cell: boolean | null): string {
    return cell === null ? notApplicableLabel : cell ? presentLabel : absentLabel;
  }
</script>

<figure class="matrix" aria-label={ariaLabel}>
  <div class="legend" aria-hidden="true">
    <span><span class="cell present"></span>{presentLabel}</span>
    <span><span class="cell absent"></span>{absentLabel}</span>
    {#if hasNotApplicable}<span><span class="cell na"></span>{notApplicableLabel}</span>{/if}
  </div>
  <div class="scroll">
    <table>
      <thead>
        <tr>
          <th scope="col"><span class="visually-hidden">Item</span></th>
          {#each columns as column, index (index)}
            <th scope="col" title={column}><span class="column-label">{column}</span></th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each visibleRows as row (row.id)}
          <tr class:selected={selectedId === row.id}>
            <th scope="row">
              {#if selectable}
                <button type="button" aria-pressed={selectedId === row.id} title={row.title ?? row.label} on:click={() => dispatch("select", { id: row.id })}>{row.label}</button>
              {:else}
                <span title={row.title ?? row.label}>{row.label}</span>
              {/if}
            </th>
            {#each row.cells as cell, index (index)}
              <td title={`${row.label} · ${columns[index] ?? ""}: ${cellLabel(cell)}`}>
                <span class="cell" class:present={cell === true} class:absent={cell === false} class:na={cell === null}></span>
                <span class="visually-hidden">{cellLabel(cell)}</span>
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  {#if rows.length > visibleRows.length}
    <button type="button" class="more" on:click={() => (showAll = true)}>Show {rows.length - visibleRows.length} more</button>
  {/if}
</figure>

<style>
  .matrix {
    display: grid;
    gap: var(--kq-space-1);
    margin: 0;
    font: var(--kq-text-sm)/1.35 var(--kq-font);
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: var(--kq-space-3);
    color: var(--kq-ink-muted);
    font-size: var(--kq-text-xs);
  }

  .legend > span {
    display: inline-flex;
    gap: 5px;
    align-items: center;
  }

  .scroll {
    max-height: 340px;
    overflow: auto;
  }

  table {
    border-collapse: separate;
    border-spacing: 2px;
  }

  thead th {
    position: sticky;
    top: 0;
    background: var(--kq-surface);
    color: var(--kq-ink-subtle);
    font-weight: 600;
    font-size: var(--kq-text-xs);
  }

  .column-label {
    display: inline-block;
    max-width: 72px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  tbody th {
    max-width: 180px;
    padding-right: var(--kq-space-2);
    font-weight: 400;
    text-align: left;
  }

  tbody th > * {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  tbody th button {
    width: 100%;
    padding: 1px 4px;
    border: 1px solid transparent;
    border-radius: var(--kq-radius-sm);
    background: transparent;
    color: var(--kq-ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  tbody th button:hover {
    background: var(--kq-surface-sunken);
  }

  tbody th button[aria-pressed="true"] {
    border-color: var(--kq-selected-border);
    background: var(--kq-selected-bg);
  }

  td {
    text-align: center;
  }

  .cell {
    display: inline-block;
    width: 14px;
    height: 14px;
    box-sizing: border-box;
    border-radius: 3px;
  }

  .cell.present {
    background: var(--kq-chart-bar);
  }

  .cell.absent {
    border: 2px solid var(--kq-chart-neutral);
    background: transparent;
  }

  .cell.na {
    height: 2px;
    background: var(--kq-chart-neutral);
  }

  .more {
    justify-self: start;
    padding: 1px 8px;
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: var(--kq-ink-muted);
    font: 600 var(--kq-text-xs)/1.6 var(--kq-font);
    cursor: pointer;
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
</style>
