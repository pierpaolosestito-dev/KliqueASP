import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const contextualPanel = await readFile(
  new URL("../src/lib/kliqueasp/components/ContextualCliquePanel.svelte", import.meta.url),
  "utf8"
);
const structuralPanel = await readFile(
  new URL("../src/lib/kliqueasp/components/StructuralAnalysisPanel.svelte", import.meta.url),
  "utf8"
);
const typedPathPanel = await readFile(
  new URL("../src/lib/kliqueasp/components/TypedPathCounterfactualPanel.svelte", import.meta.url),
  "utf8"
);
const contextualSemantics = contextualPanel.match(/<p class="semantics">([\s\S]*?)<\/p>/)?.[1] ?? "";

test("contextual-group copy keeps the definition brief and moves interpretation details to disclosures", () => {
  assert.match(contextualSemantics, /Every pair must share a context; different pairs may share different ones\. The measure is structural\./);
  assert.doesNotMatch(contextualSemantics, /social meaning/);
  assert.match(contextualPanel, /<details class="semantics-detail">\s*<summary>How to interpret this measure<\/summary>/);
  assert.match(contextualPanel, /It does not require a single context shared by the whole group and does not by itself attribute social meaning to the ties\./);
  assert.match(contextualPanel, /<details class="contextual-config">\s*<summary>Included types and relationships<\/summary>/);
  assert.match(contextualPanel, /<dt>Focal nodes<\/dt><dd><code>\{JSON\.stringify\(config\.focusNodeTypes\)\}<\/code><\/dd>/);
  assert.match(contextualPanel, /<dt>Context nodes<\/dt><dd><code>\{JSON\.stringify\(config\.contextNodeTypes\)\}<\/code><\/dd>/);
  assert.match(contextualPanel, /<dt>Relationships<\/dt><dd><code>\{JSON\.stringify\(config\.edgeTypes\)\}<\/code><\/dd>/);
  assert.doesNotMatch(contextualPanel, /<details class="(?:semantics-detail|contextual-config)" open/);
  assert.doesNotMatch(contextualSemantics, /cohesion is pairwise/);
});

test("community-topology copy separates edit cost from modularity score and preserves the source graph", () => {
  assert.match(structuralPanel, /Evaluates the candidate edge changes in the project/);
  assert.match(structuralPanel, /Their cost is distinct from the modularity score; the original graph remains unchanged\./);
});

test("separator evidence keeps a short summary and opens the exact cut semantics on request", () => {
  assert.match(structuralPanel, /<small>The certificate verifies that the removals separate the terminals and respect the selected minimum objective\.<\/small>/);
  assert.match(structuralPanel, /<details class="field-note separator-certificate-details">\s*<summary>How the separation is verified<\/summary>/);
  assert.match(structuralPanel, /The reachable side is recomputed on the graph after the removals\./);
  assert.match(structuralPanel, /every record crossing the two sides must be removed/);
  assert.match(structuralPanel, /every crossing edge must touch a removed node/);
  assert.match(structuralPanel, /The selected objective minimizes the number or cost of the removals\./);
  assert.doesNotMatch(structuralPanel, /<details class="field-note separator-certificate-details" open/);
  assert.match(structuralPanel, /\.separator-certificate-details summary:focus-visible/);
});

test("weighted node-separator setup keeps the required mapping visible and numeric limits optional", () => {
  assert.match(structuralPanel, /In Data → Advanced mapping, assign a positive integer cost to each removable node; the terminals stay protected\./);
  assert.match(structuralPanel, /<details class="field-note separator-configuration-details">\s*<summary>Cost details<\/summary>/);
  assert.match(structuralPanel, /The result minimizes the sum of the costs, within the safe numeric limit\./);
  assert.match(structuralPanel, /The cost does not replace descriptive attributes\./);
  assert.match(structuralPanel, /Paths follow edges in the declared direction\./);
  assert.match(structuralPanel, /Ties are undirected\./);
  assert.doesNotMatch(structuralPanel, /<details class="field-note separator-configuration-details" open/);
  assert.match(structuralPanel, /\.separator-configuration-details summary:focus-visible/);
});

test("typed-path diagnostics preserve scope, temporal semantics, and simple-path distinctions concisely", () => {
  assert.match(typedPathPanel, /Examines \{whyNot\.candidateEdgeIds\.length\} candidate edges and the observed ones\./);
  assert.match(typedPathPanel, /Maximal graph: \{whyNot\.candidateEdgeIds\.length\} candidate edges plus the observed edges\./);
  assert.match(typedPathPanel, /Temporal semantics: \{temporalSemanticsLabel\(whyNot\.temporalSemantics\)\}/);
  assert.match(typedPathPanel, /The goal is reachable only by repeating nodes; no simple path exists \(\{whyNot\.repeatedNodeIds\.length\} nodes revisited\)\./);
  assert.match(typedPathPanel, /Stops after \{whyNot\.maximumPrefixLength\} steps/);
  assert.match(typedPathPanel, /No node is reachable after step \{whyNot\.firstEmptyStep\}/);
  assert.match(typedPathPanel, /The full sequence does not reach the goal, but some intermediate prefixes are possible\./);
  assert.doesNotMatch(typedPathPanel, /The check includes all observed edges and all/);
});
