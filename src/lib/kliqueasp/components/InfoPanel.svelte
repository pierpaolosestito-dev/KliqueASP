<script lang="ts">
  import { tick } from "svelte";
  import type { NeighborhoodDirection } from "../graph/graphVisualization.ts";
  import ProgressiveList from "./ProgressiveList.svelte";
  import ResultListPager from "./ResultListPager.svelte";
  import { describeNeighborhoodRadiusBlocker } from "../graph/analysisReadiness.ts";
  import { hasNodeDetailContent } from "../graph/nodeDetails.ts";

  type Neighbor = {
    id: string;
    label: string;
  };

  type GenericRecord = Record<string, any>;

  // Props dal parent
  export let selectedNode: any = null;
  export let selectedDetails: GenericRecord | null = null;
  export let rootSelectedId: string | null = null;
  export let directedGraph = false;
  export let neighborhoodFocus: {
    rootNodeId: string;
    maxHops: number;
    direction: NeighborhoodDirection;
    nodeCount: number;
    recordCount: number;
    renderedLinkCount: number;
  } | null = null;
  export let totalGraphNodeCount = 0;
  export let neighborIds: Neighbor[] = [];
  export let highlightedNeighbors: Set<string> = new Set();

  export let onBackToRoot: () => void = () => {};
  export let onFocusNeighborhood: (rootNodeId: string, maxHops: number, direction: NeighborhoodDirection) => void = () => {};
  export let onClearNeighborhoodFocus: () => void = () => {};
  export let onViewNeighbor: (id: string) => void = () => {};
  export let onCommitNeighbor: (id: string) => void = () => {};
  export let onOpenData: () => void = () => {};
  /** Closes the node details and returns to the overview of the whole graph. */
  export let onClose: () => void = () => {};

  let neighborhoodRadius: number | undefined = 1;
  let maximumNeighborhoodRadius = 1;
  let neighborhoodRadiusIsValid = true;
  let neighborhoodDirection: NeighborhoodDirection = "weak";
  const neighborPageSize = 50;
  let visibleNeighborLimit = neighborPageSize;
  let genericDetails: Array<{ key: string; label: string; value: any }> = [];
  let previousSelectedNodeId = "";
  let previousNeighborCount = -1;

  $: maximumNeighborhoodRadius = Math.max(1, totalGraphNodeCount);
  $: neighborhoodRadiusBlocker = describeNeighborhoodRadiusBlocker({
    radius: neighborhoodRadius,
    maximum: maximumNeighborhoodRadius
  });
  $: neighborhoodRadiusIsValid = !neighborhoodRadiusBlocker;
  $: selectedNodeId = selectedNode?.id == null ? "" : String(selectedNode.id);
  $: if (selectedNodeId !== previousSelectedNodeId || neighborIds.length !== previousNeighborCount) {
    previousSelectedNodeId = selectedNodeId;
    previousNeighborCount = neighborIds.length;
    visibleNeighborLimit = neighborPageSize;
  }
  $: visibleNeighborIds = neighborIds.slice(0, visibleNeighborLimit);
  $: genericDetails = getGenericDetails(selectedDetails);
  $: hasVisibleNodeDetails = hasNodeDetailContent({
    details: selectedDetails,
    genericDetailCount: genericDetails.length,
    failedImageUrl,
    resolveImageUrl
  });

  function showMoreNeighbors() {
    visibleNeighborLimit += neighborPageSize;
  }

  let showModal = false;
  let modalElement: HTMLDivElement | null = null;
  let modalTrigger: HTMLButtonElement | null = null;

  function openModal(event: MouseEvent) {
    modalTrigger = event.currentTarget as HTMLButtonElement;
    showModal = true;
  }

  function dismissModal(restoreFocus: boolean) {
    if (!showModal) return;
    showModal = false;
    const trigger = modalTrigger;
    modalTrigger = null;
    void tick().then(() => {
      if (restoreFocus && trigger?.isConnected) trigger.focus();
    });
  }

  function closeModal() {
    dismissModal(true);
  }

  async function openDataFromNodeDetails() {
    dismissModal(false);
    await tick();
    onOpenData();
  }

  function handleKeydown(e: KeyboardEvent) {
    if (!showModal) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeModal();
      return;
    }
    if (e.key !== "Tab" || !modalElement) return;

    const focusable = Array.from(modalElement.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter((element) => element.getClientRects().length > 0 && element.getAttribute("aria-hidden") !== "true");
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const activeElement = document.activeElement;

    if (!first || !last) {
      e.preventDefault();
      modalElement.focus();
    } else if (e.shiftKey && (activeElement === first || activeElement === modalElement)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (activeElement === last || activeElement === modalElement)) {
      e.preventDefault();
      first.focus();
    }
  }

  function focusOnMount(node: HTMLElement) {
    node.focus();
  }

  // I campi HTML del dataset (biografia_html, contenuto) vengono renderizzati
  // con {@html}: teniamo solo tag di formattazione e link http(s)/mailto.
  const ALLOWED_TAGS = new Set([
    "a", "b", "blockquote", "br", "code", "div", "em", "h1", "h2", "h3", "h4",
    "h5", "h6", "hr", "i", "li", "ol", "p", "pre", "small", "span", "strong",
    "sub", "sup", "u", "ul"
  ]);

  const DROPPED_TAGS = new Set([
    "script", "style", "iframe", "object", "embed", "template", "noscript",
    "link", "meta", "base", "form", "svg", "math"
  ]);

  function sanitizeHtml(html: string): string {
    const doc = new DOMParser().parseFromString(String(html ?? ""), "text/html");

    const clean = (parent: Node) => {
      for (const child of Array.from(parent.childNodes)) {
        if (child.nodeType === Node.COMMENT_NODE) {
          child.remove();
          continue;
        }

        if (child.nodeType !== Node.ELEMENT_NODE) continue;

        const el = child as Element;
        const tag = el.tagName.toLowerCase();

        if (DROPPED_TAGS.has(tag)) {
          el.remove();
          continue;
        }

        clean(el);

        if (!ALLOWED_TAGS.has(tag)) {
          el.replaceWith(...Array.from(el.childNodes));
          continue;
        }

        const href = tag === "a" ? el.getAttribute("href") ?? "" : "";

        for (const attr of Array.from(el.attributes)) {
          el.removeAttribute(attr.name);
        }

        if (tag === "a" && /^(https?:|mailto:)/i.test(href.trim())) {
          el.setAttribute("href", href.trim());
          el.setAttribute("target", "_blank");
          el.setAttribute("rel", "noopener noreferrer");
        }
      }
    };

    clean(doc.body);
    return doc.body.innerHTML;
  }

  // Alcune immagini del dataset sono URL dell'ottimizzatore Next.js del sito
  // di origine ("/_next/image?url=<originale>&w=..."): usiamo l'URL originale.
  function resolveImageUrl(url: string): string {
    const value = String(url ?? "").trim();
    const match = /^\/_next\/image\?(.*)$/.exec(value);
    if (!match) return value;

    const original = new URLSearchParams(match[1]).get("url");
    return original && /^https?:\/\//i.test(original) ? original : value;
  }

  let failedImageUrl = "";

  function onBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) closeModal();
  }

  function isRenderablePrimitive(value: any) {
    return (
      value !== null &&
      value !== undefined &&
      (typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean")
    );
  }

  function formatKey(key: string) {
    const knownLabels: Record<string, string> = {
      active_from: "Active from",
      active_to: "Active until"
    };
    const knownLabel = knownLabels[key.trim().toLowerCase()];
    if (knownLabel) return knownLabel;

    return key
      .replace(/_/g, " ")
      .replace(/\b\w/g, c => c.toUpperCase());
  }

  function getGenericDetails(details: GenericRecord | null) {
    if (!details) return [];

    const excluded = new Set([
      "tipo",
      "titolo",
      "roles",
      "biografia_html",
      "contenuto",
      "immagine_url"
    ]);

    return Object.entries(details)
      .filter(([key, value]) => !excluded.has(key) && isRenderablePrimitive(value))
      .map(([key, value]) => ({
        key,
        label: formatKey(key),
        value
      }));
  }
</script>

{#if selectedNode}
  <div class="info-panel">
    <div class="info-head">
      <h3 class="info-title">
        <button class="title-btn" type="button" on:click={openModal}>{selectedNode.label}</button>
      </h3>
      <button
        class="info-close"
        type="button"
        aria-label={`Close ${selectedNode.label} and return to the whole graph`}
        title="Close and return to the whole graph"
        on:click={onClose}
      >✕</button>
    </div>

    <p><strong>Degree:</strong> {selectedNode.degree}</p>

    <section class="neighborhood-focus">
      <strong>Neighborhood focus (view only)</strong>
      <label>
        Radius in edges
        <input
          type="number"
          min="1"
          max={maximumNeighborhoodRadius}
          step="1"
          bind:value={neighborhoodRadius}
          aria-invalid={neighborhoodRadiusBlocker ? "true" : undefined}
          aria-describedby={neighborhoodRadiusBlocker ? "neighborhood-radius-blocker" : undefined}
        />
      </label>
      {#if neighborhoodRadiusBlocker}
        <small id="neighborhood-radius-blocker" class="field-error" role="status" aria-live="polite">{neighborhoodRadiusBlocker}</small>
      {/if}
      {#if directedGraph}
        <label>
         Direction
          <select bind:value={neighborhoodDirection}>
            <option value="weak">Weak: follows edges in both directions</option>
            <option value="outgoing">Outgoing</option>
            <option value="incoming">Incoming</option>
          </select>
        </label>
      {/if}
      <button
        type="button"
        aria-describedby={neighborhoodRadiusBlocker ? "neighborhood-radius-blocker" : undefined}
        disabled={!neighborhoodRadiusIsValid}
        on:click={() => neighborhoodRadiusIsValid && onFocusNeighborhood(
          String(selectedNode.id),
          Number(neighborhoodRadius),
          directedGraph ? neighborhoodDirection : "weak"
        )}
      >Isolate this neighborhood</button>
      {#if neighborhoodFocus}
        <small role="status">
          {#if neighborhoodFocus.nodeCount >= totalGraphNodeCount}
            The radius of {neighborhoodFocus.maxHops} edges from {neighborhoodFocus.rootNodeId} ({neighborhoodFocus.direction}) reaches all {totalGraphNodeCount} filtered nodes: this focus does not exclude any nodes.
          {:else}
            View limited to {neighborhoodFocus.nodeCount} of {totalGraphNodeCount} nodes within {neighborhoodFocus.maxHops} edges of {neighborhoodFocus.rootNodeId} ({neighborhoodFocus.direction}).
          {/if}
          Shows {neighborhoodFocus.recordCount} records in {neighborhoodFocus.renderedLinkCount} lines. Analysis and exports still refer to the entire filtered graph.
        </small>
        <button type="button" on:click={onClearNeighborhoodFocus}>Show the whole projection</button>
      {/if}
    </section>

    {#if rootSelectedId && selectedNode.id !== rootSelectedId}
      <button class="back-btn" type="button" on:click={onBackToRoot}>
        Back to the main node
      </button>
    {/if}

    <strong>Neighbors · {neighborIds.length}</strong>
    {#if neighborIds.length === 0}
      <p>No neighbors in the current projection.</p>
      <small>If you expected connections, widen the projection or review the filters in View.</small>
    {:else}
    <ul>
      {#each visibleNeighborIds as n}
        <li style="display:flex; align-items:center; gap:6px;">
          <label style="flex:1; display:flex; align-items:center; gap:6px;">
            <input
              type="checkbox"
              checked={highlightedNeighbors.has(n.id)}
              on:change={(e) => {
                const checked = (e.currentTarget as HTMLInputElement).checked;
                if (checked) onViewNeighbor(n.id);
                else onBackToRoot();
              }}
            />
            {n.label}
          </label>

          <button
            aria-label={`Explore ${n.label}`}
            title="Explore this node"
            type="button"
            on:click={() => onCommitNeighbor(n.id)}
            class="explore-btn"
          >
            →
          </button>
        </li>
      {/each}
    </ul>
    <ResultListPager
      total={neighborIds.length}
      visible={visibleNeighborIds.length}
      pageSize={neighborPageSize}
      label="neighbors"
      showMore={showMoreNeighbors}
    />
    {/if}
  </div>

  {#if showModal}
    <div
      bind:this={modalElement}
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="node-details-title"
      on:click={onBackdropClick}
      on:keydown={handleKeydown}
      tabindex="-1"
      use:focusOnMount
    >
      <div class="modal-card">

        <!-- HEADER -->
        <div class="modal-header" id="node-details-title">
          Node details {selectedNode.label}
        </div>

        <!-- BODY -->
        <div class="modal-body">

          {#if selectedDetails}

            {#if selectedDetails.tipo === "person"}

              {#if selectedDetails.luogo_nascita || selectedDetails.anno_nascita}
                <p>
                  <strong>Birth:</strong>
                  {#if selectedDetails.luogo_nascita}
                    {selectedDetails.luogo_nascita}
                  {/if}
                  {#if selectedDetails.anno_nascita}
                    ({selectedDetails.anno_nascita})
                  {/if}
                </p>
              {/if}

              {#if selectedDetails.anno_morte}
                <p><strong>Death:</strong> {selectedDetails.anno_morte}</p>
              {/if}

              {#if selectedDetails.periodo}
                <p><strong>Period:</strong> {selectedDetails.periodo}</p>
              {/if}

              {#if selectedDetails.description}
                <p><strong>Description:</strong> {selectedDetails.description}</p>
              {/if}

              {#if selectedDetails.roles && selectedDetails.roles.length > 0}
                <hr />
                <p><strong>Professional fields:</strong></p>
                <div class="node-detail-list">
                  <ProgressiveList items={selectedDetails.roles} resetKey={selectedDetails} label="professional fields" let:item={role}>
                    <div class="role-entry">
                      {#if role.professione}
                        <strong>{role.professione}</strong>
                      {/if}

                      {#if role.macro_area || role.sotto_area}
                        —
                        {#if role.macro_area}
                          {role.macro_area}
                        {/if}
                        {#if role.sotto_area}
                          / {role.sotto_area}
                        {/if}
                      {/if}
                    </div>
                  </ProgressiveList>
                </div>
              {/if}

              {#if genericDetails.length > 0}
                <hr />
                <div class="node-detail-list">
                  <ProgressiveList items={genericDetails} resetKey={selectedDetails} label="additional fields" let:item>
                    <p><strong>{item.label}:</strong> {item.value}</p>
                  </ProgressiveList>
                </div>
              {/if}

              {#if selectedDetails.biografia_html}
                <hr />
                <div class="biografia">
                  {@html sanitizeHtml(selectedDetails.biografia_html)}
                </div>
              {/if}

            {:else if selectedDetails.tipo === "place"}

              {#if selectedDetails.immagine_url && resolveImageUrl(selectedDetails.immagine_url) !== failedImageUrl}
                <img
                  src={resolveImageUrl(selectedDetails.immagine_url)}
                  alt={selectedDetails.titolo}
                  class="place-image"
                  on:error={() => (failedImageUrl = resolveImageUrl(selectedDetails?.immagine_url))}
                />
              {/if}

              {#if selectedDetails.citta}
                <p><strong>City:</strong> {selectedDetails.citta}</p>
              {/if}

              {#if selectedDetails.kind}
                <p><strong>Type:</strong> {selectedDetails.kind}</p>
              {/if}

              {#if selectedDetails.description}
                <p><strong>Description:</strong> {selectedDetails.description}</p>
              {/if}

              {#if genericDetails.length > 0}
                <hr />
                <div class="node-detail-list">
                  <ProgressiveList items={genericDetails} resetKey={selectedDetails} label="additional fields" let:item>
                    <p><strong>{item.label}:</strong> {item.value}</p>
                  </ProgressiveList>
                </div>
              {/if}

              {#if selectedDetails.contenuto}
                <div class="contenuto">
                  {@html sanitizeHtml(selectedDetails.contenuto)}
                </div>
              {/if}

            {:else}

              {#if genericDetails.length > 0}
                <div class="node-detail-list">
                  <ProgressiveList items={genericDetails} resetKey={selectedDetails} label="additional fields" let:item>
                    <p><strong>{item.label}:</strong> {item.value}</p>
                  </ProgressiveList>
                </div>
              {/if}

            {/if}
          {/if}

          {#if !hasVisibleNodeDetails}
            <div class="node-details-empty" role="status">
              <p>{selectedDetails ? "This node has no populated detail attributes." : "Detail data for this node is not present in the project."}</p>
              <small>You can map other node fields in Data and configuration.</small>
              <button class="details-data-action" type="button" on:click={openDataFromNodeDetails}>Configure fields in Data</button>
            </div>
          {/if}

        </div>

        <!-- FOOTER -->
        <div class="modal-footer">
          <button class="modal-close" type="button" aria-label={`Close details of ${selectedNode.label}`} title={`Close details of ${selectedNode.label}`} on:click={closeModal}>
            ✕
          </button>
        </div>

      </div>
    </div>
  {/if}
{/if}

<style>
  .info-panel {
    position: absolute;
    top: var(--info-top);
    right: var(--info-right);
    width: var(--info-width);
    max-height: var(--info-max-height);
    overflow-y: auto;
    background: var(--info-bg);
    padding: var(--info-padding);
    border-radius: var(--info-radius);
    z-index: var(--info-z);
  }

  .title-btn {
    display: block;
    text-align: left;
    background: transparent;
    border: none;
    padding: 0;
    margin: 0;
    cursor: pointer;
    color: inherit;
    font: inherit;
    text-decoration: underline;
  }

  .title-btn:focus-visible,
  .modal-close:focus-visible {
    outline: 2px solid var(--focus-color, #2563eb);
    outline-offset: 2px;
  }

  .info-title {
    margin: 0;
    font-size: var(--info-title-size);
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .info-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
  }

  .info-close {
    flex: none;
    border: none;
    background: var(--modal-close-bg, rgba(148, 163, 184, 0.18));
    color: inherit;
    border-radius: 6px;
    width: 26px;
    height: 26px;
    cursor: pointer;
  }

  .info-close:hover {
    background: rgba(148, 163, 184, 0.32);
  }

  .info-close:focus-visible {
    outline: 2px solid var(--focus-color, #2563eb);
    outline-offset: 2px;
  }

  .back-btn {
    margin-bottom: 10px;
    cursor: pointer;
  }

  .neighborhood-focus {
    display: grid;
    gap: 6px;
    margin: 12px 0;
    padding: 8px;
    border: 1px solid rgba(148, 163, 184, 0.35);
    border-radius: 8px;
  }

  .neighborhood-focus label {
    display: grid;
    gap: 4px;
  }

  .neighborhood-focus select {
    max-width: 100%;
    min-width: 0;
  }

  .neighborhood-focus input[type="number"] {
    box-sizing: border-box;
    width: 100%;
    max-width: 100%;
    min-width: 0;
  }

  .neighborhood-focus .field-error {
    color: #991b1b;
    font-weight: 600;
  }

  .explore-btn {
    cursor: pointer;
  }

  .modal-backdrop {
    position: fixed;
    inset: 0;
    background: var(--modal-backdrop);
    z-index: var(--modal-z);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 18px;
  }

  .modal-backdrop:focus-visible {
    outline: 2px solid var(--focus-color, #2563eb);
    outline-offset: -4px;
  }

  .modal-card {
    width: var(--modal-card-width);
    max-height: var(--modal-card-max-height);
    overflow-y: auto;
    background: var(--modal-card-bg);
    border-radius: var(--modal-card-radius);
    padding-bottom: 20px;
  }

  .modal-header {
    padding: 16px;
    font-size: var(--modal-header-size);
    font-weight: 600;
    border-bottom: var(--modal-header-border);
  }

  .modal-body {
    padding: var(--modal-body-padding);
    line-height: var(--modal-line-height);
  }

  .node-detail-list {
    display: grid;
    gap: 4px;
  }

  .node-detail-list :global(p) {
    margin: 2px 0;
  }

  .node-details-empty {
    display: grid;
    justify-items: start;
    gap: 8px;
    margin-top: 10px;
    padding: 10px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    background: #f8fafc;
    color: #334155;
  }

  .node-details-empty p,
  .node-details-empty small {
    margin: 0;
  }

  .details-data-action {
    min-height: 36px;
    padding: 7px 10px;
    border: 1px solid #94a3b8;
    border-radius: 6px;
    background: #fff;
    color: #0f172a;
    cursor: pointer;
  }

  .details-data-action:focus-visible {
    outline: 2px solid var(--focus-color, #2563eb);
    outline-offset: 2px;
  }

  .role-entry {
    overflow-wrap: anywhere;
  }

  .biografia {
    font-size: 14px;
  }

  .place-image {
    width: 100%;
    border-radius: 8px;
    margin-bottom: 12px;
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    padding: var(--modal-footer-padding);
  }

  .modal-close {
    border: none;
    background: var(--modal-close-bg);
    color: var(--modal-close-color);
    border-radius: 8px;
    width: 36px;
    height: 36px;
    cursor: pointer;
  }

  @media (max-width: 600px) {
    .info-panel {
      top: calc(var(--toolbar-top, 10px) + var(--toolbar-height, 180px) + 10px);
      right: 10px;
      width: min(
        calc(var(--info-width, 260px) + var(--info-padding, 12px) + var(--info-padding, 12px)),
        calc(100vw - 20px)
      );
      box-sizing: border-box;
      max-height: min(
        var(--info-max-height, 340px),
        max(120px, calc(100vh - var(--toolbar-top, 10px) - var(--toolbar-height, 180px) - 150px))
      );
      z-index: calc(var(--toolbar-z, 30) - 1);
    }
  }
</style>
