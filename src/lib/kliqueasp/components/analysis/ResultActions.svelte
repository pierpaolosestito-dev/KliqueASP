<script lang="ts">
  import { createEventDispatcher } from "svelte";

  /**
   * Actions of the selected result: download it as a 2D graph (SVG or PNG) or open the 2D
   * export dialog on it. The result must already be highlighted in the graph: the 2D image
   * is built from the current highlight. Extra actions (e.g. CSV) go in the default slot.
   */
  export let resultName = "result";
  export let disabled = false;
  export let show2D = true;

  const dispatch = createEventDispatcher<{ export2D: { format: "svg" | "png" | "customize" } }>();
</script>

<div class="result-actions" role="group" aria-label={`Actions for ${resultName}`}>
  {#if show2D}
    <span class="result-actions-label" aria-hidden="true">2D graph</span>
    <button type="button" {disabled} aria-label={`Download ${resultName} as a 2D graph in SVG`} title="Download the 2D graph of this result (SVG)" on:click={() => dispatch("export2D", { format: "svg" })}>SVG</button>
    <button type="button" {disabled} aria-label={`Download ${resultName} as a 2D graph in PNG`} title="Download the 2D graph of this result (PNG)" on:click={() => dispatch("export2D", { format: "png" })}>PNG</button>
    <button type="button" {disabled} aria-label={`Customize the 2D graph of ${resultName}`} title="Open the 2D export options for this result" on:click={() => dispatch("export2D", { format: "customize" })}>Customize…</button>
  {/if}
  <slot />
</div>

<style>
  .result-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--kq-space-1);
    align-items: center;
  }

  .result-actions-label {
    margin-right: 2px;
    color: var(--kq-ink-subtle);
    font: 600 var(--kq-text-xs)/1 var(--kq-font);
  }

  .result-actions :global(button) {
    min-height: 26px;
    padding: 3px 9px;
    border: 1px solid var(--kq-border-strong);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: var(--kq-accent);
    font: 600 var(--kq-text-sm)/1.2 var(--kq-font);
    cursor: pointer;
  }

  .result-actions :global(button:hover:not(:disabled)) {
    border-color: var(--kq-accent);
    background: var(--kq-accent-soft);
  }

  .result-actions :global(button:focus-visible) {
    outline: 2px solid var(--kq-focus);
    outline-offset: 1px;
  }

  .result-actions :global(button:disabled) {
    color: var(--kq-ink-subtle);
    cursor: not-allowed;
  }
</style>
