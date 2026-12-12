import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const read = (relative) => JSON.parse(readFileSync(new URL(`../${relative}`, import.meta.url), "utf8"));
const examples = "src/lib/kliqueasp/data/examples";
const nodesOf = (data) => data.nodes ?? [];

// Each workspace example with the dataset its node types are read from.
const EXAMPLES = {
  "running-example": `${examples}/running-example.json`,
  "karate-club": `${examples}/karate-club.json`,
  "davis-southern-women": `${examples}/davis-southern-women.json`,
  "gahuku-gama-signed": `${examples}/gahuku-gama-signed.json`,
  "temporal-edge-projection": `${examples}/temporal-edge-projection.json`,
  "sociopatterns-invs-100-minute": `${examples}/sociopatterns-invs-100-minute.json`,
  "sociopatterns-invs-full": "static/examples/sociopatterns-invs-full.json",
  "synthetic-graph": `${examples}/synthetic-graph.json`,
  "synthetic-graph-directed": `${examples}/synthetic-graph.json`,
  "asp-mini-synthetic": `${examples}/asp-mini-synthetic.json`,
  "enterprise-network": `${examples}/enterprise-network.json`,
  "bitcoin-otc": "static/examples/bitcoin-otc-bootstrap.json"
};

for (const [id, dataset] of Object.entries(EXAMPLES)) {
  test(`${id} draws every node type with an icon of its own`, () => {
    const config = read(`${examples}/${id}.config.json`);
    const types = new Set(nodesOf(read(dataset)).map((node) => node.type ?? "default"));
    assert.ok(types.size > 0);
    for (const type of types) {
      const icon = config.nodeTypes?.[type]?.icon;
      assert.ok(icon, `${id}: node type "${type}" has no icon`);
      assert.doesNotMatch(icon, /PsychologyHistoryGraph/);
      assert.ok(existsSync(new URL(`../static/${icon}`, import.meta.url)), `${icon} is missing from static/`);
    }
  });
}

test("examples of different datasets do not share icons", () => {
  const owner = new Map();
  const family = (id) => (id.startsWith("synthetic-graph") || id === "asp-mini-synthetic" ? "synthetic" : id.replace(/-(100-minute|full)$/, ""));
  for (const id of Object.keys(EXAMPLES)) {
    for (const { icon } of Object.values(read(`${examples}/${id}.config.json`).nodeTypes ?? {})) {
      if (!icon) continue;
      const previous = owner.get(icon);
      assert.ok(!previous || previous === family(id), `${icon} is used by ${previous} and ${id}`);
      owner.set(icon, family(id));
    }
  }
});

test("a node type without a configured icon never borrows the Psychology icons", () => {
  const app = readFileSync(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");
  const body = app.slice(app.indexOf("function getConfiguredNodeIcon"), app.indexOf("const failedIconPaths"));
  assert.doesNotMatch(body, /DEFAULT_GRAPH_CONFIG/);
});
