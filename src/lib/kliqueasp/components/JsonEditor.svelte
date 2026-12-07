<script lang="ts">
  import { onDestroy, onMount, tick } from "svelte";
  import { base } from "$app/paths";
  import { getGraphExampleCatalog } from "../graph/exampleCatalog";
  import { GraphJsonUploadReadError, readGraphJsonUpload } from "../graph/graphJsonUpload.ts";
  import { collectGraphFieldPaths, GRAPH_FIELD_DISCOVERY_SAMPLE_LIMIT, updateGraphAttributeMapping, updateGraphFieldMapping } from "../graph/graphFieldMapping.ts";
  import { getSolverTaskTimeoutSeconds, setSolverTaskTimeoutSeconds } from "../graph/solverTimeoutSetting.ts";
  import { MAX_KLIQUEASP_PROJECT_NAME_LENGTH } from "../graph/projectFile.ts";
  import { buildGraphInputPreview, formatGraphDiagnostic, inspectGraphInput, type GraphInputInspection } from "../graph/graphInputValidation.ts";
  import type { GraphJsonTextInput } from "../graph/graphJsonText.ts";
  import { announceWorkbenchStatus } from "../workbenchAnnouncement.ts";
  import ResultListPager from "./ResultListPager.svelte";
  import SearchableFieldSelect from "./SearchableFieldSelect.svelte";
  import JsonCodeEditor from "./JsonCodeEditor.svelte";
  export let open: boolean = false;
  export let focusReturnTarget: HTMLElement | null = null;

  export let configText: string = "";
  export let datasetText: string = "";
  export let errorMessage: string = "";
  export let errorTechnicalDetails: string = "";
  export let errorInput: GraphJsonTextInput | "" = "";
  export let projectName: string = "Untitled project";
  export let sessionStatus: string = "";

  export let onConfigTextChange: (value: string) => void = () => {};
  export let onDatasetTextChange: (value: string, sourceName?: string) => void = () => {};
  export let onProjectNameChange: (value: string) => void = () => {};
  export let onApply: () => void = () => {};
  export let onCreateProject: () => void = () => {};
  export let onReset: () => void = () => {};
  export let onLoadProject: (project: unknown) => void = () => {};
  export let onSaveProject: () => string | void = () => {};
  export let onClose: () => void = () => {};

  let fileMessage = "";
  let fileError = "";
  let fileErrorDetails = "";
  let projectFileInput: HTMLInputElement | null = null;
  let newProjectButton: HTMLButtonElement | null = null;
  let newProjectCancelButton: HTMLButtonElement | null = null;
  let resetExampleButton: HTMLButtonElement | null = null;
  let resetCancelButton: HTMLButtonElement | null = null;
  let panelElement: HTMLElement | null = null;
  let panelHeading: HTMLHeadingElement | null = null;
  let compactViewport = false;
  let wasOpen = false;
  let showResetConfirmation = false;
  let showNewProjectConfirmation = false;
  const workspaceExamples = getGraphExampleCatalog(base).filter((example) => example.opensWorkspaceExample);

  onMount(() => {
    const mediaQuery = window.matchMedia("(max-width: 600px)");
    const updateCompactViewport = () => {
      compactViewport = mediaQuery.matches;
    };
    updateCompactViewport();
    mediaQuery.addEventListener("change", updateCompactViewport);
    return () => mediaQuery.removeEventListener("change", updateCompactViewport);
  });

  function isInsideClosedDetailsContent(element: HTMLElement): boolean {
    for (let current: HTMLElement | null = element; current; current = current.parentElement) {
      if (!(current instanceof HTMLDetailsElement) || current.open) continue;
      const summary = current.querySelector<HTMLElement>(":scope > summary");
      if (!summary?.contains(element)) return true;
    }
    return false;
  }

  function isVisibleFocusTarget(element: HTMLElement | null): element is HTMLElement {
    if (!element?.isConnected || element.getClientRects().length === 0 || isInsideClosedDetailsContent(element)) {
      return false;
    }

    for (let current: HTMLElement | null = element; current; current = current.parentElement) {
      const style = getComputedStyle(current);
      if (
        current.hidden || current.inert || current.getAttribute("aria-hidden") === "true" ||
        style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0
      ) {
        return false;
      }
    }

    return true;
  }

  function isPanelTabStop(element: HTMLElement): boolean {
    if (!element.isConnected || element.getClientRects().length === 0 || isInsideClosedDetailsContent(element)) {
      return false;
    }

    for (let current: HTMLElement | null = element; current; current = current.parentElement) {
      const style = getComputedStyle(current);
      if (
        current.hidden || current.inert || current.getAttribute("aria-hidden") === "true" ||
        style.display === "none" || style.visibility === "hidden"
      ) {
        return false;
      }
    }

    return element.tabIndex >= 0;
  }

  async function restorePanelFocus() {
    await tick();
    // The app removes `inert` from the background in a MutationObserver after
    // this panel closes. Let that observer run before attempting to focus the
    // control that opened the panel.
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    if (isVisibleFocusTarget(focusReturnTarget)) {
      focusReturnTarget.focus({ preventScroll: true });
      return;
    }

    document.querySelector<HTMLElement>(".app-root .toolbar .toolbar-button:not([disabled])")?.focus({ preventScroll: true });
  }

  function handlePanelKeydown(event: KeyboardEvent) {
    if (!open) return;

    if (event.key === "Escape" && !showResetConfirmation) {
      event.preventDefault();
      onClose();
      return;
    }

    if (event.key !== "Tab" || !compactViewport || !panelElement) return;

    const focusable = [...panelElement.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
    )].filter(isPanelTabStop);
    if (!focusable.length) {
      event.preventDefault();
      panelHeading?.focus({ preventScroll: true });
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const activeElement = document.activeElement;
    if (!panelElement.contains(activeElement)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus({ preventScroll: true });
    } else if (event.shiftKey && (activeElement === first || activeElement === panelHeading)) {
      event.preventDefault();
      last.focus({ preventScroll: true });
    } else if (!event.shiftKey && activeElement === last) {
      event.preventDefault();
      first.focus({ preventScroll: true });
    }
  }

  $: {
    if (open && !wasOpen) {
      wasOpen = true;
      void tick().then(() => {
        if (open) panelHeading?.focus({ preventScroll: true });
      });
    } else if (!open && wasOpen) {
      wasOpen = false;
      void restorePanelFocus();
    }
  }

  function clearFileError() {
    fileError = "";
    fileErrorDetails = "";
  }

  async function requestResetConfirmation() {
    showNewProjectConfirmation = false;
    showResetConfirmation = true;
    await tick();
    resetCancelButton?.focus();
  }

  async function requestNewProjectConfirmation() {
    showResetConfirmation = false;
    showNewProjectConfirmation = true;
    await tick();
    newProjectCancelButton?.focus();
  }

  async function cancelNewProjectConfirmation() {
    showNewProjectConfirmation = false;
    await tick();
    newProjectButton?.focus();
  }

  function handleNewProjectConfirmationKeydown(event: KeyboardEvent) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    void cancelNewProjectConfirmation();
  }

  async function confirmNewProject() {
    showNewProjectConfirmation = false;
    onCreateProject();
    await tick();
    newProjectButton?.focus();
  }

  async function cancelResetConfirmation() {
    showResetConfirmation = false;
    await tick();
    resetExampleButton?.focus();
  }

  function handleResetConfirmationKeydown(event: KeyboardEvent) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    void cancelResetConfirmation();
  }

  async function confirmResetExample() {
    showResetConfirmation = false;
    onReset();
    await tick();
    resetExampleButton?.focus();
  }

  export function openProjectPicker() {
    projectFileInput?.click();
  }

  function requestProjectExport() {
    fileMessage = "";
    clearFileError();
    const status = onSaveProject();
    if (status) fileMessage = status;
  }

  let nodeFieldPaths: string[] = [];
  let edgeFieldPaths: string[] = [];
  let fieldDiscoveryStats = { nodeSampleCount: 0, nodeRecordCount: 0, edgeSampleCount: 0, edgeRecordCount: 0 };
  let inspectedDatasetText = "";
  let inspectionTimer: ReturnType<typeof setTimeout> | null = null;
  let validationTimer: ReturnType<typeof setTimeout> | null = null;
  let inspectedConfigValidationText: string | null = null;
  let inspectedDatasetValidationText: string | null = null;
  let draftValidation: GraphInputInspection | null = null;
  let draftValidationPending = false;
  let showAllDraftDiagnostics = false;
  const DRAFT_DIAGNOSTICS_PAGE_SIZE = 20;
  let visibleDraftDiagnosticLimit = DRAFT_DIAGNOSTICS_PAGE_SIZE;
  const ATTRIBUTE_MAPPING_PAGE_SIZE = 20;
  let visibleNodeAttributeLimit = ATTRIBUTE_MAPPING_PAGE_SIZE;
  let visibleEdgeAttributeLimit = ATTRIBUTE_MAPPING_PAGE_SIZE;
  let nodeMapping: Record<string, any> = {};
  let edgeMapping: Record<string, any> = {};
  let nodeAttributeAlias = "";
  let nodeAttributePath = "";
  let edgeAttributeAlias = "";
  let edgeAttributePath = "";
  $: nodeAttributeAddBlocker = !nodeAttributeAlias.trim() && !nodeAttributePath
    ? "Enter a name and choose the JSON field to map."
    : !nodeAttributeAlias.trim()
      ? "Enter the name of the new node attribute."
      : !nodeAttributePath
        ? "Choose the JSON field to map to the new node attribute."
        : "";
  $: edgeAttributeAddBlocker = !edgeAttributeAlias.trim() && !edgeAttributePath
    ? "Enter a name and choose the JSON field to map."
    : !edgeAttributeAlias.trim()
      ? "Enter the name of the new edge attribute."
      : !edgeAttributePath
        ? "Choose the JSON field to map to the new edge attribute."
        : "";
  const previewPalette = ["#2a9186", "#3978a8", "#8d6bb0", "#c77942", "#568a55", "#b45f72"];

  $: draftPreview = draftValidation?.status !== "error"
    ? buildGraphInputPreview(draftValidation?.previewNodes ?? [], draftValidation?.previewLinks ?? [], draftValidation?.edgeCount ?? 0)
    : buildGraphInputPreview([], [], 0);
  $: additionalDraftDiagnostics = draftValidation?.diagnostics.slice(6) ?? [];
  $: visibleAdditionalDraftDiagnostics = additionalDraftDiagnostics.slice(0, visibleDraftDiagnosticLimit);
  $: nodeFieldSearchOptions = nodeFieldPaths.map((path) => ({ value: path, label: path }));
  $: edgeFieldSearchOptions = edgeFieldPaths.map((path) => ({ value: path, label: path }));
  $: nodeAttributeEntries = Object.entries(nodeMapping.attributes ?? {}).reverse();
  $: edgeAttributeEntries = Object.entries(edgeMapping.attributes ?? {}).reverse();
  $: visibleNodeAttributeEntries = nodeAttributeEntries.slice(0, visibleNodeAttributeLimit);
  $: visibleEdgeAttributeEntries = edgeAttributeEntries.slice(0, visibleEdgeAttributeLimit);
  $: draftPreviewNodes = draftPreview.nodes.map((node, index, nodes) => {
        const hash = [...node.type].reduce((value, character) => value + character.charCodeAt(0), 0);
        const angle = nodes.length === 1 ? 0 : (Math.PI * 2 * index) / nodes.length - Math.PI / 2;
        return {
          ...node,
          x: nodes.length === 1 ? 300 : 300 + Math.cos(angle) * 190,
          y: nodes.length === 1 ? 106 : 106 + Math.sin(angle) * 72,
          color: previewPalette[hash % previewPalette.length]
        };
      });
  $: draftPreviewPositions = new Map(draftPreviewNodes.map((node) => [node.id, node]));
  $: draftPreviewLinks = draftPreview.links;

  $: {
    const currentConfig = parseRecord(configText);
    const graphMapping = isRecord(currentConfig?.graphMapping) ? currentConfig.graphMapping : {};
    nodeMapping = isRecord(graphMapping.node) ? graphMapping.node : {};
    edgeMapping = isRecord(graphMapping.edge) ? graphMapping.edge : {};
  }
  $: multigraphNeedsId = edgeMapping.identity === "multigraph" && !edgeMapping.idField;
  $: solverTaskTimeoutSeconds = getSolverTaskTimeoutSeconds(parseRecord(configText));
  $: if (open && datasetText !== inspectedDatasetText) scheduleFieldInspection(datasetText);
  $: if (open && (configText !== inspectedConfigValidationText || datasetText !== inspectedDatasetValidationText)) {
    scheduleDraftValidation(configText, datasetText);
  }
  $: if (!open && showResetConfirmation) showResetConfirmation = false;

  function isRecord(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
  }

  function parseRecord(text: string): Record<string, any> | null {
    try {
      const parsed: unknown = JSON.parse(text);
      return isRecord(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  function scheduleFieldInspection(text: string) {
    if (inspectionTimer) clearTimeout(inspectionTimer);
    if (text !== inspectedDatasetText) {
      visibleNodeAttributeLimit = ATTRIBUTE_MAPPING_PAGE_SIZE;
      visibleEdgeAttributeLimit = ATTRIBUTE_MAPPING_PAGE_SIZE;
    }
    inspectionTimer = setTimeout(() => {
      const dataset = parseRecord(text);
      nodeFieldPaths = collectGraphFieldPaths(dataset, "nodes");
      const edgeCollection = Array.isArray(dataset?.edges) ? "edges" : "links";
      edgeFieldPaths = collectGraphFieldPaths(dataset, edgeCollection);
      const nodeRecords = Array.isArray(dataset?.nodes) ? dataset.nodes : [];
      const edgeRecords = Array.isArray(dataset?.[edgeCollection]) ? dataset[edgeCollection] : [];
      fieldDiscoveryStats = {
        nodeSampleCount: Math.min(nodeRecords.length, GRAPH_FIELD_DISCOVERY_SAMPLE_LIMIT),
        nodeRecordCount: nodeRecords.length,
        edgeSampleCount: Math.min(edgeRecords.length, GRAPH_FIELD_DISCOVERY_SAMPLE_LIMIT),
        edgeRecordCount: edgeRecords.length
      };
      inspectedDatasetText = text;
      inspectionTimer = null;
    }, 300);
  }

  function scheduleDraftValidation(config: string, dataset: string) {
    if (validationTimer) clearTimeout(validationTimer);
    draftValidationPending = true;
    showAllDraftDiagnostics = false;
    visibleDraftDiagnosticLimit = DRAFT_DIAGNOSTICS_PAGE_SIZE;
    validationTimer = setTimeout(() => {
      draftValidation = inspectGraphInput(config, dataset);
      inspectedConfigValidationText = config;
      inspectedDatasetValidationText = dataset;
      draftValidationPending = false;
      validationTimer = null;
    }, 500);
  }

  function showMoreDraftDiagnostics() {
    visibleDraftDiagnosticLimit += DRAFT_DIAGNOSTICS_PAGE_SIZE;
  }

  function diagnosticTarget(code: string): { id: string; label: string } {
    const normalizedCode = code.toLowerCase();
    if (normalizedCode.includes("node") && normalizedCode.includes("id")) {
      return { id: "mapping-node-id", label: "Go to mapping" };
    }
    if (normalizedCode.includes("node") && normalizedCode.includes("type")) {
      return { id: "mapping-node-type", label: "Go to mapping" };
    }
    if (normalizedCode.includes("endpoint")) {
      return { id: normalizedCode.includes("target") ? "mapping-edge-target" : "mapping-edge-source", label: "Go to mapping" };
    }
    if (normalizedCode.includes("edge") && normalizedCode.includes("id")) {
      return { id: "mapping-edge-id", label: "Go to mapping" };
    }
    if (normalizedCode.includes("edge") && (normalizedCode.includes("identity") || normalizedCode.includes("simple-edge"))) {
      return { id: "mapping-edge-identity", label: "Go to mapping" };
    }
    if (normalizedCode.includes("edge") && normalizedCode.includes("type")) {
      return { id: "mapping-edge-type", label: "Go to mapping" };
    }
    if (normalizedCode.includes("edge") && normalizedCode.includes("direction")) {
      return { id: "mapping-edge-direction", label: "Go to mapping" };
    }
    if (normalizedCode.includes("config-json") || normalizedCode.includes("config-root") || normalizedCode.includes("graph-config")) {
      return { id: "graph-config", label: "Open JSON configuration" };
    }
    if (normalizedCode.includes("capability") || normalizedCode.includes("mapping")) {
      return { id: "advanced-mapping-summary", label: "Review the mapping" };
    }
    return { id: "graph-dataset", label: "Open graph data (JSON)" };
  }

  function focusDiagnostic(code: string) {
    const targetInfo = diagnosticTarget(code);
    if (targetInfo.id === "advanced-mapping-summary") {
      const details = document.getElementById("advanced-mapping") as HTMLDetailsElement | null;
      if (details) details.open = true;
    }
    const target = document.getElementById(targetInfo.id) as HTMLElement | null;
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
    target?.focus({ preventScroll: true });
  }

  function updateMappingField(scope: "node" | "edge", field: string, value: string) {
    const config = parseRecord(configText);
    const dataset = parseRecord(datasetText);
    if (!config) {
      fileError = "Fix the configuration JSON first to edit the mapping.";
      fileErrorDetails = "";
      return;
    }
    try {
      const updated = updateGraphFieldMapping(config, dataset, scope, field, value);
      onConfigTextChange(JSON.stringify(updated, null, 2));
      clearFileError();
      fileMessage = "Mapping updated. Apply the graph to recompute the network.";
    } catch (error) {
      fileError = error instanceof Error ? error.message : "Mapping not updated.";
      fileErrorDetails = "";
    }
  }

  function updateAttributeMapping(scope: "node" | "edge", alias: string, path: string) {
    const config = parseRecord(configText);
    const dataset = parseRecord(datasetText);
    if (!config) {
      fileError = "Fix the configuration JSON first to edit the attributes.";
      fileErrorDetails = "";
      return;
    }
    try {
      const updated = updateGraphAttributeMapping(config, dataset, scope, alias, path);
      onConfigTextChange(JSON.stringify(updated, null, 2));
      clearFileError();
      fileMessage = "Attribute updated. Apply the graph to recompute the analyses.";
    } catch (error) {
      fileError = error instanceof Error ? error.message : "Attribute not updated.";
      fileErrorDetails = "";
    }
  }

  function updateSolverTaskTimeout(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const config = parseRecord(configText);
    if (!input.validity.valid) {
      fileError = "Enter a computation limit between 1 and 300 seconds.";
      fileErrorDetails = "";
      return;
    }
    if (!config) {
      fileError = "Fix the configuration JSON first to edit the computation limit.";
      fileErrorDetails = "";
      return;
    }
    try {
      const updated = setSolverTaskTimeoutSeconds(config, input.valueAsNumber);
      onConfigTextChange(JSON.stringify(updated, null, 2));
      clearFileError();
      fileMessage = "Computation limit updated. Apply the graph to use it.";
    } catch (error) {
      fileError = error instanceof Error ? error.message : "Computation limit not updated.";
      fileErrorDetails = "";
    }
  }

  function addAttributeMapping(scope: "node" | "edge") {
    const alias = scope === "node" ? nodeAttributeAlias : edgeAttributeAlias;
    const path = scope === "node" ? nodeAttributePath : edgeAttributePath;
    if (!path) {
      fileError = "Choose a JSON field to map to the attribute.";
      fileErrorDetails = "";
      return;
    }
    updateAttributeMapping(scope, alias, path);
    if (!fileError) {
      if (scope === "node") {
        visibleNodeAttributeLimit = Math.max(visibleNodeAttributeLimit, ATTRIBUTE_MAPPING_PAGE_SIZE);
        nodeAttributeAlias = "";
        nodeAttributePath = "";
      } else {
        visibleEdgeAttributeLimit = Math.max(visibleEdgeAttributeLimit, ATTRIBUTE_MAPPING_PAGE_SIZE);
        edgeAttributeAlias = "";
        edgeAttributePath = "";
      }
    }
  }

  function showMoreNodeAttributeMappings() {
    visibleNodeAttributeLimit += ATTRIBUTE_MAPPING_PAGE_SIZE;
  }

  function showMoreEdgeAttributeMappings() {
    visibleEdgeAttributeLimit += ATTRIBUTE_MAPPING_PAGE_SIZE;
  }

  async function loadJsonFile(event: Event, kind: "dataset" | "config" | "project") {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    fileMessage = "";
    clearFileError();
    try {
      const parsed = await readGraphJsonUpload(file, kind);
      if (kind === "dataset") {
        onDatasetTextChange(JSON.stringify(parsed, null, 2), file.name.replace(/\.[^.]+$/, ""));
        fileMessage = `Dataset loaded from ${file.name}. Apply the graph to see the changes.`;
      } else if (kind === "config") {
        onConfigTextChange(JSON.stringify(parsed, null, 2));
        fileMessage = `Configuration loaded from ${file.name}. Apply the graph to see the changes.`;
      } else {
        onLoadProject(parsed);
        fileMessage = `Project loaded from ${file.name}.`;
        // Loading a project remounts the keyed GraphApp. Wait for its global
        // status listener before announcing the result.
        await tick();
        announceWorkbenchStatus(fileMessage);
        onClose();
        void restorePanelFocus();
      }
    } catch (error) {
      if (error instanceof SyntaxError) {
        fileError = "The selected file does not contain valid JSON. Fix the syntax and try again.";
        fileErrorDetails = error.message;
      } else if (error instanceof GraphJsonUploadReadError) {
        fileError = error.message;
        fileErrorDetails = error.technicalDetails;
      } else {
        fileError = error instanceof Error ? error.message : "Unable to read the JSON file.";
        fileErrorDetails = "";
      }
    } finally {
      input.value = "";
    }
  }

  onDestroy(() => {
    if (inspectionTimer) clearTimeout(inspectionTimer);
    if (validationTimer) clearTimeout(validationTimer);
  });
</script>

<svelte:window on:keydown={handlePanelKeydown} />

{#if open}
  <aside
    class="json-editor-panel"
    role={compactViewport ? "dialog" : "complementary"}
    aria-modal={compactViewport ? "true" : undefined}
    aria-labelledby="json-editor-heading"
    bind:this={panelElement}
  >
    <div class="json-editor-header">
      <div>
        <p class="eyebrow">KLIQUEASP</p>
        <h1 id="json-editor-heading" tabindex="-1" bind:this={panelHeading}>Data and configuration</h1>
      </div>

      <button
        class="ghost-button"
        type="button"
        on:click={onClose}
      >
        Close
      </button>
    </div>

    <div class="json-editor-body">
      <section class="data-actions" aria-label="Manage projects and data">
        <div class="project-management">
          <div class="project-identity">
            <label class="project-name-field" for="workbench-project-name">
              <span>Project name</span>
              <input
                id="workbench-project-name"
                type="text"
                maxlength={MAX_KLIQUEASP_PROJECT_NAME_LENGTH}
                autocomplete="off"
                value={projectName}
                aria-describedby="project-name-hint"
                on:input={(event) => onProjectNameChange((event.currentTarget as HTMLInputElement).value)}
              />
            </label>
            <p id="project-name-hint" class="project-name-hint">Name included in the exported project file.</p>
          </div>
          <div class="project-file-actions" role="group" aria-label="Project actions">
            <button class="secondary-button" type="button" bind:this={newProjectButton} on:click={requestNewProjectConfirmation}>New project</button>
            <label class="file-button">
              <input type="file" accept=".json,application/json" bind:this={projectFileInput} on:change={(event) => loadJsonFile(event, "project")} />
              Open project
            </label>
            <button class="secondary-button" type="button" on:click={requestProjectExport}>Export project</button>
          </div>
        </div>
        <div class="source-data-actions" role="group" aria-label="Load data and configuration">
          <label class="file-button">
            <input type="file" accept=".json,application/json" on:change={(event) => loadJsonFile(event, "dataset")} />
           Load JSON dataset
          </label>
          <label class="file-button">
            <input type="file" accept=".json,application/json" on:change={(event) => loadJsonFile(event, "config")} />
           Load configuration
          </label>
        </div>
        {#if showNewProjectConfirmation}
          <div
            class="reset-confirmation"
            role="group"
            aria-labelledby="new-project-confirmation-title"
            aria-describedby="new-project-confirmation-description"
            aria-live="polite"
          >
            <strong id="new-project-confirmation-title">Create an empty project?</strong>
            <span id="new-project-confirmation-description">The current name, data, and configuration will be replaced. Export the project to keep a copy.</span>
            <div class="reset-confirmation-actions">
              <button bind:this={newProjectCancelButton} class="secondary-button" type="button" on:click={cancelNewProjectConfirmation} on:keydown={handleNewProjectConfirmationKeydown}>Cancel</button>
              <button type="button" on:click={confirmNewProject} on:keydown={handleNewProjectConfirmationKeydown}>Create empty project</button>
            </div>
          </div>
        {/if}
        <p
          class="session-status"
          class:has-message={Boolean(sessionStatus.trim())}
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >{sessionStatus.trim()}</p>
        <p
          class="file-message"
          class:has-message={Boolean(fileMessage.trim())}
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >{fileMessage.trim()}</p>
        {#if fileError}
          <div class="file-error">
            <p role="alert">{fileError}</p>
            {#if fileErrorDetails}
              <details>
                <summary>Technical details</summary>
                <pre>{fileErrorDetails}</pre>
              </details>
            {/if}
          </div>
        {/if}
        <p class="file-hint">A project contains the dataset and the JSON configuration. Loading individual files prepares them in the editor; use <strong>Apply graph</strong> to update the network.</p>
        <details class="example-list">
          <summary>Open an example in a new tab</summary>
          <div>
            {#each workspaceExamples as example (example.id)}
              <a class="example-link" href={example.href} target="_blank" rel="noopener">
                <strong>{example.title}</strong>
                <small>{example.description}</small>
              </a>
            {/each}
          </div>
        </details>
      </section>

      <section
        class="input-validation"
        class:error={draftValidation?.status === "error"}
        class:warning={draftValidation?.status === "warning"}
        aria-labelledby="input-validation-title"
      >
        <div class="validation-heading">
          <strong id="input-validation-title">Check before applying</strong>
          <span
            class="validation-state"
            class:has-message={Boolean(draftValidationPending || draftValidation)}
            class:pending={draftValidationPending}
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {#if draftValidationPending}
              Checking…
            {:else if draftValidation?.status === "ready"}
              Ready
            {:else if draftValidation?.status === "warning"}
              Ready with warnings
            {:else if draftValidation?.status === "error"}
              Needs fixing
            {/if}
          </span>
        </div>
        {#if draftValidationPending}
          <p>Checking structure, mapping, and links once editing stops.</p>
        {:else if draftValidation}
          {#if draftValidation.nodeCount !== null && draftValidation.edgeCount !== null}
            <p>{draftValidation.nodeCount} nodes and {draftValidation.edgeCount} edge records in the dataset.</p>
            <p>
              {draftValidation.direction === "directed" ? "Directed" : "Undirected"} network;
              recognized types: {draftValidation.nodeTypeCount} {draftValidation.nodeTypeCount === 1 ? "node type" : "node types"}
              and {draftValidation.edgeTypeCount} {draftValidation.edgeTypeCount === 1 ? "edge type" : "edge types"};
              attributi opzionali mappati: {draftValidation.mappedAttributeCount} {draftValidation.mappedAttributeCount === 1 ? "attributo" : "attributi"}.
            </p>
          {:else}
            <p>Counts will be available once both JSONs are readable.</p>
          {/if}
          {#if draftValidation.errorCount > 0 || draftValidation.warningCount > 0}
            <p class="validation-counts">
              {#if draftValidation.errorCount > 0}{draftValidation.errorCount} {draftValidation.errorCount === 1 ? "blocking error" : "blocking errors"}{/if}
              {#if draftValidation.errorCount > 0 && draftValidation.warningCount > 0} · {/if}
              {#if draftValidation.warningCount > 0}{draftValidation.warningCount} {draftValidation.warningCount === 1 ? "warning" : "warnings"}{/if}
            </p>
            <ul class="validation-list">
              {#each draftValidation.diagnostics.slice(0, 6) as diagnostic}
                <li class:error={diagnostic.severity === "error"}>
                  <span>{formatGraphDiagnostic(diagnostic)}</span>
                  <button type="button" class="text-button" on:click={() => focusDiagnostic(diagnostic.code)}>
                    {diagnosticTarget(diagnostic.code).label}
                  </button>
                </li>
              {/each}
            </ul>
            {#if additionalDraftDiagnostics.length > 0}
              <details class="more-diagnostics" bind:open={showAllDraftDiagnostics}>
                <summary>Show {additionalDraftDiagnostics.length} more diagnostics</summary>
                {#if showAllDraftDiagnostics}
                  <ul class="validation-list">
                    {#each visibleAdditionalDraftDiagnostics as diagnostic}
                      <li class:error={diagnostic.severity === "error"}>
                        <span>{formatGraphDiagnostic(diagnostic)}</span>
                        <button type="button" class="text-button" on:click={() => focusDiagnostic(diagnostic.code)}>
                          {diagnosticTarget(diagnostic.code).label}
                        </button>
                      </li>
                    {/each}
                  </ul>
                  <ResultListPager
                    total={additionalDraftDiagnostics.length}
                    visible={visibleAdditionalDraftDiagnostics.length}
                    pageSize={DRAFT_DIAGNOSTICS_PAGE_SIZE}
                    label="additional diagnostics"
                    showMore={showMoreDraftDiagnostics}
                  />
                {/if}
              </details>
            {/if}
          {:else}
            <p>The graph structure and references are valid.</p>
          {/if}
          {#if draftValidation.status !== "error" && draftValidation.nodeCount !== null}
            {#if draftValidation.nodeCount > 0}
              <figure class="draft-preview">
                <figcaption>{draftPreview.totalNodeCount > draftPreview.nodes.length ? "Approximate draft preview" : "Preview of the network to apply"}</figcaption>
                <svg viewBox="0 0 600 212" role="img" aria-label={`Draft preview: ${draftPreview.nodes.length} nodes and ${draftPreviewLinks.length} edges shown out of ${draftPreview.totalNodeCount} nodes and ${draftPreview.datasetEdgeCount} edge records`}>
                  <defs>
                    <marker id="draft-preview-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth">
                      <path d="M 0 0 L 8 4 L 0 8 z" fill="#75859a" />
                    </marker>
                  </defs>
                  {#each draftPreviewLinks as link (link.id)}
                    {@const source = draftPreviewPositions.get(link.source)}
                    {@const target = draftPreviewPositions.get(link.target)}
                    {#if source && target}
                      <line
                        x1={source.x}
                        y1={source.y}
                        x2={target.x}
                        y2={target.y}
                        stroke="#75859a"
                        stroke-width="1.5"
                        stroke-opacity="0.7"
                        marker-end={link.directed ? "url(#draft-preview-arrow)" : undefined}
                      >
                        <title>{[link.type, link.id].filter(Boolean).join(" · ") || "Edge"}</title>
                      </line>
                    {/if}
                  {/each}
                  {#each draftPreviewNodes as node (node.id)}
                    <g>
                      <circle cx={node.x} cy={node.y} r="7" fill={node.color} stroke="#e2e8f0" stroke-width="2">
                        <title>{[node.label, node.type, `ID ${node.id}`].filter(Boolean).join(" · ")}</title>
                      </circle>
                      {#if draftPreviewNodes.length <= 18}
                        <text x={node.x + 10} y={node.y + 3.5}>{node.label}</text>
                      {/if}
                    </g>
                  {/each}
                </svg>
                {#if draftPreviewNodes.length > 18}<small>Labels hidden to keep the preview readable; hover over nodes to read the details.</small>{/if}
                {#if draftPreview.totalNodeCount > draftPreview.nodes.length}
                  <small>Deterministic sample distributed across the records: {draftPreview.nodes.length} nodes out of {draftPreview.totalNodeCount}; it does not represent the complete network.</small>
                {/if}
                {#if draftPreview.sampleLinkCount > draftPreviewLinks.length}
                  <small>Showing {draftPreviewLinks.length} of {draftPreview.sampleLinkCount} edges between the sampled nodes.</small>
                {/if}
                {#if draftPreview.totalNodeCount > draftPreview.nodes.length || draftPreview.datasetEdgeCount !== draftPreview.sampleLinkCount}
                  <small>The dataset contains {draftPreview.datasetEdgeCount} edge records; the active network does not change until you apply the draft.</small>
                {/if}
              </figure>
            {/if}
          {/if}
        {/if}
      </section>

      <section class="mapping-section" aria-labelledby="mapping-title">
        <h2 id="mapping-title">Quick mapping</h2>
        <p>Map the most common JSON fields. Other attributes remain editable in the advanced editor.</p>
        <div class="mapping-grid">
          <label>Node ID
            <SearchableFieldSelect id="mapping-node-id" value={nodeMapping.idField ?? ""} options={nodeFieldSearchOptions} ariaLabel="Search for the node ID field" emptyOptionLabel="Automatic / root" on:change={(event) => updateMappingField("node", "idField", event.detail.value)} />
          </label>
          <label>Node label
            <SearchableFieldSelect id="mapping-node-label" value={nodeMapping.labelField ?? ""} options={nodeFieldSearchOptions} ariaLabel="Search for the node label field" emptyOptionLabel="Node ID" on:change={(event) => updateMappingField("node", "labelField", event.detail.value)} />
          </label>
          <label>Node type
            <SearchableFieldSelect id="mapping-node-type" value={nodeMapping.typeField ?? ""} options={nodeFieldSearchOptions} ariaLabel="Search for the node type field" emptyOptionLabel="No type" on:change={(event) => updateMappingField("node", "typeField", event.detail.value)} />
          </label>
          <label>Node group
            <SearchableFieldSelect id="mapping-node-group" value={nodeMapping.groupFields?.[0] ?? ""} options={nodeFieldSearchOptions} ariaLabel="Search for the node group field" emptyOptionLabel="No group" on:change={(event) => updateMappingField("node", "groupFields", event.detail.value)} />
          </label>
          <label>Edge source
            <SearchableFieldSelect id="mapping-edge-source" value={edgeMapping.sourceField ?? ""} options={edgeFieldSearchOptions} ariaLabel="Search for the edge source field" emptyOptionLabel="Source field" on:change={(event) => updateMappingField("edge", "sourceField", event.detail.value)} />
          </label>
          <label>Edge target
            <SearchableFieldSelect id="mapping-edge-target" value={edgeMapping.targetField ?? ""} options={edgeFieldSearchOptions} ariaLabel="Search for the edge target field" emptyOptionLabel="Target field" on:change={(event) => updateMappingField("edge", "targetField", event.detail.value)} />
          </label>
          <label>Edge record ID
            <SearchableFieldSelect id="mapping-edge-id" value={edgeMapping.idField ?? ""} options={edgeFieldSearchOptions} ariaLabel="Search for the edge record ID field" emptyOptionLabel="Generate local IDs" on:change={(event) => updateMappingField("edge", "idField", event.detail.value)} />
          </label>
          <label>Edge type
            <SearchableFieldSelect id="mapping-edge-type" value={edgeMapping.typeField ?? ""} options={edgeFieldSearchOptions} ariaLabel="Search for the edge type field" emptyOptionLabel="No type" on:change={(event) => updateMappingField("edge", "typeField", event.detail.value)} />
          </label>
          <label>Direction
            <select id="mapping-edge-direction" value={edgeMapping.direction ?? "undirected"} on:change={(event) => updateMappingField("edge", "direction", (event.currentTarget as HTMLSelectElement).value)}>
              <option value="undirected">Undirected</option>
              <option value="directed">Directed</option>
            </select>
          </label>
          <label>Parallel edges
            <select id="mapping-edge-identity" value={edgeMapping.identity ?? "simple"} on:change={(event) => updateMappingField("edge", "identity", (event.currentTarget as HTMLSelectElement).value)}>
              <option value="simple">Simplify per pair</option>
              <option value="multigraph">Keep every record</option>
            </select>
          </label>
        </div>
        {#if inspectedDatasetText !== datasetText}
          <small class="mapping-status">Detecting fields…</small>
        {:else}
          <small class="mapping-status">Found {nodeFieldPaths.length} node fields and {edgeFieldPaths.length} edge fields.</small>
        {/if}
        {#if inspectedDatasetText === datasetText && (fieldDiscoveryStats.nodeSampleCount < fieldDiscoveryStats.nodeRecordCount || fieldDiscoveryStats.edgeSampleCount < fieldDiscoveryStats.edgeRecordCount)}
          <small class="mapping-warning">
            Detection sampled across {fieldDiscoveryStats.nodeSampleCount}/{fieldDiscoveryStats.nodeRecordCount} nodes and {fieldDiscoveryStats.edgeSampleCount}/{fieldDiscoveryStats.edgeRecordCount} edges. A field present only outside the sample can be mapped in the advanced JSON editor.
          </small>
        {/if}
        {#if multigraphNeedsId}
          <small class="mapping-warning">Map a unique ID per edge to keep parallel records in multigraph mode.</small>
        {/if}
        <details id="advanced-mapping" class="advanced-mapping">
          <summary id="advanced-mapping-summary" tabindex="-1">Optional fields and attributes</summary>
          <div class="advanced-mapping-body">
            <p>Map here the fields used by analyses, constraints, and scenarios. Keep the aliases required by the existing configuration.</p>
            <div class="mapping-grid">
              <label>Node role
                <SearchableFieldSelect id="mapping-node-role" value={nodeMapping.roleField ?? ""} options={nodeFieldSearchOptions} ariaLabel="Search for the node role field" emptyOptionLabel="No role" on:change={(event) => updateMappingField("node", "roleField", event.detail.value)} />
              </label>
              <label>Node removal cost
                <SearchableFieldSelect id="mapping-node-removal-cost" value={nodeMapping.removalCostField ?? ""} options={nodeFieldSearchOptions} ariaLabel="Search for the node removal cost field" emptyOptionLabel="No cost" on:change={(event) => updateMappingField("node", "removalCostField", event.detail.value)} />
              </label>
              <label>Edge weight
                <SearchableFieldSelect id="mapping-edge-weight" value={edgeMapping.weightField ?? ""} options={edgeFieldSearchOptions} ariaLabel="Search for the edge weight field" emptyOptionLabel="No weight" on:change={(event) => updateMappingField("edge", "weightField", event.detail.value)} />
              </label>
              <label>Edge confidence
                <SearchableFieldSelect id="mapping-edge-confidence" value={edgeMapping.confidenceField ?? ""} options={edgeFieldSearchOptions} ariaLabel="Search for the edge confidence field" emptyOptionLabel="No confidence" on:change={(event) => updateMappingField("edge", "confidenceField", event.detail.value)} />
              </label>
              <label>Edge source (provenance)
                <SearchableFieldSelect id="mapping-edge-provenance" value={edgeMapping.provenanceField ?? ""} options={edgeFieldSearchOptions} ariaLabel="Search for the edge provenance field" emptyOptionLabel="No source" on:change={(event) => updateMappingField("edge", "provenanceField", event.detail.value)} />
              </label>
              <label>Edge removal cost
                <SearchableFieldSelect id="mapping-edge-removal-cost" value={edgeMapping.removalCostField ?? ""} options={edgeFieldSearchOptions} ariaLabel="Search for the edge removal cost field" emptyOptionLabel="No cost" on:change={(event) => updateMappingField("edge", "removalCostField", event.detail.value)} />
              </label>
              <label>Edge validity start
                <SearchableFieldSelect id="mapping-edge-validity-from" value={edgeMapping.validity?.fromField ?? ""} options={edgeFieldSearchOptions} ariaLabel="Search for the edge validity start field" emptyOptionLabel="No start" on:change={(event) => updateMappingField("edge", "validity.fromField", event.detail.value)} />
              </label>
              <label>Edge validity end
                <SearchableFieldSelect id="mapping-edge-validity-to" value={edgeMapping.validity?.toField ?? ""} options={edgeFieldSearchOptions} ariaLabel="Search for the edge validity end field" emptyOptionLabel="No end" on:change={(event) => updateMappingField("edge", "validity.toField", event.detail.value)} />
              </label>
              <label>Numeric unit of intervals
                <select value={edgeMapping.validity?.numericUnit ?? ""} on:change={(event) => updateMappingField("edge", "validity.numericUnit", (event.currentTarget as HTMLSelectElement).value)}>
                  <option value="">Detect / ISO dates</option>
                  <option value="milliseconds">Milliseconds</option>
                  <option value="seconds">Seconds</option>
                  <option value="minutes">Minutes</option>
                  <option value="hours">Hours</option>
                  <option value="days">Days</option>
                </select>
              </label>
            </div>

            <section class="attribute-mappings" aria-label="Mapped attributes">
              <h3>Node attributes</h3>
              {#each visibleNodeAttributeEntries as [alias, path], attributeIndex (alias)}
                <div class="attribute-row">
                  <span title={alias}>{alias}</span>
                  <SearchableFieldSelect id={`mapping-node-attribute-${attributeIndex}`} value={String(path ?? "")} options={nodeFieldSearchOptions} ariaLabel={`Field for node attribute ${alias}`} emptyOptionLabel="Remove mapping" on:change={(event) => updateAttributeMapping("node", alias, event.detail.value)} />
                  <button type="button" class="remove-attribute" aria-label={`Remove node attribute ${alias}`} title={`Remove node attribute ${alias}`} on:click={() => updateAttributeMapping("node", alias, "")}>×</button>
                </div>
              {/each}
              <ResultListPager
                total={nodeAttributeEntries.length}
                visible={visibleNodeAttributeEntries.length}
                pageSize={ATTRIBUTE_MAPPING_PAGE_SIZE}
                label="node attributes"
                showMore={showMoreNodeAttributeMappings}
              />
              <div class="attribute-add">
                <input aria-label="Name of the new node attribute" placeholder="Attribute name" bind:value={nodeAttributeAlias} required />
                <SearchableFieldSelect id="mapping-node-new-attribute-path" bind:value={nodeAttributePath} options={nodeFieldSearchOptions} ariaLabel="JSON field for the new node attribute" emptyOptionLabel="Choose JSON field" required />
                <button type="button" aria-describedby={nodeAttributeAddBlocker ? "mapping-node-add-blocker" : undefined} on:click={() => addAttributeMapping("node")} disabled={Boolean(nodeAttributeAddBlocker)}>Add node attribute</button>
                {#if nodeAttributeAddBlocker}<small id="mapping-node-add-blocker" class="field-note" role="status" aria-live="polite">{nodeAttributeAddBlocker}</small>{/if}
              </div>
            </section>

            <section class="attribute-mappings" aria-label="Edge attributes">
              <h3>Edge attributes</h3>
              {#each visibleEdgeAttributeEntries as [alias, path], attributeIndex (alias)}
                <div class="attribute-row">
                  <span title={alias}>{alias}</span>
                  <SearchableFieldSelect id={`mapping-edge-attribute-${attributeIndex}`} value={String(path ?? "")} options={edgeFieldSearchOptions} ariaLabel={`Field for edge attribute ${alias}`} emptyOptionLabel="Remove mapping" on:change={(event) => updateAttributeMapping("edge", alias, event.detail.value)} />
                  <button type="button" class="remove-attribute" aria-label={`Remove edge attribute ${alias}`} title={`Remove edge attribute ${alias}`} on:click={() => updateAttributeMapping("edge", alias, "")}>×</button>
                </div>
              {/each}
              <ResultListPager
                total={edgeAttributeEntries.length}
                visible={visibleEdgeAttributeEntries.length}
                pageSize={ATTRIBUTE_MAPPING_PAGE_SIZE}
                label="edge attributes"
                showMore={showMoreEdgeAttributeMappings}
              />
              <div class="attribute-add">
                <input aria-label="Name of the new edge attribute" placeholder="Attribute name" bind:value={edgeAttributeAlias} required />
                <SearchableFieldSelect id="mapping-edge-new-attribute-path" bind:value={edgeAttributePath} options={edgeFieldSearchOptions} ariaLabel="JSON field for the new edge attribute" emptyOptionLabel="Choose JSON field" required />
                <button type="button" aria-describedby={edgeAttributeAddBlocker ? "mapping-edge-add-blocker" : undefined} on:click={() => addAttributeMapping("edge")} disabled={Boolean(edgeAttributeAddBlocker)}>Add edge attribute</button>
                {#if edgeAttributeAddBlocker}<small id="mapping-edge-add-blocker" class="field-note" role="status" aria-live="polite">{edgeAttributeAddBlocker}</small>{/if}
              </div>
            </section>
          </div>
        </details>
      </section>

      <details class="compute-options">
        <summary>Computation options</summary>
        <div class="compute-options-body">
          <label for="solver-task-timeout">Maximum time per analysis</label>
          <div class="timeout-input-row">
            <input
              id="solver-task-timeout"
              type="number"
              min="1"
              max="300"
              step="any"
              value={solverTaskTimeoutSeconds}
              aria-describedby="solver-task-timeout-help"
              on:change={updateSolverTaskTimeout}
            />
            <span>seconds</span>
          </div>
          <p id="solver-task-timeout-help">From 1 to 300 seconds. If the limit expires, the result is marked as incomplete.</p>
        </div>
      </details>

      <section class="json-editor-section">
        <label for="graph-config">JSON configuration</label>
        <JsonCodeEditor
          id="graph-config"
          ariaLabel="JSON configuration"
          value={configText}
          invalid={errorInput === "configurazione"}
          describedBy={errorInput === "configurazione" ? "graph-apply-error" : undefined}
          onValueChange={onConfigTextChange}
        />
      </section>

      <section class="json-editor-section">
        <label for="graph-dataset">Graph data (JSON)</label>
        <JsonCodeEditor
          id="graph-dataset"
          ariaLabel="Graph data (JSON)"
          value={datasetText}
          invalid={errorInput === "dataset"}
          describedBy={errorInput === "dataset" ? "graph-apply-error" : undefined}
          onValueChange={onDatasetTextChange}
        />
      </section>

      {#if errorMessage}
        <div id="graph-apply-error" class="error-box" role="alert">
          <strong>The graph was not applied</strong>
          <span>{errorMessage}</span>
          {#if errorTechnicalDetails}
            <details>
              <summary>Technical details</summary>
              <pre>{errorTechnicalDetails}</pre>
            </details>
          {/if}
        </div>
      {/if}
    </div>

    <div class="json-editor-actions">
      <button type="button" on:click={onApply}>
        Apply graph
      </button>

      <button
        class="secondary-button"
        type="button"
        bind:this={resetExampleButton}
        on:click={requestResetConfirmation}
      >
        Ripristina esempio iniziale
      </button>
      {#if showResetConfirmation}
        <div
          class="reset-confirmation"
          role="group"
          aria-labelledby="reset-example-title"
          aria-describedby="reset-example-description"
          aria-live="polite"
        >
          <strong id="reset-example-title">Replace the current network?</strong>
          <span id="reset-example-description">The dataset and configuration will be replaced with the initial example. Export the project to keep a copy.</span>
          <div class="reset-confirmation-actions">
            <button bind:this={resetCancelButton} class="secondary-button" type="button" on:click={cancelResetConfirmation} on:keydown={handleResetConfirmationKeydown}>Cancel</button>
            <button type="button" on:click={confirmResetExample} on:keydown={handleResetConfirmationKeydown}>Replace with the example</button>
          </div>
        </div>
      {/if}
    </div>
  </aside>
{/if}

<style>
  .json-editor-panel {
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 100;
    width: 420px;
    height: 100vh;
    height: 100dvh;
    box-sizing: border-box;
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    overflow: hidden;
    background: rgba(15, 23, 42, 0.96);
    color: #e5e7eb;
    font: 13px/1.4 Arial, Helvetica, sans-serif;
    border-right: 1px solid rgba(148, 163, 184, 0.25);
    box-shadow: 14px 0 40px rgba(0, 0, 0, 0.35);
  }

  .json-editor-panel :global(button),
  .json-editor-panel :global(input),
  .json-editor-panel :global(select) { font-family: inherit; }

  .json-editor-header {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    align-items: flex-start;
  }

  .json-editor-header h1 {
    margin: 0;
    font-size: 19px;
    line-height: 1.2;
  }

  .eyebrow { margin: 0 0 5px; color: #94a3b8; font-size: 9px; font-weight: 750; letter-spacing: .12em; }

  .json-editor-body {
    min-height: 0;
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 14px;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .data-actions { display: flex; flex-direction: column; gap: 9px; padding: 11px; border: 1px solid rgba(148, 163, 184, .2); border-radius: 11px; background: rgba(30, 41, 59, .62); }
  .data-actions > .reset-confirmation { width: 100%; flex: initial; }
  .project-management { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; }
  .project-identity { min-width: 0; }
  .project-file-actions { display: flex; flex-wrap: wrap; align-items: stretch; justify-content: stretch; gap: 8px; }
  .project-file-actions :global(button), .project-file-actions .file-button { flex: 1 1 118px; min-width: 0; min-height: 40px; padding: 8px 10px; border: 1px solid rgba(148, 163, 184, .3); border-radius: 8px; font-size: 12px; }
  .source-data-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; padding-top: 9px; border-top: 1px solid rgba(148, 163, 184, .16); }
  .project-name-field { display: grid; gap: 6px; color: #f1f5f9; font-size: 12px; font-weight: 700; }
  .project-name-field input { width: 100%; min-height: 40px; box-sizing: border-box; padding: 8px 10px; border: 1px solid rgba(148, 163, 184, .42); border-radius: 8px; background: rgba(15, 23, 42, .82); color: #f8fafc; font: inherit; font-size: 14px; font-weight: 500; }
  .project-name-field input:focus-visible { outline: 3px solid rgba(56, 189, 248, .32); outline-offset: 2px; }
  .project-name-hint { margin: 5px 0 0; color: #c1ccda; font-size: 11px; line-height: 1.4; }
  .file-button { position: relative; display: inline-flex; justify-content: center; align-items: center; min-height: 36px; padding: 7px 9px; box-sizing: border-box; border: 1px solid rgba(148, 163, 184, .26); border-radius: 8px; background: rgba(148, 163, 184, .12); color: #e2e8f0; cursor: pointer; font-size: 11px; font-weight: 650; text-align: center; }
  .file-button:hover { background: rgba(148, 163, 184, .2); }
  .file-button:focus-within { outline: 3px solid rgba(56, 189, 248, .32); outline-offset: 2px; }
  .file-button input { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }
  .data-actions > :global(button) { min-height: 36px; padding: 7px 9px; border: 1px solid rgba(148, 163, 184, .26); border-radius: 8px; font-size: 11px; }
  .file-message, .file-error, .file-hint, .session-status { width: 100%; margin: 0; font-size: 11px; line-height: 1.45; }
  .session-status { color: #a7f3d0; }
  .file-message { color: #a7f3d0; }
  .session-status:not(.has-message), .file-message:not(.has-message) {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
    font-size: 0;
    line-height: 0;
  }
  .file-error { color: #fecaca; }
  .file-error p { margin: 0; }
  .file-error details { color: #fee2e2; }
  .file-error summary { width: fit-content; cursor: pointer; font-weight: 650; }
  .file-error summary:focus-visible { outline: 2px solid #7dd3fc; outline-offset: 3px; }
  .file-error pre { max-height: 120px; margin: 5px 0 0; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; color: #fecaca; font: inherit; font-size: 10px; }
  .file-hint { color: #aab7c8; }

  .input-validation { display: flex; flex-direction: column; gap: 7px; padding: 11px; border: 1px solid rgba(52, 211, 153, .3); border-radius: 11px; background: rgba(6, 78, 59, .28); }
  .input-validation.error { border-color: rgba(248, 113, 113, .58); background: rgba(127, 29, 29, .24); }
  .input-validation.warning { border-color: rgba(251, 191, 36, .48); background: rgba(120, 53, 15, .2); }
  .validation-heading { display: flex; justify-content: space-between; align-items: center; gap: 10px; color: #f8fafc; font-size: 11px; }
  .validation-state { flex: 0 0 auto; color: #a7f3d0; font-size: 10px; font-weight: 700; }
  .validation-state:not(.has-message) {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
    font-size: 0;
    line-height: 0;
  }
  .validation-state.pending { color: #cbd5e1; }
  .input-validation.error .validation-state { color: #fecaca; }
  .input-validation.warning .validation-state { color: #fde68a; }
  .input-validation > p { margin: 0; color: #cbd5e1; font-size: 10px; line-height: 1.45; }
  .draft-preview { margin: 2px 0 0; padding: 7px; border: 1px solid rgba(148, 163, 184, .22); border-radius: 8px; background: rgba(2, 6, 23, .28); }
  .draft-preview figcaption { margin-bottom: 4px; color: #e2e8f0; font-size: 10px; font-weight: 700; }
  .draft-preview svg { display: block; width: 100%; max-height: 180px; overflow: visible; }
  .draft-preview text { fill: #e2e8f0; font: 10px Arial, Helvetica, sans-serif; }
  .draft-preview small { display: block; color: #94a3b8; font-size: 9px; }
  .input-validation .validation-counts { color: #fcd78b; font-weight: 700; }
  .input-validation.error .validation-counts { color: #fecaca; }
  .validation-list { display: flex; flex-direction: column; gap: 6px; max-height: 24vh; overflow: auto; margin: 0; padding: 0 2px 0 16px; }
  .validation-list li { padding-left: 2px; color: #e2e8f0; font-size: 10px; line-height: 1.45; }
  .validation-list li.error { color: #fecaca; }
  .validation-list .text-button { margin-left: 4px; padding: 2px 4px; border: 1px solid rgba(148, 163, 184, .26); border-radius: 5px; background: transparent; color: #bae6fd; font-size: 9px; cursor: pointer; }
  .validation-list .text-button:focus-visible { outline: 2px solid #38bdf8; outline-offset: 2px; }
  .more-diagnostics > summary { color: #bae6fd; font-size: 10px; cursor: pointer; }
  .more-diagnostics .validation-list { margin-top: 7px; }

  .mapping-section { display: flex; flex-direction: column; gap: 8px; padding: 12px; border: 1px solid rgba(148, 163, 184, .2); border-radius: 11px; background: rgba(30, 41, 59, .36); }
  .mapping-section > h2 { margin: 0; color: #f8fafc; font-size: 13px; }
  .mapping-section > p { margin: 0; color: #aab7c8; font-size: 10px; line-height: 1.4; }
  .mapping-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .mapping-grid label { display: flex; flex-direction: column; gap: 4px; min-width: 0; color: #dbe4ee; font-size: 10px; font-weight: 650; }
  .mapping-grid select, :global(.mapping-grid .searchable-node-select input) { box-sizing: border-box; width: 100%; min-width: 0; min-height: 32px; padding: 5px 7px; border: 1px solid rgba(148, 163, 184, .3); border-radius: 7px; background: #0f172a; color: #e2e8f0; font: 10px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace; }
  .mapping-status { color: #94a3b8; font-size: 10px; }
  .mapping-warning { color: #fcd78b; font-size: 10px; line-height: 1.4; }
  .advanced-mapping { margin-top: 2px; border-top: 1px solid rgba(148, 163, 184, .17); padding-top: 8px; }
  .advanced-mapping > summary { display: inline-flex; align-items: center; min-height: 28px; color: #c5d4e3; cursor: pointer; font-size: 10px; font-weight: 700; }
  .advanced-mapping-body { display: flex; flex-direction: column; gap: 12px; margin-top: 8px; }
  .advanced-mapping-body > p { margin: 0; color: #aab7c8; font-size: 10px; line-height: 1.45; }
  .compute-options { padding: 8px 10px; border: 1px solid rgba(148, 163, 184, .2); border-radius: 9px; background: rgba(30, 41, 59, .28); }
  .compute-options > summary { display: flex; align-items: center; min-height: 28px; color: #c5d4e3; cursor: pointer; font-size: 10px; font-weight: 700; }
  .compute-options-body { display: grid; gap: 6px; padding: 5px 0 2px; }
  .compute-options-body label { color: #dbe4ee; font-size: 10px; font-weight: 650; }
  .timeout-input-row { display: flex; align-items: center; gap: 7px; }
  .timeout-input-row input { width: 100px; min-height: 32px; box-sizing: border-box; padding: 5px 7px; border: 1px solid rgba(148, 163, 184, .3); border-radius: 7px; background: #0f172a; color: #e2e8f0; font: 12px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace; }
  .timeout-input-row span { color: #aab7c8; font-size: 10px; }
  .compute-options-body p { margin: 0; color: #aab7c8; font-size: 10px; line-height: 1.4; }
  .attribute-mappings { display: flex; flex-direction: column; gap: 7px; }
  .attribute-mappings h3 { margin: 0; color: #dbe4ee; font-size: 11px; }
  .attribute-row, .attribute-add { display: grid; grid-template-columns: minmax(70px, .7fr) minmax(0, 1.4fr) 30px; gap: 6px; align-items: center; }
  .attribute-row > span { overflow: hidden; color: #c8d4e1; font-size: 10px; text-overflow: ellipsis; white-space: nowrap; }
  :global(.attribute-row .searchable-node-select input), :global(.attribute-add .searchable-node-select input), .attribute-add input { width: 100%; min-width: 0; min-height: 31px; box-sizing: border-box; padding: 5px 6px; border: 1px solid rgba(148, 163, 184, .3); border-radius: 7px; background: #0f172a; color: #e2e8f0; font: 10px/1.2 ui-monospace, SFMono-Regular, Menlo, monospace; }
  .attribute-add { grid-template-columns: minmax(72px, .7fr) minmax(0, 1.4fr) auto; }
  .attribute-add .field-note { grid-column: 1 / -1; margin: 0; color: #aab7c8; font-size: 10px; line-height: 1.4; }
  .attribute-add button { min-height: 31px; padding: 5px 7px; border-radius: 7px; font-size: 10px; }
  .attribute-add button:disabled { opacity: .48; cursor: not-allowed; }
  .remove-attribute { display: grid; width: 30px; height: 30px; place-items: center; padding: 0; border-radius: 7px; background: rgba(148, 163, 184, .12); color: #fecaca; font-size: 18px; }

  .json-editor-section {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-height: 120px;
    flex: 1 0 120px;
  }

  .json-editor-section label {
    font-size: 13px;
    font-weight: 700;
    color: #f8fafc;
  }

  .error-box {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px 12px;
    border-radius: 10px;
    background: rgba(239, 68, 68, 0.14);
    border: 1px solid rgba(248, 113, 113, 0.45);
    color: #fecaca;
    font-size: 13px;
  }

  .json-editor-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: auto;
  }

  .reset-confirmation {
    display: grid;
    flex: 1 0 100%;
    gap: 7px;
    padding: 10px 12px;
    border: 1px solid rgba(251, 191, 36, .55);
    border-radius: 9px;
    background: rgba(251, 191, 36, .12);
    color: #fef3c7;
    font-size: 12px;
  }

  .reset-confirmation-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .reset-confirmation button {
    min-height: 34px;
  }

  .example-list { width: 100%; padding-top: 7px; border-top: 1px solid rgba(148, 163, 184, .16); }
  .example-list summary { display: inline-flex; align-items: center; min-height: 35px; padding: 0 10px; border-radius: 8px; background: rgba(148, 163, 184, .12); color: #dbe4ee; cursor: pointer; font-size: 11px; font-weight: 650; }
  .example-list > div { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; margin-top: 8px; }
  .example-link { display: grid; gap: 4px; min-height: 52px; box-sizing: border-box; padding: 8px; border: 1px solid rgba(148, 163, 184, .2); border-radius: 8px; background: rgba(148, 163, 184, .08); color: #e5e7eb; text-decoration: none; }
  .example-link:hover { border-color: rgba(56, 189, 248, .4); background: rgba(148, 163, 184, .14); }
  .example-link strong { font-size: 10px; }
  .example-link small { color: #aab7c8; font-size: 9px; line-height: 1.35; }

  button {
    border: none;
    border-radius: 10px;
    padding: 9px 12px;
    cursor: pointer;
    font-weight: 700;
    background: #38bdf8;
    color: #020617;
  }

  button:hover {
    filter: brightness(1.06);
  }

  .secondary-button,
  .ghost-button {
    background: rgba(148, 163, 184, 0.18);
    color: #e5e7eb;
  }

  @media (max-width: 900px) {
    .json-editor-panel {
      width: min(420px, 92vw);
    }
  }

  @media (max-width: 520px) {
    .json-editor-panel { width: 100vw; padding: 14px; }
    .project-management { grid-template-columns: minmax(0, 1fr); }
    .project-file-actions { justify-content: stretch; }
    .project-file-actions > * { flex: 1 1 118px; }
    .source-data-actions { grid-template-columns: 1fr; }
    .example-list > div { grid-template-columns: 1fr; }
    .mapping-grid { grid-template-columns: 1fr; }
    .attribute-row, .attribute-add { grid-template-columns: 1fr 30px; }
    .attribute-row > span, .attribute-add input { grid-column: 1 / -1; }
    .attribute-add button { grid-column: 1 / -1; }
  }
</style>
