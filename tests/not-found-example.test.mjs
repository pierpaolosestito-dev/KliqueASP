import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { buildNotFoundExample, buildNotFoundGraph } from "../src/lib/kliqueasp/graph/notFoundGraph.ts";
import { isWorkspaceExampleId } from "../src/lib/kliqueasp/graph/exampleCatalog.ts";
import { normalizeGraphData } from "../src/lib/kliqueasp/graph/graphModel.ts";

const sandbox = await readFile(new URL("../src/routes/Sandbox/+page.svelte", import.meta.url), "utf8");

test("only the catalogue's identifiers name a workspace example", () => {
  assert.equal(isWorkspaceExampleId("running-example"), true);
  assert.equal(isWorkspaceExampleId("karate-club"), true);
  assert.equal(isWorkspaceExampleId("example-non-esistente"), false);
  assert.equal(isWorkspaceExampleId(""), false);
  assert.equal(isWorkspaceExampleId(null), false);
});

test("the edges of the 404 graph draw three connected digits", () => {
  const { nodes, links } = buildNotFoundGraph();
  const ids = new Set(nodes.map((node) => node.id));
  assert.equal(ids.size, nodes.length);
  for (const link of links) {
    assert.ok(ids.has(link.source) && ids.has(link.target));
    assert.notEqual(link.source, link.target);
    const [a, b] = [link.source, link.target].map((id) => nodes.find((node) => node.id === id));
    assert.equal(a.digit, b.digit, "an edge never joins two digits");
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 15, "edges join neighbouring points of a stroke");
  }
  for (const digit of [0, 1, 2]) {
    const members = nodes.filter((node) => node.digit === digit).map((node) => node.id);
    const reached = new Set([members[0]]);
    const queue = [members[0]];
    while (queue.length) {
      const current = queue.pop();
      for (const link of links) {
        const next = link.source === current ? link.target : link.target === current ? link.source : null;
        if (next && !reached.has(next)) { reached.add(next); queue.push(next); }
      }
    }
    assert.equal(reached.size, members.length, `digit ${digit} is one connected stroke drawing`);
  }
  // Both 4s are the same drawing, shifted; the 0 is a closed loop (every node has degree 2).
  const zero = nodes.filter((node) => node.digit === 1).map((node) => node.id);
  for (const id of zero) assert.equal(links.filter((l) => l.source === id || l.target === id).length, 2);
});

test("the 404 example loads like any example and every node keeps its pinned place", () => {
  const example = buildNotFoundExample("example-non-esistente");
  const graph = normalizeGraphData(example.dataset, example.config);
  assert.equal(graph.valid, true);
  assert.deepEqual(graph.diagnostics.filter((d) => d.severity !== "info"), []);
  assert.equal(graph.nodes.length, Object.keys(example.positions).length);
  for (const node of graph.nodes) assert.ok(example.positions[node.id], `${node.id} has no pinned position`);
  assert.match(example.dataset.metadata.note, /example-non-esistente/);
});

test("an unknown example opens the 404 graph in an isolated tab, never the saved session", () => {
  assert.match(sandbox, /const missingExampleId = startAction === "example" \? readMissingWorkspaceExampleId\(window\.location\.search\) : null;/);
  assert.match(sandbox, /if \(startAction === "example"\) \{\s*sessionPersistenceEnabled = false;[\s\S]*?if \(missingExampleId !== null\) \{[\s\S]*?loadNotFoundExample\(missingExampleId\);/);
  assert.match(sandbox, /cleanUrl\.searchParams\.set\("example", missingExampleId \?\? exampleId\);/);
  assert.match(sandbox, /pinnedNodePositions=\{notFoundDatasetText !== "" && appliedDatasetText === notFoundDatasetText \? notFoundNodePositions : null\}/);
});
