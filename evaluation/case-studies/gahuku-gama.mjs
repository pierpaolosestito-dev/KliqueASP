/**
 * Case study 4 — Gahuku–Gama signed network (16 sub-tribes, 58 signed relations):
 * structural balance via the signed-triad task, plus clique / k-plex structure of
 * the positive (rova) and negative (hina) layers.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { normalizeGraphData } from "../../src/lib/kliqueasp/graph/graphModel.ts";
import { prepareSignedTriads, buildSignedTriadProgram, parseSignedTriadResults, summarizeSignedTriads } from "../../src/lib/kliqueasp/graph/signedTriadTask.ts";
import { signedTriads } from "../lib/references.mjs";
import { shutdownSolver } from "../lib/solver.mjs";
import { ROOT, RESULTS, Recorder, facts } from "../lib/common.mjs";
import { cliqueChecks, kplexChecks, componentChecks, modularityChecks } from "../lib/battery.mjs";

const base = path.join(ROOT, "src/lib/kliqueasp/data/examples");
const raw = JSON.parse(readFileSync(path.join(base, "gahuku-gama-signed.json"), "utf8"));
const config = JSON.parse(readFileSync(path.join(base, "gahuku-gama-signed.config.json"), "utf8"));
const graph = normalizeGraphData(raw, config);
const bundle = facts(graph);
const rec = new Recorder("gahuku-gama");

const prep = prepareSignedTriads(config.graphAnalysis.signedTriads, graph.schemaVersion, graph.direction, graph.nodes, graph.links,
  new Set(Object.keys(config.graphMapping.edge.attributes)), undefined, "", true);
// independent reference straight from the raw file (sign +1/-1)
const ref = signedTriads(raw.edges.map((e) => ({ u: String(e.source), v: String(e.target), polarity: e.sign > 0 ? "positive" : "negative" })));
await rec.run({
  analysis: "signed-triads", variant: "8 sign patterns, U<V<W", params: "all sub-tribes",
  program: `${bundle.facts}\n${buildSignedTriadProgram(prep)}\n`,
  check: (run) => {
    const triads = parseSignedTriadResults(run.raw.Call?.[0]?.Witnesses, bundle.reverseIndex, prep.dyads);
    const s = summarizeSignedTriads(triads);
    const byNeg = {};
    for (const t of triads) {
      const n = t.dyads.filter((d) => d.polarity === "negative").length;
      byNeg[n] = (byNeg[n] ?? 0) + 1;
    }
    rec.detail("signed_triads_by_negative_count", { source: "ASP", ...Object.fromEntries([0, 1, 2, 3].map((k) => [`neg_${k}`, byNeg[k] ?? 0])) });
    rec.detail("signed_triads_by_negative_count", { source: "reference", ...Object.fromEntries([0, 1, 2, 3].map((k) => [`neg_${k}`, ref.byNegativeCount[k] ?? 0])) });
    return { asp: `${s.completeTriadCount} triads: ${s.balancedTriadCount} balanced, ${s.unbalancedTriadCount} unbalanced`, method: "triangle listing on raw signs", reference: `${ref.balanced} balanced, ${ref.unbalanced} unbalanced`, agree: s.balancedTriadCount === ref.balanced && s.unbalancedTriadCount === ref.unbalanced && [0, 1, 2, 3].every((k) => (byNeg[k] ?? 0) === (ref.byNegativeCount[k] ?? 0)) };
  }
});

for (const layer of ["rova", "hina"]) {
  const sub = { ...graph, links: graph.links.filter((l) => l.analysis?.type === layer) };
  const b = facts(sub);
  await cliqueChecks(rec, sub, b, { params: `layer=${layer}; ` });
  await kplexChecks(rec, sub, b, { params: `layer=${layer}; `, ss: [1, 2] });
  await componentChecks(rec, sub, b, { params: `layer=${layer}` });
}
// alliance blocks: modularity on the positive layer
const pos = { ...graph, links: graph.links.filter((l) => l.analysis?.type === "rova") };
await modularityChecks(rec, pos, facts(pos), { params: "layer=rova; ", encodings: ["community", "connected"] });

rec.save(path.join(RESULTS, "case-studies/gahuku-gama"));
await shutdownSolver();
