<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "../graph/formatNumber.ts";
  import { csvCell, downloadCsvText } from "../csvExport";
  import AnalysisErrorMessage from "./AnalysisErrorMessage.svelte";
  import AnalysisCompletionStatus from "./AnalysisCompletionStatus.svelte";
  import SolverDiagnosticsDetails from "./SolverDiagnosticsDetails.svelte";
  import AnalysisProjectionScopeSummary from "./AnalysisProjectionScopeSummary.svelte";
  import { DEFAULT_ANALYSIS_PROJECTION_SCOPE, type AnalysisProjectionScope } from "../graph/analysisProjectionScope.ts";
  import ResultListPager from "./ResultListPager.svelte";
  import ProgressiveList from "./ProgressiveList.svelte";
  import { summarizeEdgeProvenance } from "../graph/structuralTasks";
  import { getOwnRecordValue } from "../graph/recordUtils";
  import { getIntegrityViolationLabel } from "../graph/integrityViolationLabels.ts";
  import { getGraphTaskContract, getTaskEnumerationDescription } from "../graph/graphTaskContracts";
  import { displayNodeResultLabel } from "../graph/nodeResultLabel.ts";
  import type { ClingoInvocationStats, ClingoInvocationTiming, WorkerWasmMemoryStats } from "../workerDiagnostics";
  import type { IntegrityRepairProposal, IntegrityViolation } from "../graph/integrityTask";
  import PanelHeaderActions from "./analysis/PanelHeaderActions.svelte";
  import ResultStatus from "./analysis/ResultStatus.svelte";
  import ResultActions from "./analysis/ResultActions.svelte";
  import MethodDetails from "./analysis/MethodDetails.svelte";
  import StatTiles from "./charts/StatTiles.svelte";
  import BarList from "./charts/BarList.svelte";
  import {
    countIntegrityRepairActions,
    countIntegrityRepairActionsByType,
    countIntegrityViolationsByKind
  } from "../graph/integrityResultSummary.ts";

  export let open = false;
  export let compactModal = false;
  export let running = false;
  export let analysisScope: AnalysisProjectionScope = { ...DEFAULT_ANALYSIS_PROJECTION_SCOPE, usesVisibleProjection: false };
  export let completionLabel = "";
  export let requirementsAvailable = true;
  export let requirementReasons: string[] = [];
  export let onOpenData: () => void = () => {};
  export let error = "";
  export let hasRun = false;
  export let violations: IntegrityViolation[] = [];
  export let timeMs: number | undefined;
  export let repairEnabled = false;
  export let repairRequirementsAvailable = true;
  export let repairRequirementReasons: string[] = [];
  export let repairRunning = false;
  export let repairError = "";
  export let repairOutcomeMessage = "";
  export let repairProposal: IntegrityRepairProposal | null = null;
  export let nodeLabelById: Record<string, string> = {};
  export let sourceIdByNodeId: Record<string, string> = {};
  export let edgeProvenanceBySourceId: Record<string, string> = {};
  export let edgeProvenanceReferencesBySourceId: Record<string, string[]> = {};
  export let workerWasmMemoryStats: WorkerWasmMemoryStats | null = null;
  export let clingoTiming: ClingoInvocationTiming | null = null;
  export let showClingoTiming: boolean = false;
  export let clingoStats: ClingoInvocationStats | null = null;
  export let showClingoStats: boolean = false;

  const dispatch = createEventDispatcher();
  const integrityDiagnosisContract = getGraphTaskContract("graphIntegrity");
  const integrityRepairContract = getGraphTaskContract("minimumIntegrityRepair");
  const violationPageSize = 50;
  const repairActionPageSize = 50;
  let visibleViolationLimit = violationPageSize;
  let visibleRepairActionLimit = repairActionPageSize;
  let previousViolations = violations;
  const panelTitle = "Integrity check and repair";
  let expanded = false;
  let selectedViolationKey = "";
  let expandedViolationIndex: number | null = null;
  /** Set by clicking a bar of the "Violations by constraint" chart: lists only that kind. */
  let kindFilter = "";
  /** Which result the graph highlight currently shows: the 2D actions export the current highlight. */
  let highlightOwner: "" | "violation" | "repairProposal" | "repairEdge" = "";
  let previousRepairProposal = repairProposal;
  $: if (violations !== previousViolations) {
    previousViolations = violations;
    visibleViolationLimit = violationPageSize;
    selectedViolationKey = "";
    expandedViolationIndex = null;
    kindFilter = "";
    highlightOwner = "";
  }
  $: violationKindCounts = countIntegrityViolationsByKind(violations);
  $: violationKindBars = violationKindCounts.map(({ kind, count }) => ({
    id: kind,
    label: getIntegrityViolationLabel(kind),
    value: count,
    title: `${getIntegrityViolationLabel(kind)}: ${formatNumber(count)} ${count === 1 ? "violation" : "violations"}`
  }));
  $: listedViolations = kindFilter ? violations.filter((violation) => violation.kind === kindFilter) : violations;
  $: visibleViolations = listedViolations.slice(0, visibleViolationLimit);
  $: if (repairProposal !== previousRepairProposal) {
    previousRepairProposal = repairProposal;
    visibleRepairActionLimit = repairActionPageSize;
    if (highlightOwner === "repairProposal" || highlightOwner === "repairEdge") highlightOwner = "";
  }
  $: repairActions = buildRepairActions(repairProposal);
  $: visibleRepairActions = repairActions.slice(0, visibleRepairActionLimit);
  $: repairProposalActionCount = countIntegrityRepairActions(repairProposal);
  $: repairActionTypeBars = countIntegrityRepairActionsByType(repairProposal).map(({ type, label, count, cost }) => ({
    id: type,
    label,
    value: count,
    valueLabel: `${formatNumber(count)} · cost ${formatNumber(cost)}`,
    title: `${label}: ${formatNumber(count)} ${count === 1 ? "action" : "actions"}, total cost ${formatNumber(cost)}`
  }));
  // The repair search also occupies the solver: it must not replace the violations.
  $: checkRunning = running && !repairRunning;
  $: resultState = checkRunning ? "running" : error ? "error" : hasRun ? "done" : "idle";
  $: showRepairSection = !checkRunning && !error && ((hasRun && violations.length > 0) || Boolean(repairProposal) || Boolean(repairOutcomeMessage) || Boolean(repairError));

  function showMoreViolations() {
    visibleViolationLimit += violationPageSize;
  }

  function selectViolationKind(event: CustomEvent<{ id: string }>) {
    kindFilter = kindFilter === event.detail.id ? "" : event.detail.id;
    visibleViolationLimit = violationPageSize;
    expandedViolationIndex = null;
  }

  function highlightRepairProposal() {
    if (!repairProposal) return;
    highlightOwner = "repairProposal";
    dispatch("highlightRepairProposal", repairProposal);
  }

  function highlightRepairEdge(edgeId: string) {
    highlightOwner = "repairEdge";
    dispatch("highlight", { kind: "invalid_edge_interval", subjectId: edgeId, edgeIds: [edgeId], nodeIds: [] });
  }

  function showMoreRepairActions() {
    visibleRepairActionLimit += repairActionPageSize;
  }

  function formatRepairValue(value: unknown): string {
    return value === undefined ? "missing" : JSON.stringify(value);
  }

  function displayResultNode(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabelById, sourceIdByNodeId);
  }

  function buildRepairActions(proposal: IntegrityRepairProposal | null): { description: string; highlightEdgeId?: string }[] {
    if (!proposal) return [];

    const actions: { description: string; highlightEdgeId?: string }[] = [];
    for (const edgeId of proposal.edgeIds) {
      const provenance = edgeProvenance(edgeId);
      actions.push({ description: `Remove edge ${edgeId}${provenance ? ` · declared source: ${provenance}` : ""} · cost ${proposal.edgeCosts?.[edgeId] ?? "?"}` });
    }
    for (const candidate of proposal.nodeAttributes ?? []) {
      actions.push({ description: `Assign ${candidate.attribute} = ${JSON.stringify(candidate.value)} to node ${displayResultNode(candidate.nodeId)} · cost ${candidate.cost}` });
    }
    for (const candidate of proposal.edgeAttributes ?? []) {
      const provenance = edgeProvenance(candidate.edgeId);
      actions.push({ description: `Assign ${candidate.attribute} = ${JSON.stringify(candidate.value)} to edge ${candidate.edgeId}${provenance ? ` · declared source: ${provenance}` : ""} · cost ${candidate.cost}` });
    }
    for (const candidate of proposal.nodeAttributeReplacements ?? []) {
      actions.push({ description: `Replace ${candidate.attribute} of node ${displayResultNode(candidate.nodeId)}: ${JSON.stringify(candidate.expectedValue)} → ${JSON.stringify(candidate.value)} · cost ${candidate.cost}` });
    }
    for (const candidate of proposal.edgeAttributeReplacements ?? []) {
      const provenance = edgeProvenance(candidate.edgeId);
      actions.push({ description: `Replace ${candidate.attribute} of edge ${candidate.edgeId}${provenance ? ` · declared source: ${provenance}` : ""}: ${JSON.stringify(candidate.expectedValue)} → ${JSON.stringify(candidate.value)} · cost ${candidate.cost}` });
    }
    for (const candidate of proposal.nodeTypeReplacements ?? []) {
      actions.push({ description: `Correct the type of node ${displayResultNode(candidate.nodeId)}: ${candidate.expectedType} → ${candidate.newType} · cost ${candidate.cost}` });
    }
    for (const candidate of proposal.edgeTypeReplacements ?? []) {
      const provenance = edgeProvenance(candidate.edgeId);
      actions.push({ description: `Correct the type of edge ${candidate.edgeId}${provenance ? ` · declared source: ${provenance}` : ""}: ${candidate.expectedType} → ${candidate.newType} · cost ${candidate.cost}` });
    }
    for (const candidate of proposal.edgeIntervalReplacements ?? []) {
      const provenance = edgeProvenance(candidate.edgeId);
      actions.push({
        description: `Replace the closed interval of edge ${candidate.edgeId}${provenance ? ` · declared source: ${provenance}` : ""}: [${formatRepairValue(candidate.expectedFrom)}, ${formatRepairValue(candidate.expectedTo)}] → [${JSON.stringify(candidate.from)}, ${JSON.stringify(candidate.to)}] · cost ${candidate.cost}`,
        highlightEdgeId: candidate.edgeId
      });
    }
    return actions;
  }

  function provenanceForEdges(edgeIds: string[]): string {
    return summarizeEdgeProvenance(edgeIds, edgeProvenanceBySourceId);
  }

  function edgeProvenance(edgeId: string): string | undefined {
    return getOwnRecordValue<string>(edgeProvenanceBySourceId, edgeId);
  }

  function structuredEdgeEvidence(edgeIds: string[]) {
    return edgeIds.map((edgeId) => ({
      edge_id: edgeId,
      provenance_references: getOwnRecordValue<string[]>(edgeProvenanceReferencesBySourceId, edgeId) ?? []
    }));
  }

  const edgeSubjectKinds = new Set([
    "edge_endpoint_type", "missing_endpoint_node_type", "edge_type_out_of_domain", "missing_edge_type",
    "missing_edge_attribute", "edge_attribute_out_of_domain", "missing_edge_interval",
    "invalid_edge_interval_value", "invalid_edge_interval", "duplicate_edge_attribute"
  ]);

  function violationEdgeIds(violation: IntegrityViolation): string[] {
    if (violation.edgeIds?.length) return violation.edgeIds;
    return violation.subjectId && edgeSubjectKinds.has(violation.kind) ? [violation.subjectId] : [];
  }

  function integrityViolationKey(violation: IntegrityViolation): string {
    return JSON.stringify(violation);
  }

  function highlightViolation(violation: IntegrityViolation, index: number) {
    selectedViolationKey = integrityViolationKey(violation);
    expandedViolationIndex = index;
    highlightOwner = "violation";
    dispatch("highlight", violation);
  }

  function exportResults() {
    if (!violations.length) return;
    const rows: unknown[][] = [["kind", "subject_id", "node_ids", "edge_ids", "edge_provenance", "edge_type", "attribute", "value", "expected", "actual", "structured_witness_json"]];
    for (const violation of violations) {
      rows.push([
        violation.kind,
        violation.subjectId ?? "",
        violation.nodeIds.join(" | "),
        violationEdgeIds(violation).join(" | "),
        provenanceForEdges(violationEdgeIds(violation)),
        violation.edgeType ?? "",
        violation.attribute ?? "",
        violation.value ?? "",
        violation.expectedDescription ?? violation.expected ?? "",
        violation.actual ?? "",
        JSON.stringify({
          node_ids: violation.nodeIds,
          edge_ids: violationEdgeIds(violation),
          supporting_edge_evidence: structuredEdgeEvidence(violationEdgeIds(violation))
        })
      ]);
    }
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");
    downloadCsvText("graph_integrity_violations.csv", csv);
  }

  function exportSelectedViolation(violation: IntegrityViolation) {
    const rows: unknown[][] = [["kind", "subject_id", "node_ids", "edge_ids", "edge_provenance"]];
    rows.push([
      violation.kind,
      violation.subjectId ?? "",
      violation.nodeIds.join(" | "),
      violationEdgeIds(violation).join(" | "),
      provenanceForEdges(violationEdgeIds(violation))
    ]);
    downloadCsvText("graph_integrity_violation.csv", rows.map((row) => row.map(csvCell).join(",")).join("\n"));
  }

  function exportRepairProposal() {
    if (!repairProposal) return;
    const rows: unknown[][] = [["action", "edge_id", "edge_provenance", "node_id", "attribute", "expected_value", "proposed_value", "cost"]];
    for (const edgeId of repairProposal.edgeIds) {
      rows.push(["remove_edge", edgeId, provenanceForEdges([edgeId]), "", "", "", "", repairProposal.edgeCosts?.[edgeId] ?? ""]);
    }
    for (const candidate of repairProposal.nodeAttributes ?? []) {
      rows.push([
        "fill_node_attribute",
        "",
        "",
        candidate.nodeId,
        candidate.attribute,
        "",
        JSON.stringify(candidate.value),
        candidate.cost
      ]);
    }
    for (const candidate of repairProposal.edgeAttributes ?? []) {
      rows.push([
        "fill_edge_attribute",
        candidate.edgeId,
        provenanceForEdges([candidate.edgeId]),
        "",
        candidate.attribute,
        "",
        JSON.stringify(candidate.value),
        candidate.cost
      ]);
    }
    for (const candidate of repairProposal.nodeAttributeReplacements ?? []) {
      rows.push([
        "replace_node_attribute",
        "",
        "",
        candidate.nodeId,
        candidate.attribute,
        JSON.stringify(candidate.expectedValue),
        JSON.stringify(candidate.value),
        candidate.cost
      ]);
    }
    for (const candidate of repairProposal.edgeAttributeReplacements ?? []) {
      rows.push([
        "replace_edge_attribute",
        candidate.edgeId,
        provenanceForEdges([candidate.edgeId]),
        "",
        candidate.attribute,
        JSON.stringify(candidate.expectedValue),
        JSON.stringify(candidate.value),
        candidate.cost
      ]);
    }
    for (const candidate of repairProposal.nodeTypeReplacements ?? []) {
      rows.push([
        "replace_node_type",
        "",
        "",
        candidate.nodeId,
        "type",
        JSON.stringify(candidate.expectedType),
        JSON.stringify(candidate.newType),
        candidate.cost
      ]);
    }
    for (const candidate of repairProposal.edgeTypeReplacements ?? []) {
      rows.push([
        "replace_edge_type",
        candidate.edgeId,
        provenanceForEdges([candidate.edgeId]),
        "",
        "type",
        JSON.stringify(candidate.expectedType),
        JSON.stringify(candidate.newType),
        candidate.cost
      ]);
    }
    for (const candidate of repairProposal.edgeIntervalReplacements ?? []) {
      rows.push([
        "replace_edge_interval",
        candidate.edgeId,
        provenanceForEdges([candidate.edgeId]),
        "",
        "validity interval",
        JSON.stringify({ from: candidate.expectedFrom, to: candidate.expectedTo }),
        JSON.stringify({ from: candidate.from, to: candidate.to }),
        candidate.cost
      ]);
    }
    if (rows.length === 1) rows.push(["no_change", "", "", "", "", "", "", 0]);
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");
    downloadCsvText("graph_integrity_repair_proposal.csv", csv);
  }
