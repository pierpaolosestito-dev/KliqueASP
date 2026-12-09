import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { getMotifPanelHeading } from "../src/lib/kliqueasp/components/motifPanelHeading.ts";
import { readMotifPanelSource } from "./helpers/motifPanelSource.mjs";

const motifPanel = await readMotifPanelSource();
const graphApp = await readFile(new URL("../src/lib/kliqueasp/GraphApp.svelte", import.meta.url), "utf8");

const base = {
  activeAnalysisKind: "",
  hasMotifTemplates: false,
  signedTriadsEnabled: false,
  contextualCliqueConfigured: false
};

test("il titolo dipende solo dalle analisi configurate, non dall'ultima eseguita", () => {
  for (const activeAnalysisKind of ["", "contextualClique", "signedTriads", "typedMotif", "motifCount"]) {
    assert.equal(getMotifPanelHeading({
      ...base,
      activeAnalysisKind,
      hasMotifTemplates: true,
      signedTriadsEnabled: true,
      contextualCliqueConfigured: true
    }), "Motifs, signed triads and contextual cliques");
  }
});

test("una sola analisi configurata dà il titolo di quell'analisi", () => {
  assert.equal(getMotifPanelHeading({ ...base, hasMotifTemplates: true }), "Relational motifs");
  assert.equal(getMotifPanelHeading({ ...base, signedTriadsEnabled: true }), "Signed triads");
  assert.equal(getMotifPanelHeading({ ...base, contextualCliqueConfigured: true }), "Contextual clique");
});

test("più analisi configurate sono elencate nel titolo", () => {
  assert.equal(getMotifPanelHeading({ ...base, hasMotifTemplates: true, signedTriadsEnabled: true }), "Motifs and signed triads");
  assert.equal(getMotifPanelHeading({ ...base, signedTriadsEnabled: true, contextualCliqueConfigured: true }), "Signed triads and contextual cliques");
  assert.equal(getMotifPanelHeading(base), "Relational analyses");
});

test("la voce di menu e il pannello usano lo stesso titolo", () => {
  assert.match(graphApp, /\$: motifAnalysisTitle = getMotifPanelHeading\(/);
  assert.match(graphApp, /\{`\$\{motifAnalysisTitle\}…`\}/);
});

test("il titolo visibile fornisce anche il nome accessibile aggiornato del pannello", () => {
  assert.match(motifPanel, /aria-labelledby="motif-analysis-heading"/);
  assert.match(motifPanel, /<h3 id="motif-analysis-heading">\{panelHeading\}<\/h3>/);
  assert.doesNotMatch(motifPanel, /aria-label="Motifs and triads analysis"/);
});

test("GraphApp inoltra al pannello il tipo di analisi più recente", () => {
  const motifPanelStart = graphApp.indexOf("<MotifAnalysisPanel");
  const motifPanelEnd = graphApp.indexOf("/>\n{/if}", motifPanelStart);
  assert.ok(motifPanelStart >= 0 && motifPanelEnd > motifPanelStart);
  assert.match(graphApp.slice(motifPanelStart, motifPanelEnd), /activeAnalysisKind=\{lastGraph2DAnalysisKind\}/);
});
