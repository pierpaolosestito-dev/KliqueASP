import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { normalizeGraphData } from "../src/lib/kliqueasp/graph/graphModel.ts";
import {
  explainGraphDiagnostic,
  getTasksRequiringCapability
} from "../src/lib/kliqueasp/graph/graphDiagnosticExplanation.ts";

const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));

test("the running example reports which nodes have no group and that nothing is disabled", async () => {
  const data = await readJson("../src/lib/kliqueasp/data/examples/running-example.json");
  const config = await readJson("../src/lib/kliqueasp/data/examples/running-example.config.json");
  const graph = normalizeGraphData(data, config);

  assert.equal(graph.valid, true);
  const diagnostic = graph.diagnostics.find((entry) => entry.code === "incomplete-capability-nodeGroups");
  assert.ok(diagnostic, "the partial groups of the running example are reported");
  assert.equal(diagnostic.severity, "warning");
  assert.equal(diagnostic.capability, "nodeGroups");
  assert.deepEqual(diagnostic.incompleteElements, ["b", "d", "u"]);
  assert.equal(diagnostic.incompleteCount, 3);
  assert.equal(diagnostic.elementCount, 5);

  const explained = explainGraphDiagnostic(diagnostic);
  assert.equal(explained.summary, "Groups are mapped, but 3 of 5 nodes have no valid value: b, d, u.");
  assert.match(explained.explanation, /capability check that runs when the graph is loaded, before any ASP facts/);
  assert.match(explained.explanation, /no group\/2 and node_group\/2 fact/);
  assert.match(explained.explanation, /No analysis requires this capability, so nothing is disabled\./);
  assert.equal(explained.action, undefined);
  assert.deepEqual(getTasksRequiringCapability("nodeGroups"), []);
});

test("an incomplete capability that tasks require names the disabled analyses and the remedy", () => {
  const graph = normalizeGraphData({
    nodes: [{ id: "a" }, { id: "b" }],
    edges: [
      { id: "e1", source: "a", target: "b", relation: "mentor" },
      { id: "e2", source: "a", target: "b" }
    ]
  }, {
    schemaVersion: 2,
    graphMapping: { edge: { idField: "$.id", typeField: "$.relation", identity: "multigraph" } }
  });
  const diagnostic = graph.diagnostics.find((entry) => entry.code === "incomplete-capability-edgeTypes");
  assert.ok(diagnostic);
  assert.deepEqual(diagnostic.incompleteElements, ["e2"]);

  const explained = explainGraphDiagnostic(diagnostic);
  assert.equal(explained.summary, "Edge types are mapped, but 1 of 2 edges have no valid value: e2.");
  assert.match(explained.explanation, /no edge_type\/2 fact/);
  assert.match(explained.explanation, /Analyses that require it stay disabled until every edge has a value: .*contextual clique/);
  assert.match(explained.action ?? "", /Data and configuration/);
});

test("other diagnostics keep their message and say at which stage they were found", () => {
  const warning = explainGraphDiagnostic({ code: "generated-edge-id", severity: "warning", message: "edge 3: no mapped ID; assigned local ID 'edge_3'" });
  assert.equal(warning.summary, "edge 3: no mapped ID; assigned local ID 'edge_3'");
  assert.match(warning.explanation, /assigned a local one/);
  assert.match(warning.explanation, /Warnings do not stop the translation into ASP facts/);

  const error = explainGraphDiagnostic({ code: "unknown-endpoint", severity: "error", message: "edge 1: unknown target 'z'" });
  assert.match(error.explanation, /Errors stop the translation of the graph into ASP facts/);
});

test("the graph check panel is centred above the toolbar and can be dismissed", async () => {
  const app = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");
  assert.match(app, /\.graph-check-backdrop \{[\s\S]*?position: fixed;[\s\S]*?inset: 0;[\s\S]*?z-index: calc\(var\(--modal-z, 999\) - 99\);[\s\S]*?place-items: center;/);
  assert.match(app, /\{#each explainedGraphDiagnostics as diagnostic\}[\s\S]*?\{diagnostic\.explanation\}/);
  assert.match(app, /on:click=\{dismissGraphDiagnostics\}>Dismiss<\/button>/);
  assert.match(app, /This check is not an ASP program: the loader validates the JSON data/);
  assert.match(app, /if \(event\.key !== "Escape"\) return;[\s\S]*?dismissGraphDiagnostics\(\);/);
});
