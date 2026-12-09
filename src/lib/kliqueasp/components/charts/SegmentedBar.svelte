<script lang="ts">
  /**
   * One whole split into at most 4 parts (e.g. balanced / unbalanced triads, stable / variable /
   * never selected nodes). Each part shows its share on the bar when it fits and in the legend.
   * Tones: positive and negative are the validated chart pair; neutral is always labelled.
   */
  export let parts: Array<{ id: string; label: string; value: number; tone?: "positive" | "negative" | "neutral" | "bar" }> = [];
  export let ariaLabel = "Share of the total";
  export let unit = "";

  $: total = parts.reduce((sum, part) => sum + Math.max(0, part.value), 0);
  $: visibleParts = parts.filter((part) => part.value > 0);

  function share(value: number): string {
    if (total <= 0) return "0%";
    const percent = (value / total) * 100;
    return `${percent < 10 && percent > 0 ? percent.toFixed(1) : Math.round(percent)}%`;
  }

  function count(value: number): string {
    return new Intl.NumberFormat("en-US").format(value);
  }

  $: description = parts.map((part) => `${part.label}: ${count(part.value)}${unit ? ` ${unit}` : ""} (${share(part.value)})`).join("; ");
</script>

<figure class="segmented" aria-label={`${ariaLabel}. ${description}`}>
  {#if total > 0}
    <div class="segments" aria-hidden="true">
      {#each visibleParts as part (part.id)}
        <span
          class={`segment ${part.tone ?? "bar"}`}
          style={`flex-grow: ${part.value}`}
          title={`${part.label}: ${count(part.value)} (${share(part.value)})`}
        >{#if part.value / total >= 0.12}{share(part.value)}{/if}</span>
      {/each}
    </div>
  {/if}
  <ul class="legend">
    {#each parts as part (part.id)}
      <li>
        <span class={`swatch ${part.tone ?? "bar"}`} aria-hidden="true"></span>
        <span class="legend-label">{part.label}</span>
        <strong>{count(part.value)}</strong>
        <span class="legend-share">{share(part.value)}</span>
      </li>
    {/each}
  </ul>
</figure>

<style>
  .segmented {
    display: grid;
    gap: var(--kq-space-2);
    margin: 0;
    font: var(--kq-text-sm)/1.35 var(--kq-font);
  }

  .segments {
    display: flex;
    gap: var(--kq-chart-gap);
    height: 22px;
  }

  .segment {
    display: grid;
    flex-basis: 0;
    place-items: center;
    min-width: 3px;
    overflow: hidden;
    color: #ffffff;
    font: 650 var(--kq-text-xs)/1 var(--kq-font);
    white-space: nowrap;
  }

  .segment:first-child {
    border-radius: 4px 0 0 4px;
  }

  .segment:last-child {
    border-radius: 0 4px 4px 0;
  }

  .segment:only-child {
    border-radius: 4px;
  }

  .positive,
  .bar {
    background: var(--kq-chart-positive);
  }

  .negative {
    background: var(--kq-chart-negative);
  }

  .neutral {
    background: var(--kq-chart-neutral);
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: var(--kq-space-1) var(--kq-space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .legend li {
    display: inline-flex;
    gap: 5px;
    align-items: center;
    color: var(--kq-ink-muted);
  }

  .legend strong {
    color: var(--kq-ink);
    font-variant-numeric: tabular-nums;
  }

  .legend-share {
    color: var(--kq-ink-subtle);
    font-size: var(--kq-text-xs);
  }

  .swatch {
    width: 10px;
    height: 10px;
    border-radius: 2px;
  }

  @media (forced-colors: active) {
    .segment, .swatch { forced-color-adjust: none; outline: 1px solid CanvasText; }
  }
</style>
