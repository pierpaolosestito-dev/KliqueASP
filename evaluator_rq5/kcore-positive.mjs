/**
 * RQ2 side check: the k-core complement as the least model of a positive,
 * monotone aggregate program (paper, Remark "kcore-positive").
 *
 *   removed(V) :- deg(V,D), #count { U : nb(V,U), removed(U) } > D - k.
 *
 * For each graph and k it checks that native clingo returns exactly one answer
 * set and that it coincides with peeling, and records the grounding size.
 *
 * Usage (from the repository root):
 *   node --experimental-strip-types evaluator_rq5/kcore-positive.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const load = (p) => import(pathToFileURL(path.join(ROOT, p)).href);
const gm = await load("src/lib/kliqueasp/graph/graphModel.ts");
const ref = await load("evaluation/lib/references.mjs");
const gen = await load("evaluation/scaling/generator.mjs");
const base = path.join(ROOT, "src/lib/kliqueasp/data/examples");
const json = (f) => JSON.parse(readFileSync(path.join(base, f), "utf8"));

const graphs = {
  karate: gm.normalizeGraphData(json("karate-club.json"), json("karate-club.config.json")),
  synthetic768: (() => {
    // person layer of the 64-cohort scaling KG (same seed as evaluation/scaling)
    const g = gm.normalizeGraphData(gen.generateSyntheticKg({ cohorts: 64, seed: 1064 }), json("synthetic-graph.config.json"));
    const keep = new Set(g.nodes.filter((n) => n.analysis?.type === "person").map((n) => n.id));
    return { ...g, nodes: g.nodes.filter((n) => keep.has(n.id)), links: g.links.filter((l) => keep.has(l.source) && keep.has(l.target)) };
  })()
};

const program = (k) =>
  `nb(V,U) :- edge(V,U), V != U.\n` +
  `deg(V,D) :- node(V), D = #count { U : nb(V,U) }.\n` +
  `removed(V) :- deg(V,D), #count { U : nb(V,U), removed(U) } > D - ${k}.\n` +
  `#show removed/1.\n`;

const rows = [];
for (const [name, g] of Object.entries(graphs)) {
  const bundle = gm.buildAspFactsFromGraph(g, undefined, {});
  const adj = ref.undirectedAdjacency(g.nodes.map((n) => n.id), g.links);
  for (const k of [2, 3, 4, 5, 6]) {
    const out = JSON.parse(execFileSync("python", ["-m", "clingo", "--outf=2", "-n", "0", "--stats=2"], {
      input: `${bundle.facts}\n${program(k)}`, maxBuffer: 1 << 28
    }).toString());
    const witnesses = out.Call.flatMap((c) => c.Witnesses ?? []);
    const removed = new Set((witnesses[0]?.Value ?? []).map((a) => bundle.reverseIndex[Number(/\d+/.exec(a)[0])]));
    const core = new Set(ref.kCore(adj, k));
    const matches = witnesses.length === 1 && g.nodes.every((n) => core.has(n.id) !== removed.has(n.id));
    rows.push({ graph: name, k, answer_sets: witnesses.length, core: core.size, removed: removed.size, matches_peeling: matches, ground_atoms: out.Stats.LP.Atoms, tight: out.Stats.LP.Tight });
  }
}
console.table(rows);
writeFileSync(path.join(ROOT, "evaluator_rq5/results/kcore_positive_aggregate.csv"),
  Object.keys(rows[0]).join(",") + "\n" + rows.map((r) => Object.values(r).join(",")).join("\n") + "\n");
