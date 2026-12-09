import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const motifTab = readFileSync(new URL("../src/lib/kliqueasp/components/motif/MotifTab.svelte", import.meta.url), "utf8");
const triadTab = readFileSync(new URL("../src/lib/kliqueasp/components/motif/SignedTriadTab.svelte", import.meta.url), "utf8");

function methodBlock(source) {
  const start = source.indexOf("<MethodDetails>");
  const end = source.indexOf("</MethodDetails>", start);
  assert.ok(start >= 0 && end > start, "the tab keeps its method block");
  return source.slice(start, end);
}

function markup(source) {
  return source.slice(source.indexOf("</script>") + "</script>".length).split("<style>")[0];
}

const motifMethod = methodBlock(motifTab);
const triadMethod = methodBlock(triadTab);

test("method notes sit in one collapsed block after the results and the follow-up analyses", () => {
  for (const source of [motifTab, triadTab]) {
    const body = markup(source);
    assert.equal((body.match(/<MethodDetails>/g) ?? []).length, 1, "one method block per tab");
    assert.ok(body.indexOf("<MethodDetails>") > body.indexOf("Go further"), "method notes follow the Go further section");
    assert.doesNotMatch(body, /<MethodDetails[^>]*\sopen/);
  }
});

test("motif intro summarizes the active semantics without repeating scope guidance", () => {
  const start = motifTab.indexOf('<div class="tab-intro motif-semantics">');
  const end = motifTab.indexOf('aria-labelledby="motif-configure-heading"', start);
  assert.ok(start >= 0 && end > start, "motif intro should be present");
  const intro = motifTab.slice(start, end);
  assert.match(intro, /Required relationships and induced checks on/);
  assert.match(intro, /Required relationships and absences are evaluated in the filtered graph/);
  assert.match(intro, /Role assignments and motif relationships in the filtered graph/);
  assert.doesNotMatch(intro, /The graph focus does not restrict|projection/);
});

test("motif absence assumptions are summarized in one line and detailed in the method block", () => {
  assert.match(motifTab, /\{#if selectedHasAbsenceConditions\}\s*<p class="absence-note" role="note">This motif requires some relationships to be absent: data are assumed to be complete for those types\.<\/p>/);
  assert.match(motifMethod, /The graph focus does not restrict the analysis/);
  assert.match(motifMethod, /defined by the current filters/);
  assert.match(motifMethod, /For induced types, all pairs of roles are checked/);
});

test("listing and counting explanations stay in the collapsed method block", () => {
  assert.match(motifMethod, /parallel edges can produce several sequences/);
  assert.match(motifMethod, /Counting returns the exact total without listing instances/);
  assert.match(motifMethod, /Overall counting budget: \{motifCountMaxDurationMs\.toLocaleString\("en-US"\)\} ms\./);
  assert.doesNotMatch(markup(motifTab).replace(motifMethod, ""), /Counting returns the exact total/);
});

test("motif scenario identity and assumptions stay available in the method block", () => {
  assert.match(motifMethod, /ordered assignment of all roles/);
  assert.match(motifMethod, /Presence follows the role assignment; supporting edges may vary across scenarios/);
  assert.match(motifMethod, /list of scenarios is exhaustive/);
  assert.match(motifMethod, /assigns no probabilities/);
  assert.match(motifMethod, /time window\./);
});

test("motif evidence rule and temporal interpretation are explained once", () => {
  assert.match(motifMethod, /distinct nodes to the roles/);
  assert.match(motifMethod, /at least one edge record for every required relationship/);
  assert.match(motifMethod, /require complete data for the types indicated/);
  assert.match(motifMethod, /it also shows the common instant/);
  assert.match(motifMethod, /validity start used at each step/);
  assert.match(motifMethod, /Types and intervals follow the mapping and the motif schema/);
  assert.match(motifMethod, /not causality or historical truth/);
  assert.equal((motifTab.match(/not causality or historical truth/g) ?? []).length, 1, "the disclaimer is not repeated");
});

test("motif counterfactual notes distinguish observed support from hypothetical edges", () => {
  assert.match(motifMethod, /Hypothetical edges do not enter the graph view: the highlight shows only the observed support\./);
  assert.match(motifMethod, /Optimality depends on the candidate edges, the costs, the motif, and the current filtered graph\./);
  assert.match(motifTab, /Uses only the \{counterfactualCandidateCount\} candidate edges configured with a positive cost/);
});

test("signed triad notes keep records, classification and shares in the method block", () => {
  assert.match(triadMethod, /Concordant parallel records count as one tie and keep all source IDs; discordant records or missing signs prevent the computation\./);
  assert.match(triadMethod, /Self-loops are excluded from triads and the current filters define the graph examined/);
  assert.match(triadMethod, /“Unclassified” does not mean “unbalanced”/);
  assert.match(triadMethod, /The first share uses the complete triads classified/);
  assert.match(triadMethod, /share on the common core uses only the same triad IDs/);
  assert.match(triadMethod, /regardless of order/);
  assert.match(triadMethod, /include all the cases to consider/);
  assert.match(triadMethod, /does not infer sentiments or causality/);
  assert.match(triadMethod, /<dt>Sign attribute<\/dt><dd><code>\{signedTriadAttribute\}<\/code><\/dd>/);
  assert.doesNotMatch(markup(triadTab), /triangle/i, "the interface speaks of triads");
});
