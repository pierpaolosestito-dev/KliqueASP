import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const graphApp = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");
const counterfactualPanel = await readFile(
  new URL("../src/lib/kliqueasp/components/StructuralCompletionCounterfactualPanel.svelte", import.meta.url),
  "utf8"
);

test("structural counterfactual validation names the selected graph concept and parameter", () => {
  assert.match(graphApp, /The selected node is not recognized in the current projection/);
  assert.match(graphApp, /The s-plex parameter s must be a positive integer/);
  assert.match(graphApp, /The threshold k must be an integer greater than or equal to \$\{structuralParameter\}/);
  assert.doesNotMatch(graphApp, /The target node is not mappable|target value [sk]|target threshold k/);
  assert.match(graphApp, /To compare node membership, enable the enumeration of all maximum-cardinality s-plexes/);
  assert.match(graphApp, /The counterfactual membership analysis requires an undirected projection/);
  assert.match(graphApp, /The s-plex membership search is not available/);
  assert.doesNotMatch(graphApp, /compare the membership|membership counterfactual|ASP search of the membership counterfactual/);
});

test("optional s-plex and k-core explanations avoid solver jargon and announce updated status", () => {
  const assignments = [...graphApp.matchAll(/structural(?:KPlex|KCore)(?:Membership)?CounterfactualWhyNotMessage\s*=/g)];
  assert.ok(assignments.length >= 8, "le tre diagnosi opzionali devono mantenere lo stato esplicativo");
  for (const assignment of assignments) {
    const end = graphApp.indexOf(";", assignment.index);
    const expression = graphApp.slice(assignment.index, end + 1);
    const messages = [...expression.matchAll(/"([^"\\]*(?:\\.[^"\\]*)*)"/g)]
      .map(([, message]) => message)
      .filter((message) => message.length > 30);
    for (const message of messages) {
      assert.doesNotMatch(message, /solver|why-not|clingo|answer set|infeasibilit|target/i);
    }
  }

  assert.match(counterfactualPanel, /<small role="status" aria-live="polite">\{whyNotMessage\}<\/small>/);
  assert.match(counterfactualPanel, /<small role="status" aria-live="polite">\{kCoreWhyNotMessage\}<\/small>/);
  assert.match(counterfactualPanel, /<small role="status" aria-live="polite">\{kCoreMembershipWhyNotMessage\}<\/small>/);
});

test("the verified no-coverage diagnosis stays in graph terms", () => {
  assert.match(graphApp, /Coverage is impossible, but the verification of the uncovered nodes/);
  assert.match(graphApp, /the uncovered nodes are verified on the current projection/);
  assert.doesNotMatch(graphApp, /Coverage is impossible, but the target diagnosis|ASP certificate does not match/);
});
