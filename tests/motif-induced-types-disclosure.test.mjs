import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readMotifPanelSource } from "./helpers/motifPanelSource.mjs";

const source = await readMotifPanelSource();
// The motif semantics are summarized at the top of the Motifs tab, before its Configure section.
const headerStart = source.indexOf('<div class="tab-intro motif-semantics">');
const headerEnd = source.indexOf('aria-labelledby="motif-configure-heading"', headerStart);
const header = headerStart >= 0 && headerEnd > headerStart ? source.slice(headerStart, headerEnd) : "";

test("typed-motif induced edge types use a compact summary and progressive disclosure", () => {
  assert.notEqual(header, "", "intestazione del pannello motivi non trovata");
  assert.match(header, /induced checks on \$\{selectedInducedEdgeTypes\.length\}/);
  assert.match(header, /<details class="induced-edge-types">[\s\S]*?<summary>Edge types checked/);
  assert.match(header, /<ProgressiveList items=\{selectedInducedEdgeTypes\} label="edge types"/);
  assert.doesNotMatch(header, /selectedInducedEdgeTypes\.join\(/,
    "il vocabolario arbitrario dei tipi non deve allungare il testo sempre visibile");
});
