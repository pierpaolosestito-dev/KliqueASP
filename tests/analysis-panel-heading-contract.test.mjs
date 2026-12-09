import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { readStructuralPanelSource } from "./helpers/structuralPanelSource.mjs";

const components = {
  solver: await readFile(new URL("../src/lib/kliqueasp/components/SolverPanel.svelte", import.meta.url), "utf8"),
  structural: await readStructuralPanelSource(),
  integrity: await readFile(new URL("../src/lib/kliqueasp/components/IntegrityPanel.svelte", import.meta.url), "utf8"),
  provenance: await readFile(new URL("../src/lib/kliqueasp/components/ProvenanceScenarioAnalysisPanel.svelte", import.meta.url), "utf8"),
  contextual: await readFile(new URL("../src/lib/kliqueasp/components/ContextualCliquePanel.svelte", import.meta.url), "utf8")
};

test("il pannello clique è una regione nominata dal titolo visibile", () => {
  assert.match(components.solver, /<section\s+class="solver-panel"[\s\S]*?aria-labelledby="solver-panel-title"/);
  assert.match(components.solver, /<h3 id="solver-panel-title">\{title\}<\/h3>/);
});

test("analisi strutturale e integrità collegano il nome della regione al titolo", () => {
  assert.match(components.structural, /<section\s+class="structural-panel"[\s\S]*?aria-labelledby="structural-panel-title"/);
  assert.match(components.structural, /<h3 id="structural-panel-title">Structural analysis<\/h3>/);
  assert.match(components.integrity, /<section\s+class="integrity-panel"[\s\S]*?aria-labelledby="integrity-panel-title"/);
  assert.match(components.integrity, /<h3 id="integrity-panel-title">Integrity check and repair<\/h3>/);
});

test("il confronto di scenario espone come nome la variante di titolo realmente visualizzata", () => {
  assert.match(components.provenance, /aria-labelledby="scenario-comparison-title"/);
  assert.equal((components.provenance.match(/id="scenario-comparison-title"/g) ?? []).length, 1);
  assert.match(components.provenance, /<h3 id="scenario-comparison-title">Maximum clique comparison<\/h3>/);
});

test("il gruppo contestuale collega la regione al suo titolo interno", () => {
  assert.match(components.contextual, /<section class="contextual-clique" aria-labelledby="contextual-clique-title">/);
  assert.match(components.contextual, /<h4 id="contextual-clique-title">Contextual clique<\/h4>/);
});
