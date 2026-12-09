<script lang="ts">
  export let total = 0;
  export let visible = 0;
  export let pageSize = 50;
  export let label = "results";
  export let showMore: () => void = () => {};

  $: remaining = Math.max(0, total - visible);
  $: nextCount = Math.min(pageSize, remaining);
</script>

{#if remaining > 0}
  <div class="result-list-pager" role="group" aria-label={`Pagination of ${label}`}>
    <span aria-live="polite">Showing {visible} of {total} {label}</span>
    <button type="button" on:click={showMore}>Show {nextCount} more</button>
  </div>
{/if}

<style>
  .result-list-pager {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    margin: 0.5rem 0;
    color: var(--kq-ink-subtle);
    font: var(--kq-text-sm)/1.35 var(--kq-font);
  }

  .result-list-pager button {
    border: 1px solid var(--kq-border-strong);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: var(--kq-accent);
    font-weight: 600;
    padding: 0.35rem 0.55rem;
    font-family: inherit;
    font-size: inherit;
    cursor: pointer;
  }

  .result-list-pager button:hover { border-color: var(--kq-accent); background: var(--kq-accent-soft); }
  .result-list-pager button:focus-visible { outline: 2px solid var(--kq-focus); outline-offset: 2px; }

  @media (max-width: 420px) {
    .result-list-pager { align-items: flex-start; flex-direction: column; }
  }
</style>
