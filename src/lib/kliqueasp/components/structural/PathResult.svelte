<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "../../graph/formatNumber.ts";
  import { displayNodeResultLabel } from "../../graph/nodeResultLabel.ts";
  import { downloadCsvText } from "../../csvExport";
  import { buildMinimumHopPathMinimalityCsv, buildTypedPathTemporalNoRouteCsv } from "../../graph/structuralCsvExport.ts";
  import {
    buildBoundedPathNoRouteCsv,
    buildPathWitnessCsv,
    buildTypedPathStaticNoRouteCsv
  } from "../../graph/structuralResultCsv.ts";
  import { buildGraph2DTemporalNoRouteDiagnosticSummary } from "../../graph/graph2DAnalysisOutcome.ts";
  import { nodeSetSignature, summarizeReachabilityLayers } from "../../graph/structuralChartData.ts";
  import type { StructuralEdgeEvidence } from "../../graph/structuralEdgeEvidence.ts";
  import { getStructuralResultPressedState } from "../../graph/structuralResultSelection";
  import type {
    BoundedPathNoRouteCertificate,
    MinimumHopPathMinimalityCertificate,
    TypedPathNoRouteCertificate,
    TypedPathTemporalNoRouteCertificate,
    TypedPathTemporalSemantics
  } from "../../graph/structuralTasks";
  import ProgressiveList from "../ProgressiveList.svelte";
  import StatTiles from "../charts/StatTiles.svelte";
  import BarList from "../charts/BarList.svelte";
  import PathSequence from "../charts/PathSequence.svelte";
  import ResultActions from "../analysis/ResultActions.svelte";

  export let task: "path" | "typedPath" = "path";
  export let parameter: number | string = 4;
  export let resultSets: string[][] = [];
  export let highlightedNodeIds: string[] = [];
  export let directedGraph = false;
  export let completionLabel = "";
  export let timeMs: number | undefined;
  export let pathEdgeIdsByStep: string[][] = [];
  export let pathEdgeTypeSequence: string[] = [];
  export let pathTemporalSemantics: "static" | TypedPathTemporalSemantics = "static";
  export let pathStrictTemporalOrder = false;
  export let pathCommonTimeValue: number | undefined;
  export let pathStartTimeValuesByStep: number[] = [];
  export let pathMinimality: MinimumHopPathMinimalityCertificate | undefined;
  export let pathNoRouteCertificate: BoundedPathNoRouteCertificate | undefined;
  export let typedPathNoRouteCertificate: TypedPathNoRouteCertificate | TypedPathTemporalNoRouteCertificate | undefined;
  export let startNodeId = "";
  export let goalNodeId = "";
  export let selectedGroup = "";
  export let nodeLabelById: Record<string, string> = {};
  export let sourceIdByNodeId: Record<string, string> = {};
  export let sourceIdByEdgeId: Record<string, string> = {};
  export let evidence: StructuralEdgeEvidence;
  export let exportResults: () => void = () => {};

  const dispatch = createEventDispatcher();
  let selectedPathSignature = "";
  let temporalWitnessHighlighted = false;
  let previousResultSets = resultSets;
  let previousTypedNoRoute = typedPathNoRouteCertificate;

  $: if (resultSets !== previousResultSets) {
    previousResultSets = resultSets;
    selectedPathSignature = "";
  }
  $: if (typedPathNoRouteCertificate !== previousTypedNoRoute) {
    previousTypedNoRoute = typedPathNoRouteCertificate;
    temporalWitnessHighlighted = false;
  }
  $: highlightedSignature = nodeSetSignature(highlightedNodeIds);
  $: pathNodes = resultSets[0] ?? [];
  $: pathLength = task === "typedPath" ? pathEdgeTypeSequence.length : Math.max(0, pathNodes.length - 1);
  $: resultNoun = task === "path" ? "shortest path" : "typed path";
  $: statItems = [
    { label: "Path length", value: `${formatNumber(pathLength, 0)} ${pathLength === 1 ? "edge" : "edges"}`, emphasis: true },
    { label: "Nodes", value: formatNumber(pathNodes.length, 0) },
    task === "path"
      ? { label: "Limit", value: `≤ ${parameter} ${Number(parameter) === 1 ? "edge" : "edges"}` }
      : { label: "Timing", value: pathTemporalSemantics === "static" ? "Static" : pathTemporalSemantics === "coValid" ? "Valid together" : pathStrictTemporalOrder ? "Strictly ordered" : "Ordered starts" },
    ...(timeMs !== undefined ? [{ label: "Time", value: `${formatNumber(timeMs, 1)} ms` }] : [])
  ];
  $: minimalityBars = pathMinimality ? reachabilityBars(pathMinimality.reachableByDepth, "within") : [];
  $: noRouteBars = pathNoRouteCertificate ? reachabilityBars(pathNoRouteCertificate.reachableByDepth, "within") : [];
  $: temporalWalkTypes = typedPathNoRouteCertificate?.edgeTypeSequence ?? [];
  $: typedNoRouteBars = typedPathNoRouteCertificate && !("temporalSemantics" in typedPathNoRouteCertificate)
    ? reachabilityBars(typedPathNoRouteCertificate.reachableByStep, "after")
    : [];

  function resultNodeLabel(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabelById, sourceIdByNodeId);
  }

  function reachabilityBars(layers: Array<{ depth?: number; step?: number; nodeIds: string[] }>, mode: "within" | "after") {
    return summarizeReachabilityLayers(layers).map((layer) => ({
      id: String(layer.depth),
      label: mode === "within"
        ? `≤ ${layer.depth} ${layer.depth === 1 ? "step" : "steps"}`
        : layer.depth === 0 ? "Start" : `After step ${layer.depth}`,
      value: layer.count,
      valueLabel: `${formatNumber(layer.count, 0)} ${layer.count === 1 ? "node" : "nodes"}`
    }));
  }

  function displayMappedTime(value: number): string {
    if (Math.abs(value) < 100_000_000_000) return String(value);
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? date.toISOString() : String(value);
  }

  function pathSequenceNodes(nodeSet: string[]) {
    return nodeSet.map((id) => ({ id, label: resultNodeLabel(id) }));
  }

  function pathSequenceEdges(nodeSet: string[]) {
    return nodeSet.slice(1).map((_, step) => {
      const records = pathEdgeIdsByStep[step] ?? [];
      const recordLabel = `${records.length} ${records.length === 1 ? "record" : "records"}`;
      return task === "typedPath"
        ? { label: pathEdgeTypeSequence[step] ?? "", title: `Step ${step + 1}: ${pathEdgeTypeSequence[step] ?? ""} · ${recordLabel}` }
        : { label: "", title: `Step ${step + 1}: ${recordLabel}` };
    });
  }

  function selectPath(nodeSet: string[]) {
    selectedPathSignature = nodeSetSignature(nodeSet);
    dispatch("highlightTypedPath", {
      nodeIds: nodeSet,
      edgeIds: pathEdgeIdsByStep.flat(),
      edgeIdsByStep: pathEdgeIdsByStep,
      resultLabel: task === "path" ? "Selected shortest path" : "Selected typed path",
      completionLabel
    });
  }

  function exportPathWitnessCSV() {
    const file = buildPathWitnessCsv({ path: resultSets[0] ?? [], edgeIdsByStep: pathEdgeIdsByStep, sourceIdByNodeId, sourceIdByEdgeId, evidence });
    if (file) downloadCsvText(file.filename, file.csv);
  }

  function exportPathMinimalityCSV() {
    if (!pathMinimality) return;
    downloadCsvText(
      "shortest_path_minimality_certificate.csv",
      buildMinimumHopPathMinimalityCsv(pathMinimality, sourceIdByNodeId)
    );
  }

  function exportPathNoRouteCSV() {
    if (!pathNoRouteCertificate) return;
    const file = buildBoundedPathNoRouteCsv(pathNoRouteCertificate, sourceIdByNodeId);
    downloadCsvText(file.filename, file.csv);
  }

  function exportTypedPathNoRouteCSV() {
    if (!typedPathNoRouteCertificate) return;
    if ("temporalSemantics" in typedPathNoRouteCertificate) {
      const csv = buildTypedPathTemporalNoRouteCsv({
        certificate: typedPathNoRouteCertificate,
        startNodeId,
        goalNodeId,
        selectedGroup,
        sourceIdByNodeId,
        sourceIdByEdgeId
      });
      downloadCsvText("typed_path_temporal_why_not_certificate.csv", csv);
      return;
    }
    const file = buildTypedPathStaticNoRouteCsv(typedPathNoRouteCertificate, sourceIdByNodeId);
    downloadCsvText(file.filename, file.csv);
  }

  function highlightTypedPathNoRouteWitness() {
    if (!typedPathNoRouteCertificate || !("temporalSemantics" in typedPathNoRouteCertificate)) return;
    const summary = buildGraph2DTemporalNoRouteDiagnosticSummary(
      typedPathNoRouteCertificate.goalReachableAsWalk
    );
    dispatch("highlightTypedPath", {
      nodeIds: typedPathNoRouteCertificate.walk.nodeIds,
      edgeIds: typedPathNoRouteCertificate.walk.edgeIdsByStep.flat(),
      edgeIdsByStep: typedPathNoRouteCertificate.walk.edgeIdsByStep,
      resultLabel: summary.resultLabel,
      completionLabel: summary.completionLabel
    });
    temporalWitnessHighlighted = true;
  }
