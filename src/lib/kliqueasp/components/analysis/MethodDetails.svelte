<script lang="ts">
  /**
   * The single place for how-to-read notes, semantics, ASP contract and solver statistics.
   * Collapsed by default and placed at the end of the panel.
   */
  export let summary = "Method and how to read the result";
</script>

<details class="method-details">
  <summary>{summary}</summary>
  <div class="method-details-body">
    <slot />
  </div>
</details>

<style>
  .method-details {
    border-top: 1px solid var(--kq-border);
    padding-top: var(--kq-space-2);
    color: var(--kq-ink-muted);
    font: var(--kq-text-sm)/1.5 var(--kq-font);
  }

  .method-details summary {
    color: var(--kq-ink-muted);
    font-weight: 600;
    cursor: pointer;
  }

  .method-details summary:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: 2px;
  }

  .method-details-body {
    display: grid;
    gap: var(--kq-space-2);
    margin-top: var(--kq-space-2);
  }

  .method-details-body :global(p) {
    margin: 0;
  }

  .method-details-body :global(code) {
    font-family: var(--kq-font-mono);
    font-size: var(--kq-text-xs);
    overflow-wrap: anywhere;
  }
</style>
