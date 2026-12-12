<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "../graph/formatNumber.ts";
  import { deepMergeConfig } from "../config/deepMergeConfig";
  import { downloadCsvText, serializeCsv } from "../csvExport";
  import AnalysisErrorMessage from "./AnalysisErrorMessage.svelte";
  import AnalysisCompletionStatus from "./AnalysisCompletionStatus.svelte";
  import SolverDiagnosticsDetails from "./SolverDiagnosticsDetails.svelte";
  import ResultListPager from "./ResultListPager.svelte";
  import ProgressiveList from "./ProgressiveList.svelte";
  import SearchableNodeSelect from "./SearchableNodeSelect.svelte";
  import AnalysisProjectionScopeSummary from "./AnalysisProjectionScopeSummary.svelte";
  import PanelHeaderActions from "./analysis/PanelHeaderActions.svelte";
  import ResultStatus from "./analysis/ResultStatus.svelte";
  import ResultActions from "./analysis/ResultActions.svelte";
  import MethodDetails from "./analysis/MethodDetails.svelte";
  import StatTiles from "./charts/StatTiles.svelte";
  import BarList from "./charts/BarList.svelte";
  import { DEFAULT_ANALYSIS_PROJECTION_SCOPE, type AnalysisProjectionScope } from "../graph/analysisProjectionScope.ts";
  import type { ClingoInvocationStats, ClingoInvocationTiming, WorkerWasmMemoryStats } from "../workerDiagnostics";
  import type { CliqueSupportingEdge } from "../graph/graphModel";
  import type { CliqueMaximumMembershipDiagnosis } from "../graph/cliqueMembershipDiagnosis";
  import { getGraphTaskContract } from "../graph/graphTaskContracts";
  import { getCliqueTaskQuestion } from "../graph/cliqueTaskCopy.ts";
  import { buildCliqueMaximumMembershipDiagnosisCsv, buildCliqueSupportingExportRows } from "../graph/cliqueCsvExport";
  import { getOwnRecordValue } from "../graph/recordUtils";
  import { displayNodeResultLabel } from "../graph/nodeResultLabel.ts";
  import {
    MIN_LISTED_CLIQUE_SIZE,
    normalizeCliqueMinimumSize,
    rankNodesByCliqueParticipation
  } from "../graph/cliqueResultSummary.ts";

  const cliqueMembershipQueryContract = getGraphTaskContract("clique")?.supportingQueries?.find(
    (query) => query.id === "cliqueMaximumMembershipDiagnosis"
  );

  // "solver" section of the configuration, already resolved by the parent (GraphApp).
  /** Same label as the Analysis-menu entry that opens the panel (the active clique semantics). */
  export let title = "Clique results";
  export let config: any = {};

  export let open: boolean = false;
  export let compactModal = false;
  export let running: boolean = false;

  export let stats: {
    totalCliques: number;
    maxSize: number;
    histogram: Map<number, number>;
    timeMs?: number;
    nodesCount?: number;
    linksCount?: number;
    periodLabel?: string;
    cliqueMode?: string;
    selectedGroup?: string;
  };
  export let completionLabel = "";

  export let error: string = "";

  export let maximumCliques: string[][] = [];
  export let maximumCliquesForMembership: string[][] = [];
  export let allCliques: string[][] = [];
  export let supportingEdgesByClique: Record<string, CliqueSupportingEdge[]> = {};
  export let edgeProvenanceBySourceId: Record<string, string> = {};
  export let edgeProvenanceReferencesBySourceId: Record<string, string[]> = {};
  export let workerWasmMemoryStats: WorkerWasmMemoryStats | null = null;
  export let clingoTiming: ClingoInvocationTiming | null = null;
  export let showClingoTiming: boolean = false;
  export let clingoStats: ClingoInvocationStats | null = null;
  export let showClingoStats: boolean = false;
  export let analysisScope: AnalysisProjectionScope = DEFAULT_ANALYSIS_PROJECTION_SCOPE;

  export let selectedNodeId: string | null = null;
  export let nodeLabelById: Record<string, string> = {};
  export let sourceIdByNodeId: Record<string, string> = {};
  export let cliqueMembershipDiagnosis: CliqueMaximumMembershipDiagnosis | null = null;
  export let cliqueMembershipDiagnosisTargetNodeId: string | null = null;
  export let cliqueMembershipDiagnosisRunning: boolean = false;
  export let cliqueMembershipDiagnosisError: string = "";

  export let minSize: number = 3;
  export let topPerSize: number = 5;

  export let selectedGroup: string = "";
  export let availableGroups: string[] = [];

  let expanded = false;

  $: groupSelectionChanged = (selectedGroup || "") !== (stats?.selectedGroup || "");
  $: cliqueAnalysisCompleted = Boolean(completionLabel) || stats?.timeMs !== undefined;
  $: hasCliqueSourceResults = (allCliques?.length ?? 0) > 0 || (maximumCliques?.length ?? 0) > 0;
  $: searchableGroupOptions = availableGroups.map((group) => ({ value: group, label: group }));

  function resetResultFilters() {
    minSize = MIN_LISTED_CLIQUE_SIZE;
    showOnlyMaximum = false;
    filterBySelectedNode = false;
    sizeFilter = null;
    participationNodeFilter = "";
  }

  function displayResultNode(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabelById, sourceIdByNodeId);
  }

  /** Short label for chart rows; the full label with the source ID stays in the tooltip. */
  function shortNodeLabel(nodeId: string): string {
    return getOwnRecordValue<string>(nodeLabelById, nodeId)?.trim() ||
      getOwnRecordValue<string>(sourceIdByNodeId, nodeId) ||
      nodeId;
  }

  function edgeProvenance(edgeId: string): string | undefined {
    return getOwnRecordValue<string>(edgeProvenanceBySourceId, edgeId);
  }

  const dispatch = createEventDispatcher();

  const DEFAULT_SOLVER_CFG = {
    enabled: true,
    features: {
      groupFilter: true,
      minSize: true,
      topPerSize: true,
      onlyMaximum: true,
      showAll: true,
      filterBySelectedNode: true,
      downloadCSV: true,
      histogram: true,
      stats: true,
      selectedAnalysis: true
    }
  };

  const SOLVER_CFG = deepMergeConfig(
    DEFAULT_SOLVER_CFG,
    config ?? {}
  );

  const F = SOLVER_CFG.features ?? DEFAULT_SOLVER_CFG.features;

  let showOnlyMaximum = false;
  let showAll = false;
  let filterBySelectedNode = false;
  /** Set by clicking a bar of the size chart: lists only cliques of that size. */
  let sizeFilter: number | null = null;
  /** Set by clicking a row of the "Nodes in most cliques" chart: lists only cliques containing that node. */
  let participationNodeFilter = "";

  let filteredCliques: string[][] = [];
  let listedCliques: string[][] = [];
  let grouped: { size: number; cliques: string[][] }[] = [];
  let visibleCliqueLimits: Record<number, number> = {};
  let visibleGrouped: { size: number; cliques: string[][]; visibleCliques: string[][] }[] = [];
  let previousMaximumCliques = maximumCliques;
  let selectedCliqueSignature = maximumCliques[0] ? cliqueSignature(maximumCliques[0]) : "";
  const cliquePageSize = 100;
  let previousFilteredCliques = filteredCliques;
  let previousShowAll = showAll;
  let previousTopPerSize = topPerSize;
  let selectedCliqueEvidenceLimit = 100;
  let membershipEvidenceLimit = 100;
  let previousSelectedCliqueSignature = selectedCliqueSignature;
  let previousMembershipDiagnosis = cliqueMembershipDiagnosis;
  /** Which result the graph highlight currently shows: the 2D actions export the current highlight. */
  let highlightOwner: "clique" | "membershipWitness" = "clique";

  function cliqueSignature(clique: string[]): string {
    return [...clique].sort().join("\u0000");
  }

  $: selectedCliqueSupportingEdges = supportingEdgesByClique[ selectedCliqueSignature ] ?? [];
  $: visibleSelectedCliqueSupportingEdges = selectedCliqueSupportingEdges.slice(0, selectedCliqueEvidenceLimit);
  $: selectedCliqueNodes = filteredCliques.find((clique) => cliqueSignature(clique) === selectedCliqueSignature)
    ?? maximumCliques.find((clique) => cliqueSignature(clique) === selectedCliqueSignature)
    ?? [];
  $: visibleMembershipSupportingEdges = (cliqueMembershipDiagnosis?.supportingEdges ?? []).slice(0, membershipEvidenceLimit);

  $: if (maximumCliques !== previousMaximumCliques) {
    previousMaximumCliques = maximumCliques;
    selectedCliqueSignature = maximumCliques[0] ? cliqueSignature(maximumCliques[0]) : "";
    highlightOwner = "clique";
    sizeFilter = null;
    participationNodeFilter = "";
  }

  $: if (selectedCliqueSignature !== previousSelectedCliqueSignature) {
    previousSelectedCliqueSignature = selectedCliqueSignature;
    selectedCliqueEvidenceLimit = 100;
  }
  $: if (cliqueMembershipDiagnosis !== previousMembershipDiagnosis) {
    previousMembershipDiagnosis = cliqueMembershipDiagnosis;
    membershipEvidenceLimit = 100;
    if (highlightOwner === "membershipWitness") highlightOwner = "clique";
  }

  function highlightClique(c: string[]) {
    selectedCliqueSignature = cliqueSignature(c);
    highlightOwner = "clique";
    dispatch("highlight", c);
  }

  function highlightMembershipWitness() {
    highlightOwner = "membershipWitness";
    dispatch("highlightMembershipWitness", cliqueMembershipDiagnosis);
  }

  function closePanel() {
    dispatch("close");
  }

  /** Cliques that pass the Configure filters (group scope, minimum size, maximum only, selected node). */
  function getFilteredCliques() {
    const safeMin = normalizeCliqueMinimumSize(minSize);

    let base: any = allCliques ?? [];
    if (!Array.isArray(base)) base = [];

    if (showOnlyMaximum) {
      base = maximumCliques ?? [];
      if (!Array.isArray(base)) base = [];
    }

    if (filterBySelectedNode && selectedNodeId) {
      base = base.filter(
        (c: any) => Array.isArray(c) && c.includes(selectedNodeId)
      );
    }

    base = base.filter(
      (c: any) => Array.isArray(c) && c.length >= safeMin
    );

    return base as string[][];
  }

  /** Cliques shown in the list: the filtered cliques narrowed by the chart selections. */
  function getListedCliques(cliques: string[][], size: number | null, nodeId: string): string[][] {
    if (size === null && !nodeId) return cliques;
    return cliques.filter((clique) =>
      (size === null || clique.length === size) && (!nodeId || clique.includes(nodeId))
    );
  }

  // Recompute explicitly whenever any input of the filters changes.
  $: {
    allCliques;
    maximumCliques;
    selectedNodeId;
    minSize;
    showOnlyMaximum;
    filterBySelectedNode;

    filteredCliques = getFilteredCliques();
  }

  $: listedCliques = getListedCliques(filteredCliques, sizeFilter, participationNodeFilter);

  function groupCliques(cliques: string[][]) {
    if (!cliques || !cliques.length) return [];

    const map = new Map<number, string[][]>();

    for (const c of cliques) {
      if (!Array.isArray(c)) continue;
      if (!map.has(c.length)) map.set(c.length, []);
      map.get(c.length)!.push(c);
    }

    const sizes = Array.from(map.keys()).sort((a, b) => b - a);

    return sizes.map(size => ({
      size,
      cliques: map.get(size)!
    }));
  }

  // Regroup explicitly whenever the listed cliques or the list options change.
  $: {
    listedCliques;
    showAll;
    topPerSize;

    grouped = groupCliques(listedCliques ?? []);
  }

  $: if (
    listedCliques !== previousFilteredCliques ||
    showAll !== previousShowAll ||
    topPerSize !== previousTopPerSize
  ) {
    previousFilteredCliques = listedCliques;
    previousShowAll = showAll;
    previousTopPerSize = topPerSize;
    visibleCliqueLimits = {};
  }

  $: visibleGrouped = grouped.map((group) => {
    const requestedTop = Number(topPerSize);
    const topLimit = Number.isFinite(requestedTop) ? Math.max(0, Math.floor(requestedTop)) : 5;
    const visibleLimit = showAll
      ? visibleCliqueLimits[group.size] ?? cliquePageSize
      : topLimit;
    return { ...group, visibleCliques: group.cliques.slice(0, visibleLimit) };
  });

  function showMoreCliques(size: number) {
    visibleCliqueLimits = {
      ...visibleCliqueLimits,
      [size]: (visibleCliqueLimits[size] ?? cliquePageSize) + cliquePageSize
    };
  }

  $: selectedCliqueCount =
    selectedNodeId
      ? (allCliques ?? []).filter(c => Array.isArray(c) && c.includes(selectedNodeId)).length
      : 0;

  const CLIQUE_MODE_LABELS: Record<string, string> = {
    maximal: "maximal cliques",
    all: "all cliques (including sub-cliques)",
    maximum: "maximum-size cliques only"
  };

  $: histogramRows = Array.from(stats?.histogram?.entries?.() ?? [])
    .sort((a, b) => b[0] - a[0]);
  $: taskQuestion = getCliqueTaskQuestion(stats?.cliqueMode);

  $: sizeBars = histogramRows.map(([size, count]) => ({
    id: String(size),
    label: `Size ${size}`,
    value: count,
    valueLabel: formatNumber(count),
    title: `${formatNumber(count)} cliques of ${size} nodes${size === stats?.maxSize ? " (maximum size)" : ""}`,
    emphasis: size === stats?.maxSize
  }));

  $: participationRanking = rankNodesByCliqueParticipation(filteredCliques, 10);
  $: participationBars = participationRanking.map(({ nodeId, cliqueCount }) => ({
    id: nodeId,
    label: shortNodeLabel(nodeId),
    value: cliqueCount,
    title: `${displayResultNode(nodeId)}: in ${formatNumber(cliqueCount)} of ${formatNumber(filteredCliques.length)} listed cliques`
  }));

  $: statTiles = [
    { label: "Maximum size", value: `${stats?.maxSize ?? 0} nodes`, emphasis: true },
    { label: "Maximum cliques", value: formatNumber(maximumCliques?.length ?? 0) },
    {
      label: `Listed (size ≥ ${normalizeCliqueMinimumSize(minSize)})`,
      value: formatNumber(filteredCliques.length),
      hint: `of ${formatNumber(stats?.totalCliques ?? 0)} found with at least ${MIN_LISTED_CLIQUE_SIZE} nodes`
    },
    ...(stats?.timeMs !== undefined ? [{ label: "Time", value: `${formatNumber(stats.timeMs, 2)} ms` }] : [])
  ];

  $: selectedInMaximum =
    selectedNodeId
      ? (maximumCliquesForMembership ?? []).some(c => Array.isArray(c) && c.includes(selectedNodeId))
      : false;

  // The exclusion diagnosis also occupies the solver: it must not replace the clique results.
  $: mainRunning = running && !cliqueMembershipDiagnosisRunning;
  $: resultState = mainRunning
    ? "running"
    : error
      ? "error"
      : grouped.length === 0 && cliqueAnalysisCompleted
        ? "empty"
        : !cliqueAnalysisCompleted && !hasCliqueSourceResults
          ? "idle"
          : "done";

  function selectSizeBar(event: CustomEvent<{ id: string }>) {
    const size = Number(event.detail.id);
    sizeFilter = sizeFilter === size ? null : size;
  }

  function selectParticipationBar(event: CustomEvent<{ id: string }>) {
    participationNodeFilter = participationNodeFilter === event.detail.id ? "" : event.detail.id;
  }

  function downloadCSV() {
    if (!listedCliques?.length) return;

    const rows: unknown[][] = [["size", "clique"]];
    for (const clique of listedCliques) rows.push([clique.length, clique.join(" | ")]);
    downloadCsvText("cliques_export.csv", serializeCsv(rows));
  }

  function downloadExplanationCSV() {
    if (!listedCliques.length) return;
    const rows = buildCliqueSupportingExportRows(
      listedCliques,
      supportingEdgesByClique,
      edgeProvenanceBySourceId,
      edgeProvenanceReferencesBySourceId
    );
    const csv = serializeCsv(rows);
    downloadCsvText("cliques_with_supporting_edges.csv", csv);
  }

  function downloadSelectedCliqueCSV() {
    if (!selectedCliqueNodes.length) return;
    const rows = buildCliqueSupportingExportRows(
      [selectedCliqueNodes],
      supportingEdgesByClique,
      edgeProvenanceBySourceId,
      edgeProvenanceReferencesBySourceId
    );
    downloadCsvText("clique_supporting_edges.csv", serializeCsv(rows));
  }

  function downloadMembershipDiagnosisCSV() {
    if (!cliqueMembershipDiagnosis) return;
    downloadCsvText("maximum_clique_membership_diagnosis.csv", buildCliqueMaximumMembershipDiagnosisCsv(
      cliqueMembershipDiagnosis,
      sourceIdByNodeId,
      stats?.selectedGroup ?? ""
    ));
  }
