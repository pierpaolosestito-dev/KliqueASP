<script lang="ts">
  import { createEventDispatcher, onMount } from "svelte";

  const dispatch = createEventDispatcher<{
    openData: void;
    continue: void;
  }>();

  let dialog: HTMLElement;
  let continueButton: HTMLButtonElement;

  onMount(() => {
    continueButton?.focus({ preventScroll: true });
  });

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      dispatch("continue");
      return;
    }

    if (event.key !== "Tab" || !dialog) return;
    const buttons = Array.from(dialog.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"));
    const firstButton = buttons[0];
    const lastButton = buttons.at(-1);
    if (!firstButton || !lastButton) return;

    if (event.shiftKey && document.activeElement === firstButton) {
      event.preventDefault();
      lastButton.focus();
    } else if (!event.shiftKey && document.activeElement === lastButton) {
      event.preventDefault();
      firstButton.focus();
    }
  }
</script>

<div class="integrity-entry-backdrop">
  <dialog
    open
    bind:this={dialog}
    class="integrity-entry-dialog"
    aria-modal="true"
    aria-labelledby="integrity-entry-title"
    aria-describedby="integrity-entry-description"
    tabindex="-1"
    on:keydown={handleKeydown}
  >
    <h2 id="integrity-entry-title">Before the integrity check</h2>
    <p id="integrity-entry-description">
      Review the data and integrity rules first, or continue to the integrity check panel.
    </p>
    <div class="integrity-entry-actions">
      <button class="open-data" type="button" on:click={() => dispatch("openData")}>
        Open Data and configuration
      </button>
      <button bind:this={continueButton} class="continue" type="button" on:click={() => dispatch("continue")}>
        Continue
      </button>
    </div>
  </dialog>
</div>

<style>
  .integrity-entry-backdrop {
    position: fixed;
    inset: 0;
    z-index: calc(var(--modal-z, 999) + 1);
    display: grid;
    place-items: center;
    box-sizing: border-box;
    padding: 20px;
    background: rgba(2, 6, 23, 0.62);
    backdrop-filter: blur(3px);
  }

  .integrity-entry-dialog {
    position: relative;
    inset: auto;
    width: min(440px, 100%);
    box-sizing: border-box;
    margin: 0;
    padding: 24px;
    border: 1px solid #dbe3ec;
    border-radius: 16px;
    background: #fff;
    color: #172033;
    box-shadow: 0 24px 70px rgba(2, 6, 23, 0.3);
    font: 14px/1.5 Arial, Helvetica, sans-serif;
  }

  .integrity-entry-dialog h2 {
    margin: 0;
    color: #172033;
    font-size: 19px;
    line-height: 1.25;
  }

  .integrity-entry-dialog p {
    margin: 10px 0 22px;
    color: #526174;
  }

  .integrity-entry-actions {
    display: flex;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 9px;
  }

  .integrity-entry-actions button {
    min-height: 40px;
    padding: 9px 13px;
    border: 1px solid #cbd5e1;
    border-radius: 9px;
    background: #fff;
    color: #263449;
    font: 650 12px/1.2 Arial, Helvetica, sans-serif;
    cursor: pointer;
  }

  .integrity-entry-actions button:hover {
    background: #f1f5f9;
  }

  .integrity-entry-actions button.continue {
    border-color: #1d6a61;
    background: #1d6a61;
    color: #fff;
  }

  .integrity-entry-actions button.continue:hover {
    border-color: #185b53;
    background: #185b53;
  }

  .integrity-entry-actions button:focus-visible {
    outline: 3px solid rgba(20, 126, 113, 0.38);
    outline-offset: 2px;
  }

  @media (max-width: 480px) {
    .integrity-entry-dialog { padding: 20px; }
    .integrity-entry-actions { flex-direction: column-reverse; }
    .integrity-entry-actions button { width: 100%; }
  }
</style>
