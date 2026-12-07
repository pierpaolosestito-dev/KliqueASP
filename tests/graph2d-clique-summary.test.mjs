import test from "node:test";
import assert from "node:assert/strict";
import { buildGraph2DCliqueResultLabel } from "../src/lib/kliqueasp/graph/graph2DCliqueSummary.ts";

test("distingue le clique di taglia massima dalle soluzioni ottime", () => {
  assert.equal(buildGraph2DCliqueResultLabel({
    mode: "maximum", highlightedNodeCount: 4, resultCount: 2, group: "cohort A"
  }), "Maximum-size clique · 4 highlighted nodes · 2 optimal solutions · group cohort A");
  assert.equal(buildGraph2DCliqueResultLabel({
    mode: "maximum", highlightedNodeCount: 3, resultCount: 1
  }), "Maximum-size clique · 3 highlighted nodes · 1 optimal solution");
});

test("distingue clique massimali e tutte le clique con la cardinalità mostrata", () => {
  assert.equal(buildGraph2DCliqueResultLabel({
    mode: "maximal", highlightedNodeCount: 5, resultCount: 3
  }), "Maximal cliques · 3 results · 5 highlighted nodes");
  assert.equal(buildGraph2DCliqueResultLabel({
    mode: "all", highlightedNodeCount: 4, resultCount: 1, group: "research"
  }), "All cliques · 1 result · 4 highlighted nodes · group research");
});

test("normalizza i conteggi e ignora modalità non riconosciute", () => {
  assert.equal(buildGraph2DCliqueResultLabel({
    mode: "maximal", highlightedNodeCount: -3, resultCount: Number.NaN
  }), "Maximal cliques · 0 results · 0 highlighted nodes");
  assert.equal(buildGraph2DCliqueResultLabel({
    mode: "unknown", highlightedNodeCount: 3, resultCount: 1
  }), null);
});
