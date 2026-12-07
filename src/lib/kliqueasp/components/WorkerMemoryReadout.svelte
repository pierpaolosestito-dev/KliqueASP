<script lang="ts">
  import { formatItalianNumber } from "../graph/formatItalianNumber.ts";
  import type { ClingoInvocationStats, ClingoInvocationTiming, WorkerWasmMemoryStats } from "../workerDiagnostics";

  export let stats: WorkerWasmMemoryStats | null = null;
  export let clingoTiming: ClingoInvocationTiming | null = null;
  export let showClingoTiming: boolean = false;
  export let clingoStats: ClingoInvocationStats | null = null;
  export let showClingoStats: boolean = false;

  function formatBytes(bytes: number): string {
    return `${formatItalianNumber(bytes / (1024 * 1024), 2)} MiB`;
  }

  function formatMilliseconds(milliseconds: number): string {
    return `${formatItalianNumber(milliseconds, 2)} ms`;
  }

  function formatClingoTiming(timing: ClingoInvocationTiming): string {
    const measurements: string[] = [];
    if (timing.totalMs !== null) measurements.push(`total ${formatMilliseconds(timing.totalMs)}`);
    if (timing.solveMs !== null) measurements.push(`search ${formatMilliseconds(timing.solveMs)}`);
    if (timing.preSolveMs !== null) measurements.push(`preparation ${formatMilliseconds(timing.preSolveMs)}`);
    return `Last engine run: ${measurements.join("; ")}.`;
  }

  function formatClingoStats(statistics: ClingoInvocationStats): string {
    const measurements: string[] = [];
    if (statistics.groundAtoms !== null) measurements.push(`${statistics.groundAtoms} atoms after preparation`);
    if (statistics.groundRulesOriginal !== null && statistics.groundRulesFinal !== null) {
      measurements.push(`${statistics.groundRulesOriginal} rules before simplification, ${statistics.groundRulesFinal} after`);
    }
    if (statistics.solverVariables !== null) measurements.push(`${statistics.solverVariables} search variables`);
    if (statistics.choices !== null) measurements.push(`${statistics.choices} choices`);
    if (statistics.conflicts !== null) measurements.push(`${statistics.conflicts} conflicts`);
    return `Statistics of the last engine run: ${measurements.join("; ")}.`;
  }

  $: hasClingoDiagnostics = (showClingoTiming && clingoTiming) || (showClingoStats && clingoStats);
</script>

{#if stats || hasClingoDiagnostics}
  <div
    class="worker-memory"
    role="note"
    aria-label={hasClingoDiagnostics ? "Computation engine diagnostics" : "Computation engine memory"}
  >
    {#if stats}
      <span>Worker linear WASM memory: {formatBytes(stats.peakBytes)} peak since startup, {formatBytes(stats.currentBytes)} currently.</span>
      {#if !stats.peakReliable}<span>The peak may be incomplete in this browser.</span>{/if}
      <small>Does not include JavaScript heap, graph data, or the DOM.</small>
    {/if}
    {#if showClingoTiming && clingoTiming}
      <span>{formatClingoTiming(clingoTiming)}</span>
      <small>Pre-search time is the total minus the search: it includes reading, conversion, and program preparation. It applies to the last run, not to the whole analysis when it uses multiple queries.</small>
    {/if}
    {#if showClingoStats && clingoStats}
      <span>{formatClingoStats(clingoStats)}</span>
      <small>Size of the converted program and engine counters for the last run. If an analysis uses multiple queries, the values are not summed.</small>
    {/if}
  </div>
{/if}

<style>
  .worker-memory {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 8px;
    margin-top: 6px;
    color: var(--text-muted, #536171);
    font-size: 0.76rem;
    line-height: 1.35;
  }

  .worker-memory small {
    flex-basis: 100%;
  }
</style>
