import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { readMotifPanelSource } from "./helpers/motifPanelSource.mjs";

const panel = await readMotifPanelSource();
const provenanceReferences = await readFile(new URL("../src/lib/kliqueasp/components/ProvenanceReferences.svelte", import.meta.url), "utf8");

function summaryButtonFor(dispatchName) {
  const action = {
    highlightCounterfactual: /highlightCounterfactual\(proposal, index\)/,
    highlight: /highlightMatch\(match, index\)/,
    highlightNearMatch: /highlightNearMatch\(nearMatch, index\)/
  }[dispatchName];
  assert.ok(action, `an explicit summary action exists for ${dispatchName}`);
  const match = panel.match(new RegExp(`<button type="button" class="match"[^>]*on:click=\\{\\(\\) => ${action.source}\\}>([\\s\\S]*?)<\\/button>`));
  assert.ok(match, `the ${dispatchName} result keeps a dedicated highlight button`);
  return match[1];
}

test("motif result rows keep highlighting concise and disclose evidence on demand", () => {
  for (const kind of ["counterfactual", "match", "nearMatch"]) {
    assert.match(panel, new RegExp(`open=\\{resultEvidenceIsOpen\\("${kind}", index\\)\\}`));
    assert.match(panel, new RegExp(`setResultEvidenceOpen\\("${kind}", index, event\\.currentTarget\\.open\\)`));
  }

  for (const dispatchName of ["highlightCounterfactual", "highlight", "highlightNearMatch"]) {
    assert.doesNotMatch(summaryButtonFor(dispatchName), /\{#each|\.join\(/,
      "the highlight control should summarize a result instead of rendering all of its evidence inline");
  }

  assert.match(panel, /\{#if resultEvidenceIsOpen\("counterfactual", index\)\}[\s\S]*?proposal\.addedEdges/);
  assert.match(panel, /\{#if resultEvidenceIsOpen\("match", index\)\}[\s\S]*?match\.supportingEdges/);
  assert.match(panel, /\{#if resultEvidenceIsOpen\("nearMatch", index\)\}[\s\S]*?nearMatch\.violatedAbsencePatterns/);
});

test("selecting a motif result expands it in place with its 2D actions", () => {
  for (const [handler, kind, selected] of [
    ["highlightMatch", "match", "selectedMatchIndex"],
    ["highlightNearMatch", "nearMatch", "selectedNearMatchIndex"],
    ["highlightCounterfactual", "counterfactual", "selectedCounterfactualIndex"]
  ]) {
    assert.match(panel, new RegExp(`function ${handler}\\([^)]*\\) \\{[\\s\\S]*?expandedResultEvidence = \\{ kind: "${kind}", index \\}`));
    assert.match(panel, new RegExp(`\\{#if ${selected} === index && highlightActive && lastHighlightKind === "${kind}"\\}\\s*<div class="row-actions">\\s*<ResultActions`));
  }
  assert.match(panel, /function forwardExport2D\([^)]*\) \{\s*dispatch\("export2D", event\.detail\);/);
  assert.match(panel, /<MotifTab[\s\S]*?on:export2D=\{\(event\) => dispatch\("export2D", event\.detail\)\}/);
  assert.match(panel, /<SignedTriadTab[\s\S]*?on:export2D=\{\(event\) => dispatch\("export2D", event\.detail\)\}/);
  assert.match(panel, /<ContextualCliquePanel[\s\S]*?on:export2D=\{\(event\) => dispatch\("export2D", event\.detail\)\}/);
});

test("the motif result is hidden on error and can be cleared", () => {
  assert.match(panel, /\{#if hasRun && !error && matches\.length > 0\}/);
  assert.match(panel, /<button type="button" class="clear-results"[^>]*disabled=\{running\} on:click=\{clearResults\}>Clear results<\/button>/);
  assert.match(panel, /<button type="button" class="clear-results"[^>]*disabled=\{running\} on:click=\{clearSignedTriadResults\}>Clear results<\/button>/);
});

test("expanded evidence is reset when its result set is replaced", () => {
  assert.match(panel, /if \(matches !== previousMatches\)[\s\S]*?expandedResultEvidence\?\.kind === "match"/);
  assert.match(panel, /if \(counterfactuals !== previousCounterfactuals\)[\s\S]*?expandedResultEvidence\?\.kind === "counterfactual"/);
  assert.match(panel, /if \(nearMatches !== previousNearMatches\)[\s\S]*?expandedResultEvidence\?\.kind === "nearMatch"/);
});

test("nested motif evidence uses reusable progressive lists, including edge record identities", () => {
  assert.match(panel, /import ProgressiveList from "\.\.?\/ProgressiveList\.svelte"/);
  assert.match(panel, /import ProvenanceReferences from "\.\.?\/ProvenanceReferences\.svelte"/);
  assert.ok([...panel.matchAll(/<ProgressiveList items=\{item\.edgeIds\}/g)].length >= 5,
    "parallel edge IDs and their per-record provenance should be disclosed progressively");
  assert.ok([...panel.matchAll(/<ProvenanceReferences/g)].length >= 5,
    "multiple declared references should stay out of a concatenated inline string");
  assert.match(provenanceReferences, /<ProgressiveList items=\{references\}[^>]*label="provenance references"/);
  assert.doesNotMatch(panel, /fonte dichiarata: \{provenanceForEdge\(edgeId\)\}/);
  assert.match(panel, /<ProgressiveList items=\{proposal\.addedEdges\}/);
  assert.match(panel, /<ProgressiveList items=\{item\.patternIndexes\}[^>]*label="motif relationships"/);
  assert.doesNotMatch(panel, /item\.patternIndexes\.join\(/);
  assert.match(panel, /<ProgressiveList items=\{nearMatch\.missingPatterns\}/);
  assert.match(panel, /<ProgressiveList items=\{nearMatch\.temporalEvidence\.orderViolations\}/);
});
