/**
 * Case study 2 — Zachary Karate Club (34 nodes, 78 edges): the classical
 * benchmark with a known exact modularity optimum (Q = 0.419790, 4 communities;
 * Brandes et al. 2008, Aloise et al. 2010).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { normalizeGraphData } from "../../src/lib/kliqueasp/graph/graphModel.ts";
import { buildKCoreProgram } from "../../src/lib/kliqueasp/graph/structuralTasks.ts";
import { mulberry32, undirectedAdjacency, kCorePeelingRounds } from "../lib/references.mjs";
import { atoms, shutdownSolver } from "../lib/solver.mjs";
import { ROOT, RESULTS, Recorder, facts } from "../lib/common.mjs";
import {
  cliqueChecks, kcoreChecks, kplexChecks, componentChecks, pathChecks, separatorChecks, dominatingChecks,
  modularityChecks, modularityThresholdChecks, communityPairChecks
} from "../lib/battery.mjs";

const base = path.join(ROOT, "src/lib/kliqueasp/data/examples");
const raw = JSON.parse(readFileSync(path.join(base, "karate-club.json"), "utf8"));
const config = JSON.parse(readFileSync(path.join(base, "karate-club.config.json"), "utf8"));
const graph = normalizeGraphData(raw, config);
const bundle = facts(graph);
const rec = new Recorder("karate");
const rng = mulberry32(34);

await cliqueChecks(rec, graph, bundle);
await kcoreChecks(rec, graph, bundle);
// peeling certificate (round of elimination of every node) for each k
const adj = undirectedAdjacency(graph.nodes.map((n) => n.id), graph.links);
for (const k of [2, 3, 4, 5]) {
  const rounds = kCorePeelingRounds(adj, k);
  await rec.run({
    analysis: "kcore", variant: "peeling certificate", params: `k=${k}`, options: ["--opt-mode=opt"],
    program: `${bundle.facts}\n${buildKCoreProgram(k, "", true)}\n`,
    check: (run) => {
      const w = run.optimalWitnesses.at(-1);
      const peeled = new Map(atoms(w, "peeled_at").map(([v, t]) => [bundle.reverseIndex[Number(v)], Number(t)]));
      return { asp: `${peeled.size} peeled, ${Math.max(0, ...peeled.values())} rounds`, method: "synchronous peeling", reference: `${rounds.size} peeled, ${Math.max(0, ...rounds.values())} rounds`, agree: peeled.size === rounds.size && [...rounds].every(([v, r]) => peeled.get(v) === r) };
    }
  });
}
await kplexChecks(rec, graph, bundle, { ss: [1, 2, 3, 4] });
await componentChecks(rec, graph, bundle);
await pathChecks(rec, graph, bundle, rng, { count: 15, bound: 5 });
await separatorChecks(rec, graph, bundle, rng, { count: 8 });
await dominatingChecks(rec, graph, bundle);

const KNOWN_Q = 0.4197896120973044;
const mod = await modularityChecks(rec, graph, bundle, { knownOptimum: KNOWN_Q, timeoutMs: 300_000 });
const best = Object.values(mod.results).find((r) => r.proven);
if (!best) {
  // the optimisation loop did not close within budget: certify the literature optimum
  // with two ASP decision queries instead (SAT at Q*, UNSAT at Q* + one scaled unit)
  await modularityThresholdChecks(rec, bundle, mod.mf, KNOWN_Q, { params: "literature Q*=0.419790; ", timeoutMs: 900_000 });
}
if (best) {
  await modularityThresholdChecks(rec, bundle, mod.mf, best.q);
  const pairs = [["0", "33"], ["0", "1"], ["32", "33"], ["2", "8"], ["4", "10"], ["23", "29"]];
  await communityPairChecks(rec, bundle, mod.mf, best, pairs);
  for (const [node, c] of best.partition) rec.detail("modularity_optimum_partition", { node, community: c, club: graph.nodes.find((n) => n.id === node)?.analysis?.attributes?.club ?? "" });
}

rec.save(path.join(RESULTS, "case-studies/karate"));
await shutdownSolver();
