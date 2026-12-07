import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const graphApp = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");
const scopeSummary = await readFile(new URL("../src/lib/kliqueasp/components/AnalysisProjectionScopeSummary.svelte", import.meta.url), "utf8");
const scope = await readFile(new URL("../src/lib/kliqueasp/graph/analysisProjectionScope.ts", import.meta.url), "utf8");

test("node-type filters are searchable, counted, paginated, resettable, and applied to the projection", () => {
  assert.match(graphApp, /const typeFiltersEnabled = GRAPH_CONFIG\.filters\?\.types \?\? true/);
  assert.match(graphApp, /aria-label="Search for a node type in the projection filter"/);
  assert.match(graphApp, /availableTypeCounts\[type\] \?\? 0/);
  assert.match(graphApp, /label="available types"/);
  assert.match(graphApp, /class="filter-reset"[\s\S]*?on:click=\{clearTypeFilters\}[\s\S]*?>All<\/button>/);
  assert.match(graphApp, /return selectedTypes\.has\(node\.type\)/);
  assert.match(graphApp, /passesTypeFilter: nodePassesTypeFilters/);
});

test("degree filters distinguish incident, incoming, and outgoing edge records", () => {
  assert.match(graphApp, /Exclude isolated nodes/);
  assert.match(graphApp, /Exclude nodes with no incoming edges/);
  assert.match(graphApp, /Exclude nodes with no outgoing edges/);
  assert.match(graphApp, /if \(filter !== "excludeIsolated" && graphDirection !== "directed"\) return/);
  assert.match(graphApp, /candidateLinks = timelineQualifiedLinks\.filter/);
  assert.match(graphApp, /filterNodeIdsByDegree\(candidateNodes, candidateLinks/);
  assert.match(graphApp, /degreeFilters: \{ \.\.\.nodeDegreeFilters \}/);
  assert.match(graphApp, /Degree is measured after the other filters and before these exclusions, which combine with one another/);
});

test("analysis scope reports the degree filters that produced the selected projection", () => {
  assert.match(scope, /viewDegreeFilters\?/);
  assert.match(scopeSummary, /GraphFilterSummary types=\{scope\.viewTypes\} groups=\{scope\.viewGroups\} degreeFilters=\{scope\.viewDegreeFilters\}/);
  assert.match(scopeSummary, /degreeFilters=\{scope\.viewDegreeFilters\}/);
});
