<script lang="ts">
  import { createEventDispatcher } from "svelte";

  /**
   * One status line for the result area of an analysis.
   * idle: not run yet · running: in progress (optional progress and Stop) ·
   * empty: run finished without results · error: run failed (results must be hidden by the caller).
   */
  export let state: "idle" | "running" | "empty" | "error" = "idle";
  export let message = "";
  /** Optional progress from 0 to 1 while running. */
  export let progress: number | null = null;
  export let progressLabel = "";
  export let stoppable = false;

  const dispatch = createEventDispatcher<{ stop: void }>();
  $: percent = progress === null || !Number.isFinite(progress) ? null : Math.round(Math.min(1, Math.max(0, progress)) * 100);
</script>

<div
  class="result-status"
  class:running={state === "running"}
  class:empty={state === "empty"}
  class:error={state === "error"}
  role={state === "error" ? "alert" : "status"}
>
  {#if state === "running"}<span class="spinner" aria-hidden="true"></span>{/if}
  <div class="result-status-body">
    {#if message}<p>{message}</p>{/if}
    {#if state === "running" && percent !== null}
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent} aria-label={progressLabel || "Progress"}>
        <span style={`width: ${percent}%`}></span>
      </div>
      {#if progressLabel}<small>{progressLabel}</small>{/if}
    {/if}
    <slot />
  </div>
  {#if state === "running" && stoppable}
    <button type="button" class="stop" on:click={() => dispatch("stop")}>Stop</button>
  {/if}
</div>

<style>
  .result-status {
    display: flex;
    gap: var(--kq-space-2);
    align-items: flex-start;
    padding: var(--kq-space-2) var(--kq-space-3);
    border: 1px dashed var(--kq-border-strong);
    border-radius: var(--kq-radius-md);
    background: var(--kq-surface-sunken);
    color: var(--kq-ink-muted);
    font: var(--kq-text-md)/1.45 var(--kq-font);
  }

  .result-status.running {
    border-style: solid;
    border-color: #bfdbfe;
    background: var(--kq-status-info-bg);
    color: var(--kq-status-info);
  }

  .result-status.empty {
    border-style: solid;
    border-color: #fde68a;
    background: var(--kq-status-warning-bg);
    color: var(--kq-status-warning);
  }

  .result-status.error {
    border-style: solid;
    border-color: #fecdca;
    background: var(--kq-status-error-bg);
    color: var(--kq-status-error);
  }

  .result-status-body {
    display: grid;
    flex: 1 1 auto;
    gap: var(--kq-space-1);
    min-width: 0;
  }

  .result-status p {
    margin: 0;
  }

  .result-status small {
    font-size: var(--kq-text-xs);
  }

  .spinner {
    flex: 0 0 auto;
    width: 14px;
    height: 14px;
    margin-top: 2px;
    border: 2px solid currentColor;
    border-right-color: transparent;
    border-radius: 50%;
    animation: spin .8s linear infinite;
  }

  .progress {
    height: 6px;
    overflow: hidden;
    border-radius: 3px;
    background: rgba(30, 64, 175, .14);
  }

  .progress span {
    display: block;
    height: 100%;
    border-radius: 3px;
    background: currentColor;
  }

  .stop {
    flex: 0 0 auto;
    padding: 4px 10px;
    border: 1px solid currentColor;
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: inherit;
    font: 600 var(--kq-text-sm)/1.3 var(--kq-font);
    cursor: pointer;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  @media (prefers-reduced-motion: reduce) {
    .spinner { animation: none; }
  }
</style>
