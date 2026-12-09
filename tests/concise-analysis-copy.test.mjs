import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { readStructuralPanelSource } from "./helpers/structuralPanelSource.mjs";

const contextualPanel = await readFile(
  new URL("../src/lib/kliqueasp/components/ContextualCliquePanel.svelte", import.meta.url),
  "utf8"
);
const structuralPanel = await readStructuralPanelSource();
const typedPathPanel = await readFile(
  new URL("../src/lib/kliqueasp/components/TypedPathCounterfactualPanel.svelte", import.meta.url),
  "utf8"
);
const contextualIntro = contextualPanel.match(/<p class="tab-question">([\s\S]*?)<\/p>/)?.[1] ?? "";
const contextualMethodStart = contextualPanel.indexOf("<MethodDetails>");
const contextualMethod = contextualMethodStart >= 0
  ? contextualPanel.slice(contextualMethodStart, contextualPanel.indexOf("</MethodDetails>", contextualMethodStart))
  : "";

test("contextual-group copy keeps a one-line question visible and the interpretation in the collapsed method block", () => {
  assert.match(contextualIntro, /Finds the largest group of selected nodes in which every pair shares a context node\./);
  assert.doesNotMatch(contextualIntro, /social meaning|cohesion is pairwise/);
  assert.ok(contextualMethod, "the contextual clique keeps its method details");
  assert.match(contextualMethod, /Every pair must share a context; different pairs may share different ones\. The measure is structural\./);
  assert.match(contextualMethod, /It does not require a single context shared by the whole group and does not by itself attribute social meaning to the ties\./);
  assert.match(contextualMethod, /<dt>Selected node types<\/dt><dd><code>\{JSON\.stringify\(config\.focusNodeTypes\)\}<\/code><\/dd>/);
  assert.match(contextualMethod, /<dt>Context nodes<\/dt><dd><code>\{JSON\.stringify\(config\.contextNodeTypes\)\}<\/code><\/dd>/);
  assert.match(contextualMethod, /<dt>Relationships<\/dt><dd><code>\{JSON\.stringify\(config\.edgeTypes\)\}<\/code><\/dd>/);
  assert.match(contextualPanel, /import MethodDetails from "\.\/analysis\/MethodDetails\.svelte"/);
});

test("community-topology copy separates edit cost from modularity score and preserves the source graph", () => {
  assert.match(structuralPanel, /Evaluates the candidate edge changes in the project/);
  assert.match(structuralPanel, /Their cost is distinct from the modularity score; the original graph remains unchanged\./);
});

test("separator evidence keeps a short summary and opens the exact cut semantics on request", () => {
  // The verification semantics live in the collapsed Method details block, not next to the result.
  const methodStart = structuralPanel.indexOf("<MethodDetails>");
  const method = structuralPanel.slice(methodStart, structuralPanel.indexOf("</MethodDetails>", methodStart));
  assert.ok(methodStart >= 0);
  assert.match(method, /<p class="separator-certificate-details">How the separation is verified: the certificate verifies that the removals separate the terminals and respect the selected minimum objective\./);
  assert.match(method, /The reachable side is recomputed on the graph after the removals\./);
  assert.match(method, /every record crossing the two sides must be removed/);
  assert.match(method, /every crossing edge must touch a removed node/);
  assert.match(method, /The selected objective minimizes the number or cost of the removals\./);
  assert.match(structuralPanel, /import MethodDetails from "\.\/analysis\/MethodDetails\.svelte"/);
});

test("weighted node-separator setup keeps the required mapping visible and numeric limits optional", () => {
  assert.match(structuralPanel, /In Data → Advanced mapping, assign a positive integer cost to each removable node; the terminals stay protected\./);
  const methodStart = structuralPanel.indexOf("<MethodDetails>");
  const method = structuralPanel.slice(methodStart, structuralPanel.indexOf("</MethodDetails>", methodStart));
  assert.match(method, /<p class="separator-configuration-details">Cost details: the result minimizes the sum of the costs, within the safe numeric limit\./);
  assert.match(method, /The cost does not replace descriptive attributes\./);
  assert.match(method, /Paths follow edges in the declared direction\./);
  assert.match(method, /Ties are undirected\./);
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
