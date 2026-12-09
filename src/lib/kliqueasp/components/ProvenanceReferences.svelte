<script lang="ts">
  import ProgressiveList from "./ProgressiveList.svelte";

  export let references: string[] = [];
  export let fallback = "";
  export let resetKey: unknown = references;
</script>

{#if references.length > 0}
  <details class="provenance-references">
    <summary>Provenance references · {references.length}</summary>
    <ProgressiveList items={references} {resetKey} label="provenance references" let:item>
      <span>{item}</span>
    </ProgressiveList>
  </details>
{:else if fallback}
  <small>Declared source: {fallback}</small>
{/if}

<style>
  .provenance-references {
    margin-top: 3px;
    color: var(--kq-ink-muted);
    font-size: var(--kq-text-sm);
  }

  .provenance-references summary {
    width: fit-content;
    cursor: pointer;
  }

  .provenance-references summary:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: 2px;
  }

  small {
    color: var(--kq-ink-subtle);
    font-size: var(--kq-text-xs);
  }
</style>
