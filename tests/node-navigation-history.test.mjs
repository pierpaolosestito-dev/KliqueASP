import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../src/lib/kliqueasp/${path}`, import.meta.url), "utf8");
const [graphApp, historyPanel, infoPanel] = await Promise.all([
  read("GraphApp.svelte"),
  read("components/HistoryPanel.svelte"),
  read("components/InfoPanel.svelte")
]);

test("going back through the history never drops a visited node", () => {
  assert.doesNotMatch(graphApp, /truncateHistoryTo|startHistory/);
  assert.match(graphApp, /onJumpTo=\{\(id, index\) => selectRoot\(id, "revisit", true, index\)\}/);
  assert.match(graphApp, /if \(historyMode === "visit"\) pushHistory\(node\.id, node\.label\);\s*else currentHistoryIndex = historyIndex;/);
});

test("every node opened from the graph, search or analyses is added to the history", () => {
  assert.doesNotMatch(graphApp, /selectRoot\([^)]*"start"/);
  assert.match(graphApp, /function selectRoot\(id: string, historyMode: "visit" \| "revisit" = "visit"/);
});

test("the history marks the node shown now", () => {
  assert.match(historyPanel, /export let currentIndex = -1;/);
  assert.match(historyPanel, /aria-current=\{i === currentIndex \? "step" : undefined\}/);
  assert.match(historyPanel, /on:click=\{\(\) => onJumpTo\(item\.id, i\)\}/);
});

test("the node details can be closed to return to the whole graph", () => {
  assert.match(infoPanel, /class="info-close"[\s\S]*?on:click=\{onClose\}/);
  assert.match(graphApp, /onClose=\{closeNodeDetails\}/);
  const close = graphApp.slice(graphApp.indexOf("function closeNodeDetails"), graphApp.indexOf("function backToRoot"));
  assert.match(close, /rootSelectedId = null;/);
  assert.match(close, /selectedNode = null;/);
  assert.match(close, /neighborhoodFocusNodeIds = null;/);
  assert.match(close, /zoomToFit/);
  // Closing keeps what the user built: the visited nodes and the analysis results.
  assert.doesNotMatch(close, /clearHistory|updateHistory|cliqueNodes/);
});
