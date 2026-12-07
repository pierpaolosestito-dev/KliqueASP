/**
 * Case study 5 — SocioPatterns InVS (workplace face-to-face contacts), 100-minute
 * window: 45 participants, 134 timestamped contact records (multigraph).
 * Focus: temporal semantics of typed motifs, why-not near matches, temporal paths.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { normalizeGraphData } from "../../src/lib/kliqueasp/graph/graphModel.ts";
import { buildTypedMotifCountProgram, buildTypedMotifProgram, buildTypedMotifTemporalNearMatchProgram, buildTypedMotifNearMatchProgram } from "../../src/lib/kliqueasp/graph/motifTask.ts";
import { buildTypedPathProgram, buildPathEdgeFacts } from "../../src/lib/kliqueasp/graph/structuralTasks.ts";
import { countMotifMatches, mulberry32 } from "../lib/references.mjs";
import { atoms, shutdownSolver } from "../lib/solver.mjs";
import { ROOT, RESULTS, Recorder, facts, project, sample } from "../lib/common.mjs";
import { cliqueChecks, kcoreChecks, componentChecks, kplexChecks } from "../lib/battery.mjs";

const base = path.join(ROOT, "src/lib/kliqueasp/data/examples");
const raw = JSON.parse(readFileSync(path.join(base, "sociopatterns-invs-100-minute.json"), "utf8"));
const config = JSON.parse(readFileSync(path.join(base, "sociopatterns-invs-100-minute.config.json"), "utf8"));
const graph = normalizeGraphData(raw, config);
const bundle = facts(graph, undefined, { compact: true });
// span-bounded motifs need metric-time lookup facts (asp_time_metric/3) for the unit in use
const metricBundle = facts(graph, undefined, { compact: true, temporalMetricUnits: ["seconds"] });
const rec = new Recorder("sociopatterns-invs");
const rng = mulberry32(2013);
const nodesRef = graph.nodes.map((n) => ({ id: n.id, type: n.analysis?.type, attributes: n.analysis?.attributes }));
const records = graph.links.map((l) => ({ id: l.sourceId, source: l.source, target: l.target, type: l.analysis?.type, from: l.analysis?.validity?.from ?? null, to: l.analysis?.validity?.to ?? null }));
const toMs = (v) => v * 1000;
const chain = config.graphAnalysis.motifs[0];

// 1. temporal semantics ablation on the same 4-participant chain
const variants = [
  ["static (no temporal constraint)", { ...chain, temporal: undefined }],
  ["coValid (one common instant)", { ...chain, temporal: { semantics: "coValid" } }],
  ["orderedByStart non-strict", { ...chain, temporal: { semantics: "orderedByStart", strict: false } }],
  ["orderedByStart strict (preset)", chain],
  ["orderedByStart strict, span <= 30 min", { ...chain, temporal: { semantics: "orderedByStart", strict: true, maximumSpan: { value: 1800, unit: "seconds" } } }],
  ["orderedByStart strict, span <= 10 min", { ...chain, temporal: { semantics: "orderedByStart", strict: true, maximumSpan: { value: 600, unit: "seconds" } } }],
  ["orderedByStart strict, span <= 2 min", { ...chain, temporal: { semantics: "orderedByStart", strict: true, maximumSpan: { value: 120, unit: "seconds" } } }]
];
for (const [label, template] of variants) {
  const t = { ...template };
  if (t.temporal === undefined) delete t.temporal;
  const ref = countMotifMatches(t, nodesRef, records, "undirected", { toMs });
  await rec.run({
    analysis: "temporal-motif", variant: label, params: "4-chain of face-to-face contacts", timeoutMs: 300_000,
    program: `${(t.temporal?.maximumSpan ? metricBundle : bundle).facts}\n${buildTypedMotifCountProgram(t, "undirected", "", { temporalEncoding: bundle.temporalEncoding }).program}\n`,
    check: (run) => { const c = Number(atoms(run.witnesses[0], "motif_count")[0]?.[0]); return { asp: `${c}`, method: "backtracking matcher over timestamped records", reference: `${ref}`, agree: c === ref, note: label.includes("preset") ? "paper/test expectation 2,101" : "" }; }
  });
}
// enumeration (one answer set per match) for the 2-edge prefix, cross-check with count
const twoChain = { ...chain, id: "3-chain", roles: { first: chain.roles.first, second: chain.roles.second, third: chain.roles.third }, edges: chain.edges.slice(0, 2) };
const ref2 = countMotifMatches(twoChain, nodesRef, records, "undirected", { toMs });
await rec.run({
  analysis: "temporal-motif", variant: "enumeration, orderedByStart strict", params: "3-chain", timeoutMs: 300_000,
  program: `${bundle.facts}\n${buildTypedMotifProgram(twoChain, "undirected", "", false, false, bundle.temporalEncoding).program}\n`,
  check: (run) => ({ asp: `${run.witnesses.length} answer sets`, method: "backtracking matcher", reference: `${ref2}`, agree: run.complete && run.witnesses.length === ref2 })
});
await rec.run({
  analysis: "temporal-motif", variant: "#count, orderedByStart strict", params: "3-chain",
  program: `${bundle.facts}\n${buildTypedMotifCountProgram(twoChain, "undirected", "", { temporalEncoding: bundle.temporalEncoding }).program}\n`,
  check: (run) => { const c = Number(atoms(run.witnesses[0], "motif_count")[0]?.[0]); return { asp: `${c}`, method: "backtracking matcher", reference: `${ref2}`, agree: c === ref2 }; }
});

// 2. why-not: selected participants 80-95-118-15 (preset motif 2)
const selected = config.graphAnalysis.motifs[1];
const pair = (a, b) => records.filter((r) => (r.source === a && r.target === b) || (r.source === b && r.target === a));
const expectedTies = new Set();
for (const f of pair("80", "95")) for (const s of pair("95", "118")) if (f.from < s.from) expectedTies.add(`${f.id}|${s.id}`);
await rec.run({
  analysis: "temporal-why-not", variant: "temporal near match (optN)", params: "80-95-118-15", timeoutMs: 300_000, options: ["--opt-mode=optN"],
  program: `${bundle.facts}\n${buildTypedMotifTemporalNearMatchProgram(selected, "undirected", "", bundle.temporalEncoding).program}\n`,
  check: (run) => {
    const missing = new Set(run.optimalWitnesses.flatMap((w) => atoms(w, "motif_edge_missing").map(([e]) => e)));
    const supports = new Set(run.optimalWitnesses.map((w) => atoms(w, "motif_ordered_support").concat(atoms(w, "motif_diagnostic_support")).map((a) => a.join(":")).sort().join("|")));
    return { asp: `${run.optimalWitnesses.length} optimal near matches, cost ${JSON.stringify(run.costs)}, missing pattern edges {${[...missing].join(",")}}`, method: "pairwise record scan: 80-95 before 95-118, no 118-15 record", reference: `${expectedTies.size} optimal temporal supports; 118-15 records = ${pair("118", "15").length}`, agree: run.optimumProven && run.complete && supports.size === expectedTies.size && [...missing].join() === "3", note: `distinct support sets=${supports.size}; raw witnesses=${run.witnesses.length}` };
  }
});
await rec.run({
  analysis: "temporal-why-not", variant: "static near match (optN)", params: "80-95-118-15", timeoutMs: 300_000, options: ["--opt-mode=optN"],
  program: `${bundle.facts}\n${buildTypedMotifNearMatchProgram({ ...selected, temporal: undefined }, "undirected", "").program}\n`,
  check: (run) => { const missing = run.optimalWitnesses.map((w) => atoms(w, "motif_edge_missing").map(([e]) => e).join(",")); return { asp: `${run.optimalWitnesses.length} distinct optimal near match(es), missing pattern edges [${missing.join(" | ")}], cost ${JSON.stringify(run.costs)}`, method: "static: only 118-15 is absent", reference: "1 near match missing pattern edge 3", agree: run.optimumProven && run.optimalWitnesses.length === 1 && missing[0] === "3" }; }
});

// 3. temporally ordered typed paths (existence) vs static typed paths
const pathFacts = buildPathEdgeFacts(graph.links, bundle.indexByNodeId);
const byNode = new Map();
for (const r of records) for (const [u, v] of [[r.source, r.target], [r.target, r.source]]) { if (!byNode.has(u)) byNode.set(u, []); byNode.get(u).push({ v, r }); }
const temporalPathExists = (s, t, len, strict) => {
  const visited = new Set([s]);
  const go = (u, step, prev) => {
    if (step === len) return u === t;
    for (const { v, r } of byNode.get(u) ?? []) {
      if (visited.has(v) || (step < len - 1 && v === t)) continue;
      if (prev !== null && (strict ? r.from <= prev : r.from < prev)) continue;
      visited.add(v);
      const ok = go(v, step + 1, r.from);
      visited.delete(v);
      if (ok) return true;
    }
    return false;
  };
  return go(s, 0, null);
};
const ids = graph.nodes.map((n) => n.id);
// half of the queries come from random time-respecting walks (positives), half are random pairs (mostly negatives)
const temporalWalk = (len) => {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    let u = sample(ids, 1, rng)[0], prev = null;
    const seen = [u];
    for (let step = 0; step < len; step += 1) {
      const options = (byNode.get(u) ?? []).filter(({ v, r }) => !seen.includes(v) && (prev === null || r.from > prev));
      if (!options.length) break;
      const { v, r } = options[Math.floor(rng() * options.length)];
      seen.push(v); prev = r.from; u = v;
    }
    if (seen.length === len + 1) return [seen[0], seen[len]];
  }
  return sample(ids, 2, rng);
};
const queries = [];
for (let i = 0; i < 10; i += 1) for (const len of [2, 3]) queries.push([...temporalWalk(len), len, "walk"]);
for (let i = 0; i < 10; i += 1) { const [a, b] = sample(ids, 2, rng); for (const len of [2, 3]) queries.push([a, b, len, "random"]); }
for (const [s, t, len, origin] of queries) {
  {
    const seq = Array(len).fill("face-to-face-contact");
    const exp = temporalPathExists(s, t, len, true);
    await rec.run({
      analysis: "temporal-typed-path", variant: `orderedByStart strict, length ${len}`, params: `${s} -> ${t} (${origin} pair)`, modelLimit: 1, timeoutMs: 120_000,
      program: `${bundle.facts}\n${pathFacts.facts}\n${buildTypedPathProgram({ startNode: bundle.indexByNodeId.get(s), goalNode: bundle.indexByNodeId.get(t), edgeTypeSequence: seq, direction: "undirected", temporalSemantics: "orderedByStart", strictTemporalOrder: true })}\n`,
      check: (run) => ({ asp: run.status, method: "DFS with increasing record starts", reference: exp ? "exists" : "none", agree: (run.status === "SATISFIABLE") === exp })
    });
  }
}

// 4. structure of the aggregated contact graph
const simple = project(graph, () => true);
await componentChecks(rec, simple, bundle);
await cliqueChecks(rec, simple, bundle);
await kcoreChecks(rec, simple, bundle);
await kplexChecks(rec, simple, bundle, { ss: [1, 2] });

rec.save(path.join(RESULTS, "case-studies/sociopatterns-invs"));
await shutdownSolver();