</script>

{#if open}
  <section
    class="integrity-panel"
    class:analysis-panel-expanded={expanded}
    role={compactModal ? "dialog" : undefined}
    aria-modal={compactModal ? "true" : undefined}
    aria-labelledby="integrity-panel-title"
    tabindex="-1"
  >
    <header>
      <div>
        <h3 id="integrity-panel-title">Integrity check and repair</h3>
        <p>Which declared constraints does the graph violate, and what is the cheapest repair?</p>
      </div>
      <PanelHeaderActions title={panelTitle} bind:expanded on:close={() => dispatch("close")} />
    </header>

    <section class="panel-section" aria-labelledby="integrity-configure-heading">
      <h4 id="integrity-configure-heading" class="section-heading">Configure</h4>
      {#if !requirementsAvailable}
        <div id="integrity-check-readiness" class="requirements" role="status" aria-live="polite">
          <strong>Check unavailable</strong>
          <div class="requirement-reasons">
            <ProgressiveList items={requirementReasons} label="missing prerequisites" let:item>
              <div>{item}</div>
            </ProgressiveList>
          </div>
          <button type="button" on:click={onOpenData}>Open Data and configuration</button>
        </div>
      {/if}

      <button type="button" class="run" on:click={() => dispatch("run")} aria-describedby={!requirementsAvailable ? "integrity-check-readiness" : undefined} disabled={running || !requirementsAvailable}>
        {running ? "Check in progress…" : "Run check"}
      </button>
    </section>

    <section class="panel-section" aria-labelledby="integrity-result-heading">
      <h4 id="integrity-result-heading" class="section-heading">Result</h4>
      <AnalysisProjectionScopeSummary scope={analysisScope} />

      {#if resultState === "running"}
        <ResultStatus state="running" message="Checking the declared constraints…" />
      {:else if resultState === "error"}
        <ResultStatus state="error" message="The check failed: no violation list is shown.">
          <AnalysisErrorMessage message={error} />
        </ResultStatus>
      {:else if resultState === "idle"}
        <ResultStatus state="idle" message="Not run yet. Run check lists the violations of the constraints declared in the configuration." />
      {/if}

      <AnalysisCompletionStatus label={completionLabel} />

      {#if hasRun && !error && !running}
        <StatTiles
          ariaLabel="Integrity check summary"
          items={[
            { label: "Declared violations", value: formatNumber(violations.length), emphasis: violations.length > 0 },
            { label: "Constraint kinds violated", value: formatNumber(violationKindCounts.length) },
            ...(timeMs !== undefined ? [{ label: "Time", value: `${formatNumber(timeMs, 1)} ms` }] : [])
          ]}
        />
        {#if violations.length === 0}<p class="no-violations" role="status">No violations of the configured constraints.</p>{/if}

        {#if violationKindBars.length > 0}
          <div class="chart-block">
            <h5>Violations by constraint</h5>
            <BarList
              items={violationKindBars}
              ariaLabel="Number of violations per constraint kind. Select a kind to list only its violations."
              labelHeader="Constraint"
              valueHeader="Violations"
              selectable
              selectedId={kindFilter}
              on:select={selectViolationKind}
            />
          </div>
        {/if}
      {/if}

      {#if showRepairSection}
        <section class="repair-section" aria-labelledby="integrity-repair-heading">
          <h5 id="integrity-repair-heading">Minimum repair proposal</h5>
          {#if hasRun && !error && violations.length > 0}
            {#if repairEnabled}
              <button type="button" class="run repair-run" on:click={() => dispatch("repair")} aria-describedby={!repairRequirementsAvailable ? "integrity-repair-readiness" : undefined} disabled={running || repairRunning || !repairRequirementsAvailable}>
                {repairRunning ? "Searching for minimum proposal…" : "Compute minimum proposal"}
              </button>
              {#if !repairRequirementsAvailable}
                <div id="integrity-repair-readiness" class="requirements repair-requirements" role="status" aria-live="polite">
                  <strong>Repair proposal unavailable</strong>
                  <div class="requirement-reasons">
                    <ProgressiveList items={repairRequirementReasons} label="repair prerequisites" let:item>
                      <div>{item}</div>
                    </ProgressiveList>
                  </div>
                  <button type="button" on:click={onOpenData}>Open Data and configuration</button>
                </div>
              {/if}
            {:else}
              <div class="requirements repair-requirements" role="status">
                <strong>Minimum proposal not configured</strong>
                <p>To compute the minimum repair cost, add candidate actions in the advanced JSON editor.</p>
                <button type="button" on:click={onOpenData}>Open Data and configuration</button>
              </div>
            {/if}
          {/if}

          {#if repairRunning}
            <ResultStatus state="running" message="Searching for the minimum-cost proposal…" />
          {/if}

          {#if repairError}
            <AnalysisErrorMessage message={repairError} />
          {/if}

          {#if repairOutcomeMessage}
            <div class="repair-outcome" role="status" aria-live="polite">
              <strong>Repair outcome</strong>
              <p>{repairOutcomeMessage}</p>
              <small>The search completed: none of the authorized actions resolves all constraints.</small>
              <button type="button" on:click={onOpenData}>Review candidate actions</button>
            </div>
          {/if}

          {#if repairProposal && !repairRunning}
            <div class="repair-proposal" role="status">
              <StatTiles
                ariaLabel="Repair proposal summary"
                items={[
                  { label: "Total cost", value: formatNumber(repairProposal.cost), emphasis: true },
                  { label: "Actions", value: formatNumber(repairProposalActionCount) }
                ]}
              />
              {#if repairActionTypeBars.length > 0}
                <div class="chart-block">
                  <h5>Actions by type</h5>
                  <BarList
                    items={repairActionTypeBars}
                    ariaLabel="Number of proposed repair actions per type, with their total cost"
                    labelHeader="Action"
                    valueHeader="Actions · cost"
                  />
                </div>
              {/if}
              <div class="repair-actions-row">
                <button type="button" class="visualize-repair" aria-pressed={highlightOwner === "repairProposal"} on:click={highlightRepairProposal}>Highlight proposal</button>
                <ResultActions
                  resultName="repair proposal"
                  show2D={highlightOwner === "repairProposal"}
                  on:export2D={(event) => dispatch("export2D", event.detail)}
                >
                  <button type="button" aria-label="Download the repair proposal as CSV" title="Download the repair proposal as CSV" on:click={exportRepairProposal}>CSV</button>
                </ResultActions>
              </div>
              <ul class="repair-action-list">
                {#each visibleRepairActions as action}
                  <li>{action.description}
                    {#if action.highlightEdgeId}
                      <button type="button" class="inline-action" on:click={() => highlightRepairEdge(action.highlightEdgeId ?? "")}>Highlight edge</button>
                    {/if}
                  </li>
                {/each}
              </ul>
              <ResultListPager
                total={repairActions.length}
                visible={visibleRepairActions.length}
                pageSize={repairActionPageSize}
                label="repair actions"
                showMore={showMoreRepairActions}
              />
            </div>
          {/if}
        </section>
      {/if}

      {#if hasRun && !error && !running && violations.length > 0}
        <div class="results-heading">
          <h5>Violations</h5>
          <button type="button" aria-label="Download all violations as CSV" title="Download all violations as CSV" on:click={exportResults}>CSV</button>
        </div>
        {#if kindFilter}
          <div class="chart-filter-chips" role="group" aria-label="Filter from the chart">
            <span class="chart-filter-chip">{getIntegrityViolationLabel(kindFilter)} only
              <button type="button" aria-label={`Remove the filter on ${getIntegrityViolationLabel(kindFilter)}`} title="Remove this filter" on:click={() => { kindFilter = ""; expandedViolationIndex = null; }}>×</button>
            </span>
          </div>
        {/if}
        <ul class="results">
          {#each visibleViolations as violation, index}
            <li class:selected-row={expandedViolationIndex === index && selectedViolationKey === integrityViolationKey(violation)}>
              <button
                type="button"
                class="violation"
                aria-pressed={selectedViolationKey === integrityViolationKey(violation)}
                aria-expanded={expandedViolationIndex === index}
                on:click={() => highlightViolation(violation, index)}
              >
                <span class="title">{index + 1}. {getIntegrityViolationLabel(violation.kind)}</span>
                {#if violation.subjectId}<span>ID: {violation.subjectId}</span>{/if}
                <span>{violation.nodeIds.length} {violation.nodeIds.length === 1 ? "node" : "nodes"} · {violationEdgeIds(violation).length} {violationEdgeIds(violation).length === 1 ? "edge" : "edges"} involved</span>
              </button>
              {#if expandedViolationIndex === index}
                <div class="violation-evidence-content">
                  {#if violation.nodeIds.length}
                    <strong>Nodes involved · {violation.nodeIds.length}</strong>
                    <ProgressiveList items={violation.nodeIds} resetKey={violation} label="violation nodes" let:item>
                      <span>{displayResultNode(item)}</span>
                    </ProgressiveList>
                  {/if}
                  {#if violationEdgeIds(violation).length}
                    <strong>Edges and sources · {violationEdgeIds(violation).length}</strong>
                    <ProgressiveList items={violationEdgeIds(violation)} resetKey={violation} label="violation edges" let:item>
                      <span><code>{item}</code>{#if edgeProvenance(item)} · declared source: {edgeProvenance(item)}{/if}</span>
                    </ProgressiveList>
                  {/if}
                  {#if violation.edgeType}<span>Relationship: {violation.edgeType}</span>{/if}
                  {#if violation.attribute}<span>Attribute: {violation.attribute}</span>{/if}
                  {#if violation.value !== undefined}<span>Value: {violation.value}</span>{/if}
                  {#if violation.expectedDescription}
                    <span>Expected: {violation.expectedDescription}</span>
                  {:else if violation.expected !== undefined}
                    <span>Expected: {violation.expected} · found: {violation.actual}</span>
                  {/if}
                  <ResultActions
                    resultName={`violation ${index + 1}`}
                    show2D={highlightOwner === "violation"}
                    on:export2D={(event) => dispatch("export2D", event.detail)}
                  >
                    <button type="button" aria-label={`Download violation ${index + 1} as CSV`} title="Download this violation as CSV" on:click={() => exportSelectedViolation(violation)}>CSV</button>
                  </ResultActions>
                </div>
              {/if}
            </li>
          {/each}
        </ul>
        <ResultListPager
          total={listedViolations.length}
          visible={visibleViolations.length}
          pageSize={violationPageSize}
          label="violations"
          showMore={showMoreViolations}
        />
      {/if}
    </section>

    <MethodDetails>
      <p>
        Selecting a violation highlights the nodes and edges involved in the current view. Results describe the configured constraints, not the truth of the data.
        Repair proposals are hypothetical and do not modify the graph: they use only the candidate actions declared in the configuration (<code>graphIntegrity.repairSuggestions</code>) and minimize their total cost. Temporal replacements use closed intervals with integer endpoints or ISO dates.
      </p>
      {#if integrityDiagnosisContract && integrityRepairContract}
        <div class="asp-contract">
          <strong>Diagnosis · {integrityDiagnosisContract.aspEncoding} v{integrityDiagnosisContract.encodingVersion}</strong>
          <p>{integrityDiagnosisContract.querySemantics}</p>
          <small>
            {getTaskEnumerationDescription("graphIntegrity")} · parser: {integrityDiagnosisContract.parser} ·
            atoms: {integrityDiagnosisContract.witnessPredicates.join(", ")} ·
            interpreted fields: {integrityDiagnosisContract.resultFields.join(", ")}.
          </small>
        </div>
        <div class="asp-contract">
          <strong>Repair · {integrityRepairContract.aspEncoding} v{integrityRepairContract.encodingVersion}</strong>
          <p>{integrityRepairContract.querySemantics}</p>
          <small>
            {getTaskEnumerationDescription("minimumIntegrityRepair")} · parser: {integrityRepairContract.parser} ·
            atoms: {integrityRepairContract.witnessPredicates.join(", ")} ·
            interpreted fields: {integrityRepairContract.resultFields.join(", ")}.
          </small>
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
  .integrity-panel {
    position: absolute;
    top: var(--solver-top);
    right: var(--solver-right);
    z-index: var(--solver-z);
    display: flex;
    flex-direction: column;
    gap: var(--kq-space-3);
    width: var(--solver-width);
    max-height: var(--solver-max-height);
    overflow: auto;
    box-sizing: border-box;
    padding: var(--solver-padding);
    border-radius: var(--solver-radius);
    background: var(--solver-bg);
    box-shadow: var(--solver-shadow);
    color: var(--kq-ink);
    font: var(--kq-text-md)/1.45 var(--kq-font);
  }

  .integrity-panel.analysis-panel-expanded {
    width: min(720px, calc(100vw - 24px));
  }

  header,
  .results-heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }

  .results-heading {
    align-items: center;
  }

  h3,
  h5,
  header p,
  .no-violations {
    margin: 0;
  }

  h5 {
    margin-bottom: var(--kq-space-1);
    font: 650 var(--kq-text-md)/1.3 var(--kq-font);
  }

  header p,
  small {
    color: var(--kq-ink-muted);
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

  .no-violations {
    color: var(--kq-status-success);
    font-weight: 600;
  }

  .chart-block {
    min-width: 0;
  }

  .requirements {
    padding: 9px 10px;
    border: 1px solid #fde68a;
    border-radius: var(--kq-radius-md);
    background: var(--kq-status-warning-bg);
    color: var(--kq-status-warning);
  }

  .requirements p {
    margin: 4px 0 8px;
  }

  .requirements .requirement-reasons {
    display: grid;
    gap: 3px;
    max-height: 140px;
    margin: 5px 0 8px;
    overflow: auto;
    overflow-wrap: anywhere;
  }

  .requirements button,
  .repair-outcome button,
  .results-heading button,
  .inline-action,
  .chart-filter-chip button {
    padding: 4px 9px;
    border: 1px solid var(--kq-border-strong);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: var(--kq-accent);
    font: 600 var(--kq-text-sm)/1.2 var(--kq-font);
    cursor: pointer;
  }

  .asp-contract {
    display: grid;
    gap: var(--kq-space-1);
  }

  .asp-contract p {
    margin: 0;
  }

  .asp-contract small {
    display: block;
  }

  .run {
    justify-self: start;
    min-height: 36px;
    padding: 7px 12px;
    border: 1px solid var(--kq-accent);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-accent);
    color: var(--kq-accent-ink);
    font: 650 var(--kq-text-md)/1.2 var(--kq-font);
    cursor: pointer;
  }

  .run:hover:not(:disabled) {
    border-color: var(--kq-accent-hover);
    background: var(--kq-accent-hover);
  }

  button:focus-visible {
    outline: 2px solid var(--kq-focus);
    outline-offset: 2px;
  }

  button:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }

  .repair-section {
    display: grid;
    gap: var(--kq-space-2);
    padding: var(--kq-space-2) var(--kq-space-3);
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-md);
    background: var(--kq-surface-sunken);
  }

  .repair-proposal {
    display: grid;
    gap: var(--kq-space-2);
    overflow-wrap: anywhere;
  }

  .repair-actions-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--kq-space-2);
  }

  .visualize-repair {
    min-height: 30px;
    padding: 5px 10px;
    border: 1px solid var(--kq-accent);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-accent);
    color: var(--kq-accent-ink);
    font: 650 var(--kq-text-sm)/1.2 var(--kq-font);
    cursor: pointer;
  }

  .visualize-repair:hover {
    background: var(--kq-accent-hover);
  }

  .repair-action-list {
    display: grid;
    gap: var(--kq-space-1);
    margin: 0;
    padding-left: 18px;
  }

  .inline-action {
    margin-left: var(--kq-space-1);
    padding: 2px 7px;
  }

  .repair-outcome {
    display: grid;
    gap: 4px;
    padding: 9px;
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
    color: var(--kq-ink-muted);
  }

  .repair-outcome p { margin: 0; }
  .repair-outcome button { justify-self: start; }

  .chart-filter-chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--kq-space-1);
  }

  .chart-filter-chip {
    display: inline-flex;
    align-items: center;
    gap: var(--kq-space-1);
    padding: 2px 4px 2px 9px;
    border: 1px solid var(--kq-selected-border);
    border-radius: 999px;
    background: var(--kq-selected-bg);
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
  }

  .results {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .results > li {
    overflow: hidden;
    border: 1px solid var(--kq-border);
    border-radius: var(--kq-radius-sm);
    background: var(--kq-surface);
  }

  .results > li.selected-row {
    border-color: var(--kq-selected-border);
  }

  .violation {
    display: grid;
    gap: 2px;
    width: 100%;
    padding: 8px;
    border: 0;
    border-left: 3px solid var(--kq-chart-negative);
    background: var(--kq-surface);
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    overflow-wrap: anywhere;
  }

  .violation:hover {
    background: var(--kq-surface-sunken);
  }

  .violation[aria-pressed="true"] {
    background: var(--kq-selected-bg);
    outline: 2px solid var(--kq-selected-border);
    outline-offset: -2px;
  }

  .violation-evidence-content {
    display: grid;
    gap: 4px;
    padding: 8px 10px;
    color: var(--kq-ink-muted);
    font-size: var(--kq-text-sm);
    overflow-wrap: anywhere;
  }

  .title {
    font-weight: 650;
  }

  @media (max-width: 1280px) {
    .integrity-panel {
      right: 12px;
      width: min(var(--solver-width), calc(100vw - 24px));
      top: calc(var(--toolbar-top) + var(--toolbar-height, 180px) + 10px);
      max-height: calc(100vh - var(--toolbar-height, 180px) - var(--toolbar-top) - 20px - var(--mobile-status-reserve, 48px));
    }

    .integrity-panel.analysis-panel-expanded {
      width: min(720px, calc(100vw - 24px));
    }
  }
</style>