</script>

{#if open}
<section
  class="solver-panel"
  class:analysis-panel-expanded={expanded}
  role={compactModal ? "dialog" : undefined}
  aria-modal={compactModal ? "true" : undefined}
  aria-labelledby="solver-panel-title"
  tabindex="-1"
>

  <div class="solver-header">
    <div>
      <h3 id="solver-panel-title">{title}</h3>
      <p class="task-question">{taskQuestion}</p>
    </div>
    <PanelHeaderActions {title} bind:expanded on:close={closePanel} />
  </div>

  <section class="panel-section" aria-labelledby="clique-configure-heading">
    <h4 id="clique-configure-heading" class="section-heading">Configure</h4>
    <div class="solver-controls">

      {#if F.groupFilter !== false}
      <label class="solver-filter-field">
       Group to analyze
        <SearchableNodeSelect
          id="clique-analysis-group"
          bind:value={selectedGroup}
          options={searchableGroupOptions}
          ariaLabel="Search for the group to analyze"
          placeholder="All nodes"
          disabledDescriptionId={running ? "analysis-in-progress-status" : undefined}
          disabled={running}
        />
      </label>
      {/if}

      {#if F.minSize !== false}
      <label class="solver-filter-field">
       Minimum size
        <input type="number" bind:value={minSize} min="3" />
      </label>
      {/if}

      {#if F.onlyMaximum !== false}
      <label class="solver-toggle">
        <input type="checkbox" bind:checked={showOnlyMaximum} />
        Show only maximum cliques
      </label>
      {/if}

      {#if F.filterBySelectedNode !== false && selectedNodeId}
      <label class="solver-toggle">
        <input type="checkbox" bind:checked={filterBySelectedNode} />
        Only cliques that include "{displayResultNode(selectedNodeId)}"
      </label>
      {/if}

      {#if F.topPerSize !== false || F.showAll !== false}
      <details class="solver-advanced-options">
        <summary>More options</summary>
        {#if F.topPerSize !== false}
          <label class="solver-filter-field">
            Initial number per size
            <input type="number" bind:value={topPerSize} min="1" max="50" aria-describedby="clique-list-limit-help" />
          </label>
          <small id="clique-list-limit-help">Number of cliques initially visible per size; the computation does not change.</small>
        {/if}
        {#if F.showAll !== false}
          <label class="solver-toggle">
            <input type="checkbox" bind:checked={showAll} aria-describedby="clique-list-all-help" />
            Allow browsing the entire list
          </label>
          <small id="clique-list-all-help">Progressively loads the cliques in the current list without rerunning the analysis.</small>
        {/if}
      </details>
      {/if}

      {#if F.groupFilter !== false}
      <button
        type="button"
        class="solver-rerun-action"
        aria-describedby={running ? "analysis-in-progress-status" : undefined}
        disabled={running}
        on:click={() => dispatch("rerun")}
      >
        {running
          ? "Computing…"
          : groupSelectionChanged
            ? selectedGroup
              ? `Recompute cliques in group: ${selectedGroup}`
              : "Recompute cliques on all nodes"
            : "Recompute cliques"}
      </button>
      {#if groupSelectionChanged && !running}
        <small class="solver-stale-note">The selected group differs from the analyzed one: recompute to update the results.</small>
      {/if}
      {/if}

    </div>
  </section>

  <section class="panel-section" aria-labelledby="clique-result-heading">
    <h4 id="clique-result-heading" class="section-heading">Result</h4>

    <AnalysisProjectionScopeSummary scope={analysisScope} />

    {#if resultState === "running"}
      <ResultStatus state="running" message="Computing cliques…" />
    {:else if resultState === "error"}
      <ResultStatus state="error" message="Computation error: the previous results are hidden.">
        <AnalysisErrorMessage message={error} />
      </ResultStatus>
    {:else if resultState === "idle"}
      <ResultStatus state="idle" message="Not run yet. Start the analysis from the Analysis menu or with Recompute cliques." />
    {/if}

    {#if resultState !== "running" && resultState !== "error" && resultState !== "idle"}
      {#if F.stats !== false}
      <StatTiles items={statTiles} ariaLabel="Clique result summary" />
      <p class="solver-context">
        {#if stats?.cliqueMode}<span>Mode: {CLIQUE_MODE_LABELS[stats.cliqueMode] ?? stats.cliqueMode}</span>{/if}
        <span>Analyzed group: {stats?.selectedGroup || "all nodes"}</span>
        {#if stats?.nodesCount}<span>{formatNumber(stats.nodesCount)} nodes analyzed</span>{/if}
        {#if stats?.linksCount}<span>{formatNumber(stats.linksCount)} edges analyzed</span>{/if}
      </p>
      {/if}

      <AnalysisCompletionStatus label={completionLabel} />

      {#if F.histogram !== false && sizeBars.length > 0}
        <div class="chart-block">
          <h5 id="clique-size-chart-heading">Cliques by size</h5>
          <BarList
            items={sizeBars}
            ariaLabel="Number of cliques found per size; the maximum size is emphasized. Select a size to list only those cliques."
            labelHeader="Size"
            valueHeader="Cliques"
            selectable
            selectedId={sizeFilter === null ? "" : String(sizeFilter)}
            limit={12}
            on:select={selectSizeBar}
          />
        </div>
      {/if}

      {#if participationBars.length > 0}
        <div class="chart-block">
          <h5 id="clique-participation-chart-heading">Nodes in most cliques</h5>
          <BarList
            items={participationBars}
            ariaLabel="Top 10 nodes by number of listed cliques that contain them. Select a node to list only its cliques."
            labelHeader="Node"
            valueHeader="Cliques"
            selectable
            selectedId={participationNodeFilter}
            on:select={selectParticipationBar}
          />
        </div>
      {/if}

      <div class="solver-cliques">
        <div class="results-heading">
          <h4>Results</h4>
          {#if F.downloadCSV !== false && listedCliques.length > 0}
          <div class="results-heading-actions">
            <button type="button" class="solver-export-action" aria-label="Download the listed cliques as CSV" title="Download the listed cliques as CSV" on:click={downloadCSV}>
              CSV
            </button>
            {#if Object.keys(supportingEdgesByClique).length > 0}
            <button type="button" class="solver-export-action solver-export-secondary" aria-label="Download the listed cliques with their supporting edge records as CSV" title="Download the listed cliques with their supporting edge records as CSV" on:click={downloadExplanationCSV}>
              Edges CSV
            </button>
            {/if}
          </div>
          {/if}
        </div>

        {#if sizeFilter !== null || participationNodeFilter}
          <div class="chart-filter-chips" role="group" aria-label="Filters from the charts">
            {#if sizeFilter !== null}
              <span class="chart-filter-chip">Size {sizeFilter} only
                <button type="button" aria-label={`Remove the size ${sizeFilter} filter`} title="Remove this filter" on:click={() => sizeFilter = null}>×</button>
              </span>
            {/if}
            {#if participationNodeFilter}
              <span class="chart-filter-chip">Only cliques that include "{shortNodeLabel(participationNodeFilter)}"
                <button type="button" aria-label={`Remove the filter on ${shortNodeLabel(participationNodeFilter)}`} title="Remove this filter" on:click={() => participationNodeFilter = ""}>×</button>
              </span>
            {/if}
          </div>
        {/if}

        {#if grouped.length === 0 && cliqueAnalysisCompleted}
          <ResultStatus state="empty">
            {#if stats?.maxSize > 0 && stats.maxSize < 3}
              <strong>The largest clique has {stats.maxSize} nodes; none reaches the minimum threshold of 3.</strong>
            {:else}
              <strong>No clique matches the current view.</strong>
            {/if}
            {#if groupSelectionChanged}
              <p>The selected group differs from the analyzed one. Recompute to update the results.</p>
            {:else if hasCliqueSourceResults}
              <p>The minimum size or the result filters exclude all the cliques found.</p>
            {:else if stats?.maxSize > 0 && stats.maxSize < 3}
              <p>The list shows groups of at least 3 nodes.</p>
            {:else}
              <p>The search returned no cliques for the analyzed scope. Review the graph filters or the group and repeat the analysis.</p>
            {/if}
            {#if !groupSelectionChanged && !hasCliqueSourceResults && stats?.maxSize > 0 && stats.maxSize < 3}
              <button
                type="button"
                class="clique-threshold-next-step"
                on:click={() => dispatch("openStructuralAnalysis")}
              >Open s-plex and k-core</button>
            {/if}
            {#if !groupSelectionChanged && hasCliqueSourceResults}
              <button type="button" class="empty-action" on:click={resetResultFilters}>Remove result filters</button>
            {/if}
          </ResultStatus>
        {/if}

        {#each visibleGrouped as group}
          <div class="size-group">
            <h5 class="size-title">
             Size {group.size} · {formatNumber(group.cliques.length)} {group.cliques.length === 1 ? "clique" : "cliques"}
            </h5>

            <ul class="clique-list">
            {#each group.visibleCliques as c}
              <li class="clique-row" class:selected={cliqueSignature(c) === selectedCliqueSignature}>
              <button type="button" class="clique-item" aria-pressed={cliqueSignature(c) === selectedCliqueSignature} on:click={() => highlightClique(c)}>
                <span class="clique-label">{c.length} nodes · {c.slice(0, 5).map(displayResultNode).join(", ")}{c.length > 5 ? ` · +${c.length - 5} more` : ""}</span>
                {#if c.length === stats?.maxSize}
                  <span class="max-badge">Maximum</span>
                {/if}
              </button>
              {#if F.selectedAnalysis !== false && cliqueSignature(c) === selectedCliqueSignature}
                <div class="clique-explanation">
                  <p class="clique-evidence-summary">
                    {selectedCliqueNodes.length} nodes
                    {#if selectedCliqueSupportingEdges.length > 0}
                      · {formatNumber(selectedCliqueSupportingEdges.length)} supporting records
                    {/if}
                  </p>
                  <strong class="evidence-heading">Nodes</strong>
                  <div class="clique-member-list">
                    <ProgressiveList items={selectedCliqueNodes} resetKey={selectedCliqueSignature} label="clique nodes" let:item>
                      <span>{displayResultNode(item)}</span>
                    </ProgressiveList>
                  </div>
                  <strong class="evidence-heading">Supporting edge records</strong>
                  {#if selectedCliqueSupportingEdges.length > 0}
                    <ul class="evidence-list">
                      {#each visibleSelectedCliqueSupportingEdges as edge}
                        <li>
                          {displayResultNode(edge.sourceNodeId)} — {displayResultNode(edge.targetNodeId)}
                          {#if edge.edgeId}
                            <small>{edge.edgeIdGenerated ? "local record key" : "source edge ID"}: {edge.edgeId}</small>
                            {#if edgeProvenance(edge.edgeId)}
                              <small>declared source: {edgeProvenance(edge.edgeId)}</small>
                            {/if}
                          {/if}
                        </li>
                      {/each}
                    </ul>
                    <ResultListPager
                      total={selectedCliqueSupportingEdges.length}
                      visible={visibleSelectedCliqueSupportingEdges.length}
                      pageSize={100}
                      label="witness edges"
                      showMore={() => selectedCliqueEvidenceLimit += 100}
                    />
                  {:else}
                    <small>Edge record details are not available for this result.</small>
                  {/if}
                  <ResultActions
                    resultName={`clique of ${selectedCliqueNodes.length} nodes`}
                    show2D={highlightOwner === "clique"}
                    on:export2D={(event) => dispatch("export2D", event.detail)}
                  >
                    {#if F.downloadCSV !== false && selectedCliqueSupportingEdges.length > 0}
                      <button type="button" aria-label="Download the supporting edge records of this clique as CSV" title="Download the supporting edge records of this clique as CSV" on:click={downloadSelectedCliqueCSV}>CSV</button>
                    {/if}
                  </ResultActions>
                  {#if highlightOwner !== "clique"}
                    <small>Select the clique again to highlight it before downloading its 2D graph.</small>
                  {/if}
                </div>
              {/if}
              </li>
            {/each}
            </ul>
            {#if showAll}
              <ResultListPager
                total={group.cliques.length}
                visible={group.visibleCliques.length}
                pageSize={cliquePageSize}
                label={`cliques of size ${group.size}`}
                showMore={() => showMoreCliques(group.size)}
              />
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  </section>

  {#if F.selectedAnalysis !== false && selectedNodeId && resultState !== "running" && resultState !== "error"}
  <section class="panel-section selected-analysis" aria-labelledby="clique-go-further-heading">
    <h4 id="clique-go-further-heading" class="section-heading">Go further</h4>
    <p class="selected-node-line"><strong>Selected node:</strong> {displayResultNode(selectedNodeId)}</p>
    <p class="selected-node-line">
      In {formatNumber(selectedCliqueCount)} {selectedCliqueCount === 1 ? "clique" : "cliques"} found ·
      in a maximum clique: <strong>{selectedInMaximum ? "Yes" : "No"}</strong>
    </p>
    {#if !selectedInMaximum && stats?.maxSize > 0}
      <button
        type="button"
        class="go-further-action"
        aria-describedby={running || cliqueMembershipDiagnosisRunning ? "analysis-in-progress-status" : undefined}
        disabled={running || cliqueMembershipDiagnosisRunning}
        on:click={() => dispatch("diagnoseMaximumMembership", selectedNodeId)}
      >
      {cliqueMembershipDiagnosisRunning ? "Verification in progress…" : "Explain exclusion from the optimum"}
      </button>
    {/if}
    {#if cliqueMembershipDiagnosisTargetNodeId === selectedNodeId && cliqueMembershipDiagnosisError}
      <AnalysisErrorMessage message={"Diagnosis unavailable: " + cliqueMembershipDiagnosisError} />
    {/if}
    {#if cliqueMembershipDiagnosisTargetNodeId === selectedNodeId && cliqueMembershipDiagnosis}
      <div class="membership-diagnosis">
      {#if cliqueMembershipDiagnosis.outcome === "excluded-from-maximum"}
        <strong>Exclusion from the maximum clique verified</strong>
        <StatTiles
          ariaLabel="Exclusion diagnosis"
          items={[
            { label: "Global maximum", value: `${cliqueMembershipDiagnosis.globalMaximumSize} nodes` },
            { label: "Best with the node", value: `${cliqueMembershipDiagnosis.maximumContainingSize} nodes`, emphasis: true },
            { label: "Gap", value: String(cliqueMembershipDiagnosis.sizeGap) }
          ]}
        />
        <p>
          The best clique containing the node has size {cliqueMembershipDiagnosis.maximumContainingSize};
          the global optimum is {cliqueMembershipDiagnosis.globalMaximumSize} (gap {cliqueMembershipDiagnosis.sizeGap}).
        </p>
      {:else}
        <strong>Counterexample: the node belongs to a maximum clique</strong>
        <p>A check found a clique of size {cliqueMembershipDiagnosis.maximumContainingSize} containing the node; the previous list is not consistent with this witness.</p>
      {/if}
      <div class="membership-witness">
        <strong>Witness ({cliqueMembershipDiagnosis.witnessNodeIds.length} nodes)</strong>
        <ProgressiveList
          items={cliqueMembershipDiagnosis.witnessNodeIds}
          resetKey={cliqueMembershipDiagnosis}
          label="witness nodes"
          let:item
          let:index
        >
          <span>{index ? " · " : ""}{displayResultNode(item)}</span>
        </ProgressiveList>
      </div>
      {#if cliqueMembershipDiagnosis.supportingEdges.length > 0}
        <ul class="evidence-list">
          {#each visibleMembershipSupportingEdges as edge}
            <li>
              {displayResultNode(edge.sourceNodeId)} — {displayResultNode(edge.targetNodeId)}
              {#if edge.edgeId}<small>{edge.edgeIdGenerated ? "local record key" : "source edge ID"}: {edge.edgeId}</small>{/if}
            </li>
          {/each}
        </ul>
        <ResultListPager
          total={cliqueMembershipDiagnosis.supportingEdges.length}
          visible={visibleMembershipSupportingEdges.length}
          pageSize={100}
          label="witness edges"
          showMore={() => membershipEvidenceLimit += 100}
        />
      {/if}
      <div class="membership-diagnosis-actions">
        <button type="button" class="go-further-action" aria-pressed={highlightOwner === "membershipWitness"} on:click={highlightMembershipWitness}>
          Highlight witness
        </button>
        <ResultActions
          resultName="exclusion witness"
          show2D={highlightOwner === "membershipWitness"}
          on:export2D={(event) => dispatch("export2D", event.detail)}
        >
          <button type="button" aria-label="Download the exclusion diagnosis as CSV" title="Download the exclusion diagnosis as CSV" on:click={downloadMembershipDiagnosisCSV}>CSV</button>
        </ResultActions>
      </div>
      </div>
    {/if}
  </section>
  {/if}

  <MethodDetails>
    <p>
      {#if stats?.cliqueMode}The panel lists {CLIQUE_MODE_LABELS[stats.cliqueMode] ?? stats.cliqueMode}. {/if}"Found" counts the cliques of at least {MIN_LISTED_CLIQUE_SIZE} nodes returned for the analyzed group and filtered graph; the minimum size, "maximum only", node filters and chart selections narrow the list without rerunning the analysis.
      Every pair of nodes in a clique is supported by at least one edge record. The exclusion diagnosis compares the search constrained to the node with the global maximum and verifies its witness on the current graph: it is a structural explanation of the analyzed filtered graph, not a historical or social cause.
    </p>
    {#if cliqueMembershipQueryContract}
      <div class="membership-query-contract">
        <strong>Exclusion diagnosis</strong>
        <p>{cliqueMembershipQueryContract.querySemantics}</p>
        <p><strong>Enumeration:</strong> {cliqueMembershipQueryContract.supportedEnumeration.join(" / ")}.</p>
        <p><strong>Input data:</strong> {cliqueMembershipQueryContract.inputPredicates.join(", ")}.</p>
        <p><strong>Witness:</strong> {cliqueMembershipQueryContract.witnessPredicates.join(", ")}.</p>
        <p><strong>Fields:</strong> {cliqueMembershipQueryContract.resultFields.join(", ")}.</p>
        <small>Encoding <code>{cliqueMembershipQueryContract.aspEncoding}</code> v{cliqueMembershipQueryContract.encodingVersion}; parser <code>{cliqueMembershipQueryContract.parser}</code>.</small>
      </div>
    {/if}
    <SolverDiagnosticsDetails
      {workerWasmMemoryStats}
      {clingoTiming}
      {showClingoTiming}
      {clingoStats}
      {showClingoStats}
    />
  </MethodDetails>

</section>
{/if}

<style>
  .solver-panel {
    position: absolute;
    right: var(--solver-right);
    top: var(--solver-top);
    width: var(--solver-width);
    max-height: var(--solver-max-height);
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: var(--kq-space-3);
    background: var(--solver-bg);
    padding: var(--solver-padding);
    border-radius: var(--solver-radius);
    box-shadow: var(--solver-shadow);
    z-index: var(--solver-z);
    color: var(--kq-ink);
    font-family: var(--kq-font);
    font-size: var(--solver-font-size);
  }

  .solver-panel.analysis-panel-expanded {
    width: min(720px, calc(100vw - 24px));
  }

  .solver-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--kq-space-3);
  }

  .solver-header h3 {
    margin: 0;
  }

  .task-question {
    margin: 3px 0 0;
    color: var(--kq-ink-muted);
    font-size: 0.92em;
    line-height: 1.35;
  }

  .panel-section {
    display: grid;
    gap: var(--kq-space-2);
    min-width: 0;
  }

  .section-heading {
    margin: 0;
    color: var(--kq-ink-subtle);
    font: 700 var(--kq-text-xs)/1.3 var(--kq-font);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  h5 {
    margin: 0 0 var(--kq-space-1);
    color: var(--kq-ink);
    font: 650 var(--kq-text-md)/1.3 var(--kq-font);
  }

  .solver-context {
    display: flex;
    flex-wrap: wrap;
    gap: 2px var(--kq-space-3);
    margin: 0;
    color: var(--kq-ink-muted);
    font-size: var(--kq-text-sm);
  }

  .chart-block {
    min-width: 0;
  }

  .selected-analysis {
    padding: var(--kq-space-2) var(--kq-space-3);
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-md);
    background: var(--kq-surface-sunken);
  }

  .selected-node-line {
    margin: 0;
    overflow-wrap: anywhere;
  }

  .membership-diagnosis {
    display: grid;
    gap: var(--kq-space-2);
  }

  .membership-diagnosis p {
    margin: 0;
  }

  .membership-diagnosis-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--kq-space-2);
  }

  .membership-query-contract {
    display: grid;
    gap: var(--kq-space-1);
  }

  .membership-query-contract p,
  .membership-query-contract small {
    margin: 0;
    overflow-wrap: anywhere;
  }

  .clique-threshold-next-step {
    justify-self: start;
    min-height: 34px;
    margin: 0;
    border: 1px solid var(--kq-accent);
    border-radius: var(--kq-radius-sm);
    padding: 7px 10px;
    background: var(--kq-accent);
    color: var(--kq-accent-ink);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .clique-threshold-next-step:hover {
    border-color: var(--kq-accent-hover);
    background: var(--kq-accent-hover);
  }

  .clique-threshold-next-step:focus-visible {
    outline: 3px solid var(--kq-focus);
    outline-offset: 2px;
  }

  .empty-action {
    justify-self: start;
    min-height: 32px;
    padding: 6px 9px;
    border: 1px solid var(--kq-border-strong);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: var(--kq-accent);
    font: inherit;
    font-weight: 650;
    cursor: pointer;
  }

  .empty-action:focus-visible {
    outline: 3px solid var(--kq-focus);
    outline-offset: 2px;
  }

  .clique-explanation {
    display: grid;
    gap: var(--kq-space-1);
    margin: 0 0 var(--kq-space-2);
    padding: var(--kq-space-2) var(--kq-space-3);
    border: 1px solid var(--kq-selected-border);
    border-top: 0;
    border-radius: 0 0 var(--kq-radius-sm) var(--kq-radius-sm);
    background: var(--kq-surface);
  }

  .clique-evidence-summary {
    margin: 0;
    color: var(--kq-ink-muted);
  }

  .evidence-heading {
    font-size: var(--kq-text-sm);
  }

  .evidence-list {
    max-height: 180px;
    overflow: auto;
    margin: 0;
    padding-left: 20px;
    overflow-wrap: anywhere;
  }

  .evidence-list small,
  .clique-explanation > small {
    display: block;
    color: var(--kq-ink-subtle);
  }

  .clique-member-list {
    display: grid;
    gap: 3px;
    max-height: 180px;
    overflow: auto;
    overflow-wrap: anywhere;
  }

  .solver-controls {
    display: flex;
    flex-direction: column;
    gap: var(--solver-controls-gap);
  }

  .solver-advanced-options {
    display: grid;
    gap: 6px;
    padding: 7px 9px;
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface-sunken);
  }

  .solver-advanced-options summary {
    color: var(--kq-ink-muted);
    cursor: pointer;
    font-size: 0.9rem;
    font-weight: 600;
  }

  .solver-advanced-options small,
  .solver-stale-note {
    color: var(--kq-ink-muted);
    line-height: 1.35;
  }

  .solver-filter-field {
    display: flex;
    min-height: 34px;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    color: var(--kq-ink-muted);
    font-weight: 550;
  }

  .solver-controls input[type="number"] {
    box-sizing: border-box;
    width: min(var(--solver-input-width), 100%);
    min-height: 32px;
    margin-left: auto;
    padding: 5px 9px;
    border: 1px solid var(--kq-border-strong);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: var(--kq-ink);
    font: inherit;
    font-weight: 450;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .solver-filter-field :global(.searchable-node-select) {
    min-width: 132px;
    max-width: 60%;
    margin-left: auto;
  }

  .solver-toggle {
    display: flex;
    min-height: 28px;
    align-items: center;
    gap: 9px;
    color: var(--kq-ink-muted);
    line-height: 1.35;
  }

  .solver-toggle input[type="checkbox"] {
    width: 16px;
    height: 16px;
    margin: 0;
    flex: 0 0 auto;
    accent-color: var(--kq-accent);
  }

  .solver-rerun-action,
  .solver-export-action,
  .go-further-action {
    min-height: 34px;
    border: 1px solid var(--kq-accent);
    border-radius: var(--kq-radius-sm);
    padding: 7px 10px;
    background: var(--kq-accent);
    color: var(--kq-accent-ink);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .solver-rerun-action,
  .go-further-action {
    justify-self: start;
    align-self: flex-start;
  }

  .solver-rerun-action:hover:not(:disabled),
  .solver-export-action:hover,
  .go-further-action:hover:not(:disabled) {
    border-color: var(--kq-accent-hover);
    background: var(--kq-accent-hover);
  }

  .solver-rerun-action:focus-visible,
  .solver-export-action:focus-visible,
  .go-further-action:focus-visible,
  .clique-item:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: 2px;
  }

  .solver-rerun-action:disabled,
  .go-further-action:disabled {
    cursor: not-allowed;
    opacity: 0.55;
  }

  .results-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--kq-space-2);
    margin-bottom: var(--kq-space-2);
  }

  .results-heading h4 {
    margin: 0;
  }

  .results-heading-actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--kq-space-1);
  }

  .results-heading .solver-export-action {
    min-height: 28px;
    padding: 3px 9px;
    font-size: var(--kq-text-sm);
  }

  .solver-export-secondary {
    border-color: var(--kq-border-strong);
    background: var(--kq-surface);
    color: var(--kq-accent);
  }

  .solver-export-secondary:hover {
    border-color: var(--kq-accent);
    background: var(--kq-accent-soft);
  }

  .chart-filter-chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--kq-space-1);
    margin-bottom: var(--kq-space-2);
  }

  .chart-filter-chip {
    display: inline-flex;
    align-items: center;
    gap: var(--kq-space-1);
    padding: 2px 4px 2px 9px;
    border: 1px solid var(--kq-selected-border);
    border-radius: 999px;
    background: var(--kq-selected-bg);
    color: var(--kq-ink);
    font-size: var(--kq-text-sm);
    overflow-wrap: anywhere;
  }

  .chart-filter-chip button {
    width: 22px;
    height: 22px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--kq-ink-muted);
    font: 600 14px/1 var(--kq-font);
    cursor: pointer;
  }

  .chart-filter-chip button:focus-visible {
    outline: 2px solid var(--kq-focus);
  }

  .clique-list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .clique-item[aria-pressed="true"] {
    outline: 2px solid var(--kq-selected-border);
    outline-offset: -2px;
    background: var(--kq-selected-bg);
  }

  .clique-row.selected .clique-item {
    margin-bottom: 0;
    border-radius: var(--kq-radius-sm) var(--kq-radius-sm) 0 0;
  }

  .solver-cliques {
    min-width: 0;
  }

  .size-group {
    margin-bottom: var(--solver-group-gap);
  }

  .size-title {
    margin-bottom: 6px;
  }

  .clique-item {
    width: 100%;
    text-align: left;
    border: none;
    color: inherit;
    font-family: inherit;
    padding: var(--solver-item-padding);
    margin-bottom: var(--solver-item-mb);
    background: var(--kq-surface-sunken);
    border-radius: var(--kq-radius-sm);
    cursor: pointer;
    font-size: var(--solver-item-font);
    display: flex;
    justify-content: space-between;
  }

  .clique-label {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .clique-item:hover {
    background: var(--kq-accent-soft);
  }

  .max-badge {
    font-size: var(--solver-badge-font);
    background: var(--kq-chart-bar-emphasis);
    color: var(--kq-accent-ink);
    padding: var(--solver-badge-padding);
    border-radius: var(--solver-badge-radius);
    margin-left: 6px;
    flex: 0 0 auto;
    align-self: flex-start;
    font-weight: 650;
  }

  @media (max-width: 1280px) {
    .solver-panel {
      box-sizing: border-box;
      width: min(var(--solver-width), calc(100vw - 20px));
      right: 10px;
      top: calc(var(--toolbar-top) + var(--toolbar-height, 180px) + 10px);
      max-height: calc(100vh - var(--toolbar-height, 180px) - var(--toolbar-top) - 20px - var(--mobile-status-reserve, 48px));
    }

    .solver-panel.analysis-panel-expanded {
      width: min(720px, calc(100vw - 20px));
    }
  }
</style>
