<script lang="ts">
  import { createEventDispatcher } from "svelte";

  /** Panel title, used to name the controls for assistive technologies. */
  export let title = "";
  /** Bound by the panel: widens it from 480px to 720px for lists, charts and matrices. */
  export let expanded = false;
  export let showExpand = true;

  const dispatch = createEventDispatcher<{ close: void }>();
</script>

<div class="panel-header-actions">
  {#if showExpand}
    <button
      type="button"
      class="panel-icon-button"
      aria-pressed={expanded}
      aria-label={expanded ? `Narrow ${title}` : `Widen ${title}`}
      title={expanded ? "Narrow the panel" : "Widen the panel"}
      on:click={() => (expanded = !expanded)}
    >{expanded ? "⇥" : "⇤"}</button>
  {/if}
  <button
    type="button"
    class="panel-icon-button"
    aria-label={`Close ${title}`}
    title={`Close ${title}`}
    on:click={() => dispatch("close")}
  >×</button>
</div>

<style>
  .panel-header-actions {
    display: inline-flex;
    flex: 0 0 auto;
    gap: var(--kq-space-1);
    align-items: center;
  }

  .panel-icon-button {
    display: inline-grid;
    place-items: center;
    width: 30px;
    height: 30px;
    padding: 0;
    border: 1px solid transparent;
    border-radius: var(--kq-radius-sm);
    background: transparent;
    color: var(--kq-ink-muted);
    font: 600 17px/1 var(--kq-font);
    cursor: pointer;
  }

  .panel-icon-button:hover {
    border-color: var(--kq-border);
    background: var(--kq-surface-sunken);
    color: var(--kq-ink);
  }

  .panel-icon-button:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: 1px;
  }

  .panel-icon-button[aria-pressed="true"] {
    background: var(--kq-accent-soft);
    color: var(--kq-accent);
  }
</style>
