<script lang="ts">
  /**
   * A path drawn as node chips joined by the edge of each step (with its type when known).
   * `edges[i]` joins `nodes[i]` and `nodes[i + 1]`.
   */
  export let nodes: Array<{ id: string; label: string }> = [];
  export let edges: Array<{ label?: string; title?: string }> = [];
  export let directed = true;
  export let ariaLabel = "Path";

  $: description = nodes.map((node) => node.label).join(directed ? " → " : " — ");
</script>

<ol class="path-sequence" aria-label={`${ariaLabel}: ${description}`}>
  {#each nodes as node, index (`${node.id}-${index}`)}
    <li class="path-node" title={node.id}>
      <span class="step-index" aria-hidden="true">{index + 1}</span>
      <span class="node-label">{node.label}</span>
    </li>
    {#if index < nodes.length - 1}
      <li class="path-edge" aria-hidden="true" title={edges[index]?.title ?? edges[index]?.label ?? ""}>
        <span class="edge-line"></span>
        {#if edges[index]?.label}<span class="edge-label">{edges[index].label}</span>{/if}
        <span class="edge-arrow">{directed ? "→" : "—"}</span>
      </li>
    {/if}
  {/each}
</ol>

<style>
  .path-sequence {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    align-items: center;
    margin: 0;
    padding: 0;
    list-style: none;
    font: var(--kq-text-sm)/1.3 var(--kq-font);
  }

  .path-node {
    display: inline-flex;
    gap: 5px;
    align-items: center;
    max-width: 100%;
    padding: 3px 8px 3px 4px;
    border: 1px solid var(--kq-accent);
    border-radius: 999px;
    background: var(--kq-accent-soft);
    color: var(--kq-ink);
  }

  .step-index {
    display: inline-grid;
    place-items: center;
    min-width: 18px;
    height: 18px;
    border-radius: 999px;
    background: var(--kq-accent);
    color: var(--kq-accent-ink);
    font: 650 var(--kq-text-xs)/1 var(--kq-font);
  }

  .node-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .path-edge {
    display: inline-flex;
    gap: 3px;
    align-items: center;
    color: var(--kq-ink-subtle);
    font-size: var(--kq-text-xs);
  }

  .edge-line {
    display: none;
  }

  .edge-label {
    padding: 1px 5px;
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface-sunken);
    color: var(--kq-ink-muted);
  }

  .edge-arrow {
    color: var(--kq-ink-muted);
    font-size: var(--kq-text-md);
  }
</style>
