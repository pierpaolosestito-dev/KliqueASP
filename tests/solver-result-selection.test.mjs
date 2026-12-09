import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const solverPanel = await readFile(
  new URL("../src/lib/kliqueasp/components/SolverPanel.svelte", import.meta.url),
  "utf8"
);

test("the default highlighted maximum clique is also selected in the result list", () => {
  assert.match(solverPanel, /let selectedCliqueSignature = maximumCliques\[0\] \? cliqueSignature\(maximumCliques\[0\]\) : ""/);
  assert.match(solverPanel, /\$: if \(maximumCliques !== previousMaximumCliques\) \{\s*previousMaximumCliques = maximumCliques;\s*selectedCliqueSignature = maximumCliques\[0\] \? cliqueSignature\(maximumCliques\[0\]\) : "";/);
  assert.match(solverPanel, /class="clique-item" aria-pressed=\{cliqueSignature\(c\) === selectedCliqueSignature\}/);
});

test("supporting edge evidence expands in place inside the selected clique row", () => {
  const rowStart = solverPanel.indexOf('{#each group.visibleCliques as c}');
  const rowEnd = solverPanel.indexOf('{/each}', solverPanel.indexOf('{#each visibleSelectedCliqueSupportingEdges as edge}'));
  assert.ok(rowStart >= 0 && rowEnd > rowStart, "clique evidence must be rendered inside the result row");
  const row = solverPanel.slice(rowStart, rowEnd);
  assert.match(row, /\{#if F\.selectedAnalysis !== false && cliqueSignature\(c\) === selectedCliqueSignature\}\s*<div class="clique-explanation">/);
  assert.match(row, /\{selectedCliqueNodes\.length\} nodes\s*\{#if selectedCliqueSupportingEdges\.length > 0\}\s*· \{formatNumber\(selectedCliqueSupportingEdges\.length\)\} supporting records\s*\{\/if\}/);
  assert.match(row, /items=\{selectedCliqueNodes\} resetKey=\{selectedCliqueSignature\}/);
  assert.match(row, /<ul class="evidence-list">/);
  assert.doesNotMatch(solverPanel, /<details class="selected-analysis clique-explanation">/, "evidence is no longer detached above the list");
});

test("the selected clique row offers 2D and CSV actions for the highlighted result", () => {
  assert.match(solverPanel, /<ResultActions\s+resultName=\{`clique of \$\{selectedCliqueNodes\.length\} nodes`\}\s+show2D=\{highlightOwner === "clique"\}\s+on:export2D=\{\(event\) => dispatch\("export2D", event\.detail\)\}/);
  assert.match(solverPanel, /aria-label="Download the supporting edge records of this clique as CSV"[^>]*on:click=\{downloadSelectedCliqueCSV\}>CSV<\/button>/);
  assert.match(solverPanel, /function highlightClique\(c: string\[\]\) \{\s*selectedCliqueSignature = cliqueSignature\(c\);\s*highlightOwner = "clique";\s*dispatch\("highlight", c\);/);
});

test("size and participation charts filter the clique list without rerunning the analysis", () => {
  assert.match(solverPanel, /rankNodesByCliqueParticipation\(filteredCliques, 10\)/);
  assert.match(solverPanel, /<h5 id="clique-size-chart-heading">Cliques by size<\/h5>/);
  assert.match(solverPanel, /<h5 id="clique-participation-chart-heading">Nodes in most cliques<\/h5>/);
  assert.match(solverPanel, /emphasis: size === stats\?\.maxSize/);
  assert.match(solverPanel, /on:select=\{selectSizeBar\}/);
  assert.match(solverPanel, /on:select=\{selectParticipationBar\}/);
  assert.match(solverPanel, /listedCliques = getListedCliques\(filteredCliques, sizeFilter, participationNodeFilter\)/);
  assert.doesNotMatch(solverPanel, /✅|FIX REATTIVITÀ/);
});

test("the membership diagnosis lives under Go further with a plain highlight label and 2D actions", () => {
  const goFurther = solverPanel.indexOf('id="clique-go-further-heading"');
  const method = solverPanel.indexOf("<MethodDetails>");
  assert.ok(goFurther > solverPanel.indexOf('id="clique-result-heading"') && method > goFurther);
  const section = solverPanel.slice(goFurther, method);
  assert.match(section, /Explain exclusion from the optimum/);
  assert.match(section, />\s*Highlight witness\s*<\/button>/);
  assert.doesNotMatch(solverPanel, /in 3D/);
  assert.match(section, /<ResultActions\s+resultName="exclusion witness"\s+show2D=\{highlightOwner === "membershipWitness"\}/);
  assert.match(section, /\{displayResultNode\(selectedNodeId\)\}/, "the selected node is shown by label, not raw ID");
  assert.match(solverPanel.slice(method), /cliqueMembershipQueryContract\.aspEncoding/, "the ASP contract is in the method details");
});
