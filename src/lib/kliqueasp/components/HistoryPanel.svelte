<script lang="ts">
  export let history: { id: string; label: string }[] = [];
  export let analysisArchive: { id: string; label: string; savedAt: string }[] = [];
  /** Position of the node shown now; -1 when no node of the history is open. */
  export let currentIndex = -1;
  export let onJumpTo: (id: string, index: number) => void = () => {};
  export let onDismiss: () => void = () => {};
  export let onRestoreAnalysis: (id: string) => void = () => {};
  export let onClearAnalysisArchive: () => void = () => {};
</script>

{#if history.length > 0 || analysisArchive.length > 0}
  <div class="history-panel">
    <div class="history-head">
      <strong>{history.length > 0 ? "Navigation history" : "Previous analyses · same graph"}</strong>
      <button class="dismiss-btn" type="button" aria-label="Hide history panel" on:click={onDismiss} title="Hide panel">✕</button>
    </div>

    {#if history.length > 0}
      <div class="crumbs">
        {#each history as item, i}
          <button
            class="crumb"
            class:current={i === currentIndex}
            type="button"
            aria-current={i === currentIndex ? "step" : undefined}
            title={i === currentIndex ? `${item.label} (shown now)` : `Go back to ${item.label}`}
            on:click={() => onJumpTo(item.id, i)}
          >
            {item.label}
          </button>
          {#if i < history.length - 1}
            <span class="sep">→</span>
          {/if}
        {/each}
      </div>
    {/if}

    {#if analysisArchive.length > 0}
      <section class="analysis-history" aria-label="Previous analyses of the same graph">
        <div class="history-head analysis-head">
          {#if history.length > 0}<strong>Previous analyses · same graph</strong>{/if}
          <button class="clear-archive" type="button" on:click={onClearAnalysisArchive} title="Clear analysis archive">
            Clear archive
          </button>
        </div>
        <div class="analysis-list">
          {#each analysisArchive as analysis (analysis.id)}
            <button
              class="analysis-entry"
              type="button"
              on:click={() => onRestoreAnalysis(analysis.id)}
              aria-label="Reopen {analysis.label}, saved on {new Date(analysis.savedAt).toLocaleString('en-US')}"
            >
              <span class="analysis-label">{analysis.label}</span>
              <time datetime={analysis.savedAt}>{new Date(analysis.savedAt).toLocaleString("en-US", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</time>
            </button>
          {/each}
        </div>
      </section>
    {/if}
  </div>
{/if}

<style>
  .history-panel {
    position: absolute;
    left: var(--history-left);
    bottom: calc(var(--history-bottom) + max(var(--mobile-status-reserve, 48px), var(--desktop-timeline-reserve, 0px)));
    max-width: var(--history-max-width);
    background: var(--history-bg);
    border-radius: var(--history-radius);
    padding: var(--history-padding);
    z-index: var(--history-z);
    font-size: var(--history-font);
    color: var(--history-color);
    max-height: min(48vh, 360px);
    overflow: auto;
    box-sizing: border-box;
  }

  .history-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--history-header-mb);
  }

  .dismiss-btn {
    border: none;
    background: var(--history-clear-bg);
    color: inherit;
    border-radius: var(--history-clear-radius);
    width: var(--history-clear-size);
    height: var(--history-clear-size);
    cursor: pointer;
  }

  .dismiss-btn:hover,
  .dismiss-btn:focus-visible {
    background: rgba(148, 163, 184, 0.24);
  }

  .crumbs {
    display: flex;
    flex-wrap: wrap;
    gap: var(--history-gap);
    align-items: center;
  }

  .analysis-history {
    margin-top: 10px;
    padding-top: 9px;
    border-top: 1px solid rgba(148, 163, 184, 0.22);
  }

  .analysis-head {
    margin-bottom: 6px;
  }

  .clear-archive {
    border: 0;
    padding: 3px 6px;
    color: inherit;
    background: transparent;
    border-radius: 5px;
    font: inherit;
    opacity: 0.72;
    cursor: pointer;
  }

  .clear-archive:hover,
  .clear-archive:focus-visible {
    opacity: 1;
    background: rgba(148, 163, 184, 0.16);
  }

  .analysis-list {
    display: grid;
    gap: 4px;
  }

  .analysis-entry {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
    min-width: 0;
    border: 0;
    padding: 6px 8px;
    border-radius: 6px;
    color: inherit;
    background: rgba(148, 163, 184, 0.08);
    text-align: left;
    font: inherit;
    cursor: pointer;
  }

  .analysis-entry:hover,
  .analysis-entry:focus-visible {
    background: rgba(148, 163, 184, 0.2);
  }

  .analysis-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .analysis-entry time {
    flex: 0 0 auto;
    opacity: 0.68;
    font-size: 0.84em;
    font-variant-numeric: tabular-nums;
  }

  .crumb {
    border: none;
    background: var(--history-crumb-bg);
    color: inherit;
    border-radius: var(--history-crumb-radius);
    padding: var(--history-crumb-padding);
    cursor: pointer;
    white-space: nowrap;
    max-width: var(--history-crumb-max);
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .crumb:hover {
    background: var(--history-crumb-hover);
  }

  .crumb.current {
    box-shadow: inset 0 0 0 2px #38bdf8;
    font-weight: 700;
  }

  .sep {
    opacity: var(--history-sep-opacity);
  }

  @media (max-width: 600px) {
    .history-panel {
      bottom: calc(var(--history-bottom) + max(var(--mobile-status-reserve, 48px), var(--mobile-filter-timeline-reserve, 0px)));
      width: min(150px, calc(42vw - 18px));
      max-width: none;
      padding: 8px;
      font-size: 11px;
    }
  }

  @media (max-width: 600px) and (max-height: 420px) {
    .history-panel {
      top: calc(var(--toolbar-top, 10px) + var(--toolbar-height, 48px) + 4px);
      right: 0;
      bottom: auto;
      left: auto;
      width: min(142px, calc(100vw - 8px));
      max-height: min(60vh, calc(100dvh - var(--toolbar-top, 10px) - var(--toolbar-height, 48px) - 24px - 108px));
    }
  }
</style>
