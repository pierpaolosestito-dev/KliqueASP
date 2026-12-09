<script lang="ts">
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "../../graph/formatNumber.ts";
  import { displayNodeResultLabel } from "../../graph/nodeResultLabel.ts";
  import { OTHER_COMPONENTS_ID, nodeSetSignature, summarizeComponentSizes } from "../../graph/structuralChartData.ts";
  import { getStructuralResultPressedState } from "../../graph/structuralResultSelection";
  import ProgressiveList from "../ProgressiveList.svelte";
  import ResultListPager from "../ResultListPager.svelte";
  import StatTiles from "../charts/StatTiles.svelte";
  import BarList from "../charts/BarList.svelte";
  import ResultActions from "../analysis/ResultActions.svelte";

  export let task: "components" | "weakComponents" | "strongComponents" = "components";
  export let resultSets: string[][] = [];
  export let highlightedNodeIds: string[] = [];
  export let timeMs: number | undefined;
  export let nodeLabelById: Record<string, string> = {};
  export let sourceIdByNodeId: Record<string, string> = {};
  export let exportResults: () => void = () => {};

  const dispatch = createEventDispatcher();
  const resultSetPageSize = 50;
  let visibleResultSetLimit = resultSetPageSize;
  let selectedComponentSignature = "";
  let previousResultSets = resultSets;

  $: if (resultSets !== previousResultSets) {
    previousResultSets = resultSets;
    visibleResultSetLimit = resultSetPageSize;
    selectedComponentSignature = "";
  }
  $: visibleResultSets = resultSets.slice(0, visibleResultSetLimit);
  $: componentNoun = task === "components"
    ? "connected component"
    : task === "weakComponents" ? "weakly connected component" : "strongly connected component";
  $: highlightedSignature = nodeSetSignature(highlightedNodeIds);
  $: largestComponentSize = resultSets.reduce((largest, component) => Math.max(largest, component.length), 0);
  $: singletonCount = resultSets.filter((component) => component.length === 1).length;
  $: componentBars = summarizeComponentSizes(resultSets, 10).map((bar) => ({
    id: bar.id,
    label: bar.componentIndex === null
      ? `Other (${bar.componentCount} components)`
      : `Component ${bar.componentIndex + 1}`,
    value: bar.size,
    valueLabel: `${formatNumber(bar.size, 0)} ${bar.size === 1 ? "node" : "nodes"}`,
    title: bar.componentIndex === null
      ? `${bar.componentCount} smaller components with ${bar.size} nodes in total`
      : `Component ${bar.componentIndex + 1}: ${bar.size} ${bar.size === 1 ? "node" : "nodes"}. Select to highlight it.`,
    emphasis: bar.componentIndex !== null && bar.size === largestComponentSize
  }));
  $: selectedBarId = resultSets.findIndex((component) => nodeSetSignature(component) === highlightedSignature && component.length > 0);
  $: statItems = [
    { label: task === "components" ? "Components" : task === "weakComponents" ? "Weak components" : "Strong components", value: formatNumber(resultSets.length, 0), emphasis: true },
    { label: "Largest", value: `${formatNumber(largestComponentSize, 0)} ${largestComponentSize === 1 ? "node" : "nodes"}` },
    { label: "Single-node", value: formatNumber(singletonCount, 0) },
    ...(timeMs !== undefined ? [{ label: "Time", value: `${formatNumber(timeMs, 1)} ms` }] : [])
  ];

  function resultNodeLabel(nodeId: string): string {
    return displayNodeResultLabel(nodeId, nodeLabelById, sourceIdByNodeId);
  }

  function selectComponent(nodeIds: string[]) {
    selectedComponentSignature = nodeSetSignature(nodeIds);
    dispatch("highlight", nodeIds);
  }

  function selectBar(id: string) {
    if (id === OTHER_COMPONENTS_ID) return;
    const component = resultSets[Number(id)];
    if (!component) return;
    if (Number(id) >= visibleResultSetLimit) visibleResultSetLimit = Number(id) + 1;
    selectComponent(component);
  }
</script>

{#if resultSets.length > 0}
  <StatTiles items={statItems} ariaLabel={`${componentNoun} summary`} />
  {#if resultSets.length > 1}
    <div class="chart-block">
      <strong class="chart-title">Component sizes</strong>
      <BarList
        items={componentBars}
        ariaLabel="Nodes per component, largest first; select a component to highlight it"
        labelHeader="Component"
        valueHeader="Nodes"
        selectable
        selectedId={selectedBarId >= 0 ? String(selectedBarId) : ""}
        on:select={(event) => selectBar(event.detail.id)}
      />
    </div>
  {/if}
  <div class="results">
    <div class="results-heading">
      <strong>{task === "components" ? "Nodes per component" : task === "weakComponents" ? "Nodes per weakly connected component" : "Nodes per strongly connected component"}</strong>
      <button type="button" class="csv-button" aria-label={`Download the ${componentNoun}s as CSV`} on:click={exportResults}>CSV</button>
    </div>
    <ul class="result-list">
      {#each visibleResultSets as nodeSet, index}
        {@const resultSignature = nodeSetSignature(nodeSet)}
        {@const resultPressed = getStructuralResultPressedState(task, resultSignature, {
          activeSeparatorSignature: "",
          selectedDominatingSignature: "",
          selectedKcoreSignature: "",
          selectedKplexSignature: "",
          selectedResultSignature: highlightedSignature
        })}
        <li class="result-item" class:selected={selectedComponentSignature === resultSignature}>
          <button type="button" class="result" aria-pressed={resultPressed} on:click={() => selectComponent(nodeSet)}>
            <span>{index + 1}. {nodeSet.slice(0, 20).map((id) => resultNodeLabel(id)).join(", ")}{nodeSet.length > 20 ? ` · +${nodeSet.length - 20} more` : ""}</span>
            <span class="size">{nodeSet.length}</span>
          </button>
          {#if selectedComponentSignature === resultSignature}
            <div class="result-expansion">
              <details class="result-evidence">
                <summary>Node list · {nodeSet.length}</summary>
                <ProgressiveList items={nodeSet} resetKey={resultSignature} label="component nodes" let:item>
                  <span>{resultNodeLabel(item)}</span>
                </ProgressiveList>
              </details>
              <ResultActions resultName={`${componentNoun} ${index + 1}`} on:export2D />
            </div>
          {/if}
        </li>
      {/each}
    </ul>
    <ResultListPager
      total={resultSets.length}
      visible={visibleResultSets.length}
      pageSize={resultSetPageSize}
      label="components"
      showMore={() => visibleResultSetLimit += resultSetPageSize}
    />
  </div>
{/if}
