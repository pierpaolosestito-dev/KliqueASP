<script lang="ts">
  /** A row of headline figures for one result (2–4 tiles). */
  export let items: Array<{ label: string; value: string | number; hint?: string; emphasis?: boolean }> = [];
  export let ariaLabel = "Result summary";
</script>

<dl class="stat-tiles" aria-label={ariaLabel}>
  {#each items as item (item.label)}
    <div class="stat-tile" class:emphasis={item.emphasis}>
      <dt>{item.label}</dt>
      <dd>
        <span class="stat-value">{item.value}</span>
        {#if item.hint}<small>{item.hint}</small>{/if}
      </dd>
    </div>
  {/each}
</dl>

<style>
  .stat-tiles {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
    gap: var(--kq-space-2);
    margin: 0;
  }

  .stat-tile {
    display: grid;
    align-content: start;
    gap: 2px;
    min-width: 0;
    padding: var(--kq-space-2) var(--kq-space-3);
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-md);
    background: var(--kq-surface);
  }

  .stat-tile.emphasis {
    border-color: var(--kq-accent);
    background: var(--kq-accent-soft);
  }

  dt {
    color: var(--kq-ink-subtle);
    font: 600 var(--kq-text-xs)/1.3 var(--kq-font);
  }

  dd {
    display: grid;
    gap: 2px;
    margin: 0;
  }

  .stat-value {
    color: var(--kq-ink);
    font: 650 var(--kq-text-xl)/1.1 var(--kq-font);
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }

  small {
    color: var(--kq-ink-subtle);
    font: var(--kq-text-xs)/1.3 var(--kq-font);
  }
</style>
