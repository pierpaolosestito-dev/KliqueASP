<script lang="ts">
  import { createEventDispatcher } from "svelte";

  export let description: string;
  export let actionLabel = "Open Data and configuration";
  export let descriptionId: string | undefined = undefined;

  const dispatch = createEventDispatcher();
</script>

<div class="counterfactual-config-hint">
  <small id={descriptionId} role={descriptionId ? "status" : undefined} aria-live={descriptionId ? "polite" : undefined}>{description}</small>
  <details>
    <summary>Field path in the JSON configuration</summary>
    <code>graphAnalysis.counterfactuals.edgeAdditions</code>
  </details>
  <button type="button" on:click={() => dispatch("openData")}>{actionLabel}</button>
</div>

<style>
  .counterfactual-config-hint {
    display: grid;
    gap: 0.45rem;
  }

  .counterfactual-config-hint small {
    line-height: 1.45;
  }

  .counterfactual-config-hint details {
    color: var(--kq-ink-muted);
    font-size: var(--kq-text-sm);
  }

  .counterfactual-config-hint summary {
    cursor: pointer;
    font-weight: 600;
  }

  .counterfactual-config-hint code {
    display: block;
    margin-top: 0.35rem;
    overflow-wrap: anywhere;
  }

  .counterfactual-config-hint button {
    justify-self: start;
    min-height: 32px;
    padding: 6px 9px;
    border: 1px solid var(--kq-border-strong);
    border-radius: 6px;
    background: var(--kq-surface-sunken);
    color: var(--kq-accent);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .counterfactual-config-hint button:focus-visible,
  .counterfactual-config-hint summary:focus-visible {
    outline: 3px solid var(--kq-focus);
    outline-offset: 2px;
  }
</style>