</script>

{#if resultSets.length > 0}
  <StatTiles items={statItems} ariaLabel={`${resultNoun} summary`} />
  {#if task === "typedPath" && pathTemporalSemantics === "coValid"}
    <small class="field-note">All edges are valid together from the first common instant: {pathCommonTimeValue !== undefined ? displayMappedTime(pathCommonTimeValue) : "unavailable"}.</small>
  {:else if task === "typedPath" && pathTemporalSemantics === "orderedByStart"}
    <small class="field-note">The validity start times of the chosen records are {pathStrictTemporalOrder ? "strictly increasing" : "non-decreasing"}.</small>
  {/if}
  <div class="results">
    <div class="results-heading">
      <strong>{task === "typedPath" ? "Typed path and steps" : "Shortest path"}</strong>
      <button type="button" class="csv-button" aria-label={`Download the ${resultNoun} as CSV`} on:click={exportResults}>CSV</button>
    </div>
    <ul class="result-list">
      {#each resultSets as nodeSet, index}
        {@const resultSignature = nodeSetSignature(nodeSet)}
        {@const resultPressed = getStructuralResultPressedState(task, resultSignature, {
          activeSeparatorSignature: "",
          selectedDominatingSignature: "",
          selectedKcoreSignature: "",
          selectedKplexSignature: "",
          selectedResultSignature: highlightedSignature
        })}
        <li class="result-item" class:selected={selectedPathSignature === resultSignature}>
          <button type="button" class="result" aria-pressed={resultPressed} on:click={() => selectPath(nodeSet)}>
            <span>{index + 1}. {nodeSet.slice(0, 20).map((id) => displayNodeResultLabel(id, nodeLabelById, sourceIdByNodeId)).join(" → ")}{nodeSet.length > 20 ? ` · +${nodeSet.length - 20} more` : ""}</span>
            <span class="size">{nodeSet.length}</span>
          </button>
          <PathSequence
            nodes={pathSequenceNodes(nodeSet)}
            edges={pathSequenceEdges(nodeSet)}
            directed={directedGraph}
            ariaLabel={task === "typedPath" ? "Typed path with the edge type of each step" : "Shortest path"}
          />
          {#if selectedPathSignature === resultSignature}
            <div class="result-expansion">
              <details class="result-evidence">
                <summary>Path node list · {nodeSet.length}</summary>
                <ProgressiveList items={nodeSet} resetKey={resultSignature} label="path nodes" let:item let:index>
                  <span>{index + 1}. {displayNodeResultLabel(item, nodeLabelById, sourceIdByNodeId)}</span>
                </ProgressiveList>
              </details>
              <ol class="path-edge-witnesses" aria-label="Edge records supporting each step">
                {#if task === "typedPath"}
                  {#each pathEdgeTypeSequence as edgeType, step}
                    {@const stepProvenanceEntries = evidence.provenanceEntries(pathEdgeIdsByStep[step] ?? [])}
                    <li>
                      <strong>{edgeType}</strong>
                      <ProgressiveList items={pathEdgeIdsByStep[step] ?? []} resetKey={resultSignature} label={`edge records of ${edgeType}`} let:item>
                        <span>{sourceIdByEdgeId[item] ?? item}</span>
                      </ProgressiveList>
                      {#if pathTemporalSemantics === "orderedByStart" && pathStartTimeValuesByStep[step] !== undefined}
                        <small> · validity start: {displayMappedTime(pathStartTimeValuesByStep[step])}</small>
                      {/if}
                      {#if stepProvenanceEntries.length > 0}
                        <details class="result-evidence">
                          <summary>Declared sources · {stepProvenanceEntries.length} records</summary>
                          <ProgressiveList items={stepProvenanceEntries} resetKey={resultSignature} label="declared sources of the step" let:item>
                            <span><code>{item.label}</code>: {item.provenance}</span>
                          </ProgressiveList>
                        </details>
                      {/if}
                    </li>
                  {/each}
                {:else}
                  {#each pathEdgeIdsByStep as edgeIds, step}
                    {@const stepProvenanceEntries = evidence.provenanceEntries(edgeIds)}
                    <li>
                      <strong>{resultNodeLabel(nodeSet[step])} → {resultNodeLabel(nodeSet[step + 1])}</strong>
                      <ProgressiveList items={edgeIds} resetKey={resultSignature} label="edge records of the step" let:item>
                        <span>{sourceIdByEdgeId[item] ?? item}</span>
                      </ProgressiveList>
                      {#if stepProvenanceEntries.length > 0}
                        <details class="result-evidence">
                          <summary>Declared sources · {stepProvenanceEntries.length} records</summary>
                          <ProgressiveList items={stepProvenanceEntries} resetKey={resultSignature} label="declared sources of the step" let:item>
                            <span><code>{item.label}</code>: {item.provenance}</span>
                          </ProgressiveList>
                        </details>
                      {/if}
                    </li>
                  {/each}
                {/if}
              </ol>
              <ResultActions resultName={resultNoun} on:export2D>
                {#if task === "path"}
                  <button type="button" aria-label="Download the edge records of each step as CSV" on:click={exportPathWitnessCSV}>CSV</button>
                {/if}
              </ResultActions>
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  </div>
  {#if task === "path" && pathMinimality}
    <div class="path-minimality-explanation" aria-live="polite">
      <strong>Why no shorter path exists</strong>
      {#if pathMinimality.pathLength === 0}
        <p>The path has length zero; no shorter path is possible.</p>
      {:else}
        <p>The destination is not reachable from the source with at most {pathMinimality.pathLength - 1} {pathMinimality.pathLength - 1 === 1 ? "edge" : "edges"} in the selected graph and group.</p>
        <BarList items={minimalityBars} ariaLabel="Nodes reachable within each number of steps" labelHeader="Steps" valueHeader="Reachable nodes" />
        <details>
          <summary>Reachable nodes for each limit</summary>
          <ol>
            {#each pathMinimality.reachableByDepth as layer}
              <li>
                <strong>≤ {layer.depth} · {layer.nodeIds.length} reachable nodes</strong>
                <ProgressiveList items={layer.nodeIds} resetKey={pathMinimality} label={`nodes reachable within ${layer.depth} edges`} let:item>
                  <span>{resultNodeLabel(item)}</span>
                </ProgressiveList>
              </li>
            {/each}
          </ol>
        </details>
      {/if}
      <button type="button" class="csv-button" aria-label="Download the minimality certificate as CSV" on:click={exportPathMinimalityCSV}>CSV</button>
    </div>
  {/if}
{/if}

{#if task === "path" && pathNoRouteCertificate}
  <div class="path-minimality-explanation" aria-live="polite">
    <strong>Why no path exists within {pathNoRouteCertificate.maximumLength} {pathNoRouteCertificate.maximumLength === 1 ? "edge" : "edges"}</strong>
    <p>The destination is not reachable from the source within the limit in the selected graph and group.</p>
    <BarList items={noRouteBars} ariaLabel="Nodes reachable within each number of steps" labelHeader="Steps" valueHeader="Reachable nodes" />
    <details>
      <summary>Reachable nodes for each limit</summary>
      <ol>
        {#each pathNoRouteCertificate.reachableByDepth as layer}
          <li>
            <strong>≤ {layer.depth} · {layer.nodeIds.length} reachable nodes</strong>
            <ProgressiveList items={layer.nodeIds} resetKey={layer} label={`nodes reachable within ${layer.depth} edges`} let:item>
              <span>{resultNodeLabel(item)}</span>
            </ProgressiveList>
          </li>
        {/each}
      </ol>
    </details>
    <button type="button" class="csv-button" aria-label="Download the path diagnosis as CSV" on:click={exportPathNoRouteCSV}>CSV</button>
  </div>
{/if}

{#if task === "typedPath" && typedPathNoRouteCertificate}
  <div class="path-minimality-explanation" aria-live="polite">
    {#if "temporalSemantics" in typedPathNoRouteCertificate}
      <strong>Why no simple typed temporal path exists</strong>
      {#if typedPathNoRouteCertificate.goalReachableAsWalk}
        <p>A complete temporal path reaches the goal by revisiting {typedPathNoRouteCertificate.repeatedNodeIds.length} nodes. A separate check confirms that no simple path with the same semantics exists.</p>
        {#if typedPathNoRouteCertificate.repeatedNodeIds.length > 0}
          <div class="path-sequence">
            <strong>Revisited nodes · {typedPathNoRouteCertificate.repeatedNodeIds.length}</strong>
            <ProgressiveList items={typedPathNoRouteCertificate.repeatedNodeIds} resetKey={typedPathNoRouteCertificate} label="revisited nodes" let:item>
              <span>{resultNodeLabel(item)}</span>
            </ProgressiveList>
          </div>
        {/if}
      {:else if typedPathNoRouteCertificate.firstBlockedStep !== undefined}
        <p>The longest temporal path with repetitions covers {typedPathNoRouteCertificate.maximumPrefixLength} {typedPathNoRouteCertificate.maximumPrefixLength === 1 ? "step" : "steps"}; step {typedPathNoRouteCertificate.firstBlockedStep} ({typedPathNoRouteCertificate.edgeTypeSequence[typedPathNoRouteCertificate.firstBlockedStep - 1]}) does not extend under the selected temporal constraints.</p>
      {:else}
        <p>The complete sequence can be traversed as a temporal path with repetitions, but it does not reach the final terminal {resultNodeLabel(goalNodeId)}.</p>
      {/if}
      {#if typedPathNoRouteCertificate.temporalSemantics === "coValid" && typedPathNoRouteCertificate.commonTimeValue !== undefined}
        <p>Common instant of the result: {displayMappedTime(typedPathNoRouteCertificate.commonTimeValue)}.</p>
      {:else if typedPathNoRouteCertificate.temporalSemantics === "orderedByStart"}
        {@const orderedStartTimes = typedPathNoRouteCertificate.startTimeValuesByStep ?? []}
        {#if orderedStartTimes.length > 0}
          <details class="path-sequence">
            <summary>Validity start times per step · {orderedStartTimes.length}</summary>
            <ProgressiveList items={orderedStartTimes} resetKey={typedPathNoRouteCertificate} label="validity start times in the result" let:item let:index>
              <span>Step {index + 1}: {displayMappedTime(item)}</span>
            </ProgressiveList>
          </details>
        {:else}
          <p>The temporal result contains no steps.</p>
        {/if}
      {/if}
      <PathSequence
        nodes={typedPathNoRouteCertificate.walk.nodeIds.map((id) => ({ id, label: resultNodeLabel(id) }))}
        edges={typedPathNoRouteCertificate.walk.edgeIdsByStep.map((_, step) => ({ label: temporalWalkTypes[step] ?? "" }))}
        directed={directedGraph}
        ariaLabel="Longest temporal path with repetitions"
      />
      <ol>
        {#each typedPathNoRouteCertificate.walk.edgeIdsByStep as edgeIds, step}
          <li>
            <strong>{resultNodeLabel(typedPathNoRouteCertificate.walk.nodeIds[step])} → {resultNodeLabel(typedPathNoRouteCertificate.walk.nodeIds[step + 1])} · {typedPathNoRouteCertificate.edgeTypeSequence[step]}</strong>
            <ProgressiveList items={edgeIds} resetKey={typedPathNoRouteCertificate} label={`edge records of step ${step + 1}`} let:item>
              <span>{sourceIdByEdgeId[item] ?? item}</span>
            </ProgressiveList>
          </li>
        {/each}
      </ol>
      <button type="button" aria-pressed={temporalWitnessHighlighted} on:click={highlightTypedPathNoRouteWitness}>Highlight the temporal result</button>
      {#if temporalWitnessHighlighted}
        <ResultActions resultName="longest temporal path" on:export2D />
      {/if}
    {:else}
      <strong>Why no simple typed path exists</strong>
      {#if typedPathNoRouteCertificate.goalReachableAsWalk}
        <p>The sequence reaches the final terminal if repetitions are allowed. The search did not find a simple path: every typed path connecting these terminals must therefore revisit at least one node.</p>
      {:else if typedPathNoRouteCertificate.firstEmptyStep !== undefined}
        <p>No node is reachable after step {typedPathNoRouteCertificate.firstEmptyStep} ({typedPathNoRouteCertificate.edgeTypeSequence[typedPathNoRouteCertificate.firstEmptyStep - 1]}). The previous levels show the traversable prefixes.</p>
      {:else}
        <p>The sequence does not reach the final terminal; the last level shows where prefix reachability ends.</p>
      {/if}
      <BarList items={typedNoRouteBars} ariaLabel="Nodes reachable after each step of the type sequence" labelHeader="Step" valueHeader="Reachable nodes" />
      <details>
        <summary>Nodes reachable after each prefix</summary>
        <ol>
          {#each typedPathNoRouteCertificate.reachableByStep as layer}
            <li>
              <strong>{layer.step === 0 ? "Start" : `After step ${layer.step} (${typedPathNoRouteCertificate.edgeTypeSequence[layer.step - 1]})`} · {layer.nodeIds.length} nodes</strong>
              {#if layer.nodeIds.length > 0}
                <ProgressiveList items={layer.nodeIds} resetKey={typedPathNoRouteCertificate} label={`nodes reachable after step ${layer.step}`} let:item>
                  <span>{resultNodeLabel(item)}</span>
                </ProgressiveList>
              {:else}
                <span>no nodes</span>
              {/if}
            </li>
          {/each}
        </ol>
      </details>
    {/if}
    <button type="button" class="csv-button" aria-label="Download the typed path diagnosis as CSV" on:click={exportTypedPathNoRouteCSV}>CSV</button>
  </div>
{/if}
