/**
 * Reusable structural battery: every task is solved with the system's ASP builder
 * and checked against an independent reference implementation.
 */
import { buildCliqueProgram, getCliqueModeOptions } from "../../src/lib/kliqueasp/graph/graphModel.ts";
import {
  buildMaximumKPlexProgram, buildKCoreProgram, buildConnectedComponentsProgram, buildMinimumHopPathProgram,
  buildPathEdgeFacts, buildMinimumNodeSeparatorProgram, buildMinimumEdgeSeparatorProgram,
  buildMinimumEdgeSeparatorFacts, buildMinimumDominatingSetProgram, buildModularityFacts,
  buildMaximumModularityProgram, buildExperimentalIncrementalModularityProgram,
  buildExperimentalModularityEquivalenceProgram, buildExperimentalModularityThresholdProgram,
  buildCommunityPairMembershipPrograms
} from "../../src/lib/kliqueasp/graph/structuralTasks.ts";
import { searchMaximumSPlexByBranchAndBound } from "../../tests/helpers/splexReference.mjs";
import { minimumCostNodeSeparatorByDinic } from "../../scripts/lib/weighted-node-separator-reference.mjs";
import { minimumCostEdgeSeparatorByDinic } from "../../scripts/lib/weighted-edge-separator-reference.mjs";
import { findLouvainModularityBaseline } from "../../scripts/modularityLouvainBaseline.mjs";
import {
  undirectedAdjacency, maximalCliques, countAllCliques, maximumCliques, isClique, isSPlex, coreNumbers, kCore,
  connectedComponents, partitionKey, shortestPathCount, minimumDominatingSet, modularity, setKey
} from "./references.mjs";
import { atoms } from "./solver.mjs";
import { sample } from "./common.mjs";

const decode = (bundle, w, pred = "in") => (w ? atoms(w, pred).map(([i]) => bundle.reverseIndex[Number(i)]) : []);

export async function cliqueChecks(rec, graph, bundle, { params = "", allLimit = 20000, timeoutMs = 120_000 } = {}) {
  const ids = graph.nodes.map((n) => n.id);
  const adj = undirectedAdjacency(ids, graph.links);
  const out = {};
  const refAll = countAllCliques(adj, ids, 1, allLimit);
  if (refAll !== null && refAll <= allLimit) {
    await rec.run({
      analysis: "clique", variant: "all (enum)", params, timeoutMs, program: `${bundle.facts}\n${buildCliqueProgram("all", "")}\n`, options: getCliqueModeOptions("all"),
      check: (run) => {
        const all = run.witnesses.map((w) => decode(bundle, w));
        const sets = all.filter((s) => s.length > 0);
        const distinct = new Set(sets.map(setKey)).size;
        out.all = distinct;
        return { asp: `${distinct} non-empty cliques (+${all.length - sets.length} empty answer set)`, method: "recursive enumeration", reference: `${refAll}`, agree: run.complete && distinct === refAll && distinct === sets.length && sets.every((s) => isClique(adj, s)) };
      }
    });
  }
  const refMaximal = maximalCliques(adj, ids);
  await rec.run({
    analysis: "clique", variant: "maximal (certificate)", params, timeoutMs, program: `${bundle.facts}\n${buildCliqueProgram("maximal", "")}\n`, options: getCliqueModeOptions("maximal"),
    check: (run) => {
      const keys = new Set(run.witnesses.map((w) => setKey(decode(bundle, w))));
      const ref = new Set(refMaximal.map(setKey));
      out.maximal = keys.size;
      return { asp: `${keys.size} maximal cliques`, method: "Bron–Kerbosch (pivot)", reference: `${ref.size}`, agree: run.complete && keys.size === ref.size && [...keys].every((k) => ref.has(k)) };
    }
  });
  const refMax = maximumCliques(adj, ids);
  await rec.run({
    analysis: "clique", variant: "maximum (optN)", params, timeoutMs, program: `${bundle.facts}\n${buildCliqueProgram("maximum", "")}\n`, options: getCliqueModeOptions("maximum"),
    check: (run) => {
      const keys = new Set(run.optimalWitnesses.map((w) => setKey(decode(bundle, w))));
      const size = Math.max(0, ...run.optimalWitnesses.map((w) => decode(bundle, w).length));
      out.omega = size;
      return { asp: `omega=${size}, ${keys.size} optima`, method: "Bron–Kerbosch maximum", reference: `omega=${refMax.size}, ${refMax.cliques.length} optima`, agree: run.optimumProven && run.complete && size === refMax.size && keys.size === refMax.cliques.length };
    }
  });
  return out;
}

export async function kcoreChecks(rec, graph, bundle, { params = "", timeoutMs = 120_000, ks } = {}) {
  const ids = graph.nodes.map((n) => n.id);
  const adj = undirectedAdjacency(ids, graph.links);
  const cores = coreNumbers(adj);
  const kmax = Math.max(0, ...cores.values());
  const list = ks ?? [...Array(kmax + 1).keys()].map((i) => i + 1);
  for (const k of list) {
    const ref = kCore(adj, k);
    await rec.run({
      analysis: "kcore", variant: "#maximize", params: `${params}k=${k}`, timeoutMs, program: `${bundle.facts}\n${buildKCoreProgram(k)}\n`, options: ["--opt-mode=opt"],
      check: (run) => {
        const core = decode(bundle, run.optimalWitnesses.at(-1));
        return { asp: `|core|=${core.length}`, method: "iterative peeling", reference: `|core|=${ref.length}`, agree: run.optimumProven && setKey(core) === setKey(ref) };
      }
    });
  }
  return { kmax };
}

export async function kplexChecks(rec, graph, bundle, { params = "", ss = [1, 2, 3], timeoutMs = 180_000, refTimeMs = 120_000 } = {}) {
  const ids = graph.nodes.map((n) => n.id);
  const adj = undirectedAdjacency(ids, graph.links);
  const out = {};
  for (const s of ss) {
    const ref = searchMaximumSPlexByBranchAndBound(ids, graph.links, s, { timeLimitMs: refTimeMs });
    await rec.run({
      analysis: "kplex-maximum", variant: "#maximize", params: `${params}s=${s}`, timeoutMs, program: `${bundle.facts}\n${buildMaximumKPlexProgram(s)}\n`, options: ["--opt-mode=opt"],
      check: (run) => {
        const set = decode(bundle, run.optimalWitnesses.at(-1) ?? run.witnesses.at(-1));
        out[s] = set.length;
        const valid = isSPlex(adj, set, s);
        return {
          asp: `size ${set.length}${run.optimumProven ? "" : " (not proven)"}`, method: "branch-and-bound", reference: ref.complete ? `size ${ref.size}` : `incomplete, >= ${ref.size}`,
          agree: !valid ? false : run.optimumProven && ref.complete ? set.length === ref.size : "n/a"
        };
      }
    });
  }
  return out;
}

export async function componentChecks(rec, graph, bundle, { params = "" } = {}) {
  const ref = connectedComponents(undirectedAdjacency(graph.nodes.map((n) => n.id), graph.links));
  await rec.run({
    analysis: "components", variant: "reach + #min root", params, program: `${bundle.facts}\n${buildConnectedComponentsProgram()}\n`,
    check: (run) => {
      const groups = new Map();
      for (const [v, r] of atoms(run.witnesses[0], "component")) {
        if (!groups.has(r)) groups.set(r, []);
        groups.get(r).push(bundle.reverseIndex[Number(v)]);
      }
      return { asp: `${groups.size} components`, method: "DFS", reference: `${ref.length}`, agree: partitionKey([...groups.values()]) === partitionKey(ref) };
    }
  });
}

export async function pathChecks(rec, graph, bundle, rng, { params = "", count = 10, bound = 6, timeoutMs = 120_000 } = {}) {
  const ids = graph.nodes.map((n) => n.id);
  const adj = undirectedAdjacency(ids, graph.links);
  const pathFacts = buildPathEdgeFacts(graph.links, bundle.indexByNodeId);
  for (let i = 0; i < count; i += 1) {
    const [s, t] = sample(ids, 2, rng);
    const ref = shortestPathCount(adj, s, t);
    await rec.run({
      analysis: "shortest-path", variant: "all shortest + certificate", params: `${params}${s}->${t}; bound=${bound}`, timeoutMs,
      program: `${bundle.facts}\n${pathFacts.facts}\n${buildMinimumHopPathProgram(bundle.indexByNodeId.get(s), bundle.indexByNodeId.get(t), bound, "", "undirected", true)}\n`,
      check: (run) => {
        if (ref.distance === null || ref.distance > bound) return { asp: run.status, method: "BFS", reference: ref.distance === null ? "unreachable" : `distance ${ref.distance} > bound`, agree: run.status === "UNSATISFIABLE" };
        const len = Number(atoms(run.witnesses[0], "path_length")[0]?.[0]);
        const cert = run.witnesses.every((w) => atoms(w, "path_minimality_certificate").length >= 1);
        return { asp: `length ${len}, ${run.witnesses.length} paths, certificate ${cert}`, method: "BFS path counting", reference: `length ${ref.distance}, ${ref.paths} paths`, agree: run.complete && len === ref.distance && BigInt(run.witnesses.length) === ref.paths && cert };
      }
    });
  }
}

export async function separatorChecks(rec, graph, bundle, rng, { params = "", count = 5, timeoutMs = 120_000, nodeCost, edgeCost } = {}) {
  const ids = graph.nodes.map((n) => n.id);
  const adj = undirectedAdjacency(ids, graph.links);
  const largest = connectedComponents(adj).sort((a, b) => b.length - a.length)[0];
  if (largest.length < 3) return;
  const cutFacts = buildMinimumEdgeSeparatorFacts(graph.links, bundle.indexByNodeId);
  const refNodes = ids.map((id) => ({ id }));
  const refEdges = graph.links.map((l, i) => ({ id: cutFacts.reverseEdgeIndex?.[i + 1] ?? `e${i}`, source: l.source, target: l.target }));
  const nodeCosts = new Map(ids.map((id) => [id, nodeCost ? nodeCost(id) : 1]));
  let done = 0, guard = 0;
  while (done < count && guard++ < 200) {
    const [s, t] = sample(largest, 2, rng);
    if (adj.get(s).has(t)) continue;
    done += 1;
    const refN = minimumCostNodeSeparatorByDinic(refNodes, refEdges, nodeCosts, s, t);
    await rec.run({
      analysis: "node-separator", variant: nodeCost ? "minimum cost" : "minimum cardinality", params: `${params}${s}|${t}`, timeoutMs, options: ["--opt-mode=opt"],
      program: `${bundle.facts}\n${buildMinimumNodeSeparatorProgram(bundle.indexByNodeId.get(s), bundle.indexByNodeId.get(t))}\n`,
      check: (run) => {
        const removed = decode(bundle, run.optimalWitnesses.at(-1), "removed");
        const cost = removed.reduce((a, v) => a + (nodeCost ? nodeCost(v) : 1), 0);
        return { asp: `${removed.length} nodes, cost ${run.costs?.[0] ?? cost}`, method: "vertex splitting + Dinic", reference: `cost ${refN}`, agree: run.optimumProven && (run.costs?.[0] ?? cost) === refN };
      }
    });
    const refE = minimumCostEdgeSeparatorByDinic(refNodes, refEdges, new Map(refEdges.map((e) => [e.id, 1])), s, t);
    await rec.run({
      analysis: "edge-separator", variant: "minimum cardinality", params: `${params}${s}|${t}`, timeoutMs, options: ["--opt-mode=opt"],
      program: `${bundle.facts}\n${cutFacts.facts}\n${buildMinimumEdgeSeparatorProgram(bundle.indexByNodeId.get(s), bundle.indexByNodeId.get(t))}\n`,
      check: (run) => {
        const k = atoms(run.optimalWitnesses.at(-1), "removed_edge").length;
        return { asp: `${k} edge records`, method: "Dinic max-flow (Menger)", reference: `${refE}`, agree: run.optimumProven && k === refE };
      }
    });
  }
}

export async function dominatingChecks(rec, graph, bundle, { params = "", timeoutMs = 180_000, refBudget = 5e6 } = {}) {
  const ids = graph.nodes.map((n) => n.id);
  const adj = undirectedAdjacency(ids, graph.links);
  const ref = minimumDominatingSet(adj, undefined, undefined, refBudget);
  let size = null;
  await rec.run({
    analysis: "dominating-set", variant: "#minimize (usc)", params, timeoutMs, options: ["--opt-mode=opt", "--opt-strategy=usc"],
    program: `${bundle.facts}\n${buildMinimumDominatingSetProgram()}\n`,
    check: (run) => {
      const set = decode(bundle, run.optimalWitnesses.at(-1) ?? run.witnesses.at(-1));
      const inSet = new Set(set);
      const valid = ids.every((v) => inSet.has(v) || [...adj.get(v)].some((u) => inSet.has(u)));
      size = set.length;
      return { asp: `size ${set.length}${run.optimumProven ? "" : " (not proven)"}; valid ${valid}`, method: "exact branching", reference: ref.complete ? `size ${ref.size}` : "budget exhausted", agree: set.length === 0 && !run.optimumProven ? "n/a" : !valid ? false : run.optimumProven && ref.complete ? set.length === ref.size : "n/a" };
    }
  });
  return { size };
}

/**
 * Exact modularity with the production encoding plus the experimental
 * reformulations; each is checked by recomputing Q independently.
 */
export async function modularityChecks(rec, graph, bundle, { params = "", timeoutMs = 600_000, encodings = ["community", "connected", "incremental", "equivalence"], knownOptimum } = {}) {
  const ids = graph.nodes.map((n) => n.id).filter((id) => graph.links.some((l) => l.source === id || l.target === id));
  const edges = graph.links.map((l) => ({ source: bundle.indexByNodeId.get(l.source), target: bundle.indexByNodeId.get(l.target) }));
  const mf = buildModularityFacts(ids.map((id) => bundle.indexByNodeId.get(id)), edges, { includePairwiseObjective: encodings.includes("equivalence") });
  const plainEdges = graph.links.map((l) => ({ source: l.source, target: l.target }));
  const louvain = findLouvainModularityBaseline(ids, plainEdges);
  const results = {};
  const programs = {
    community: buildMaximumModularityProgram({ separateDisconnectedComponents: true }),
    connected: buildMaximumModularityProgram({ enforceConnectedPositiveVolumeCommunities: true }),
    incremental: buildExperimentalIncrementalModularityProgram({}),
    equivalence: mf.pairwiseObjectiveFacts ? buildExperimentalModularityEquivalenceProgram({ pairwiseObjectiveOffset: mf.pairwiseObjectiveOffset }) : null
  };
  for (const enc of encodings) {
    if (!programs[enc]) continue;
    const extra = enc === "equivalence" ? mf.pairwiseObjectiveFacts : enc === "community" ? mf.connectedComponentFacts : "";
    await rec.run({
      analysis: "modularity", variant: `exact (${enc})`, params: `${params}n=${ids.length}; m=${graph.links.length}`, timeoutMs, options: ["--opt-mode=opt"],
      program: `${bundle.facts}\n${mf.facts}\n${extra}\n${programs[enc]}\n`,
      check: (run) => {
        const w = run.optimalWitnesses.at(-1) ?? run.witnesses.at(-1);
        if (!w) return { asp: run.status, agree: "n/a" };
        const communityOf = new Map(atoms(w, "community").map(([v, c]) => [bundle.reverseIndex[Number(v)], c]));
        const q = modularity(ids, plainEdges, communityOf);
        results[enc] = { q, proven: run.optimumProven, communities: new Set(communityOf.values()).size, partition: communityOf };
        const refText = `Louvain Q=${louvain.modularity.toFixed(6)}${knownOptimum ? `; literature optimum ${knownOptimum}` : ""}`;
        let agree = "n/a";
        if (run.optimumProven) agree = q >= louvain.modularity - 1e-9 && (knownOptimum === undefined || Math.abs(q - knownOptimum) < 1e-6);
        return { asp: `Q=${q.toFixed(6)}, ${results[enc].communities} communities${run.optimumProven ? " (proven)" : " (best within budget)"}`, method: "Louvain lower bound + independent Q", reference: refText, agree };
      }
    });
  }
  const proven = Object.entries(results).filter(([, r]) => r.proven);
  if (proven.length > 1) {
    const qs = proven.map(([, r]) => r.q);
    rec.add({ analysis: "modularity", variant: "cross-encoding agreement", params: `${params}${proven.map(([e]) => e).join(",")}`, asp_result: qs.map((q) => q.toFixed(6)).join(" / "), reference_method: "all proven optima must coincide", agreement: Math.max(...qs) - Math.min(...qs) < 1e-9 ? "yes" : "NO" });
  }
  return { mf, ids, plainEdges, louvain, results };
}

/** Threshold decision queries around the proven optimum: SAT at Q*, UNSAT just above. */
export async function modularityThresholdChecks(rec, bundle, mf, optimumQ, { params = "", timeoutMs = 600_000 } = {}) {
  const scaled = Math.round(optimumQ * 4 * mf.totalWeight * mf.totalWeight);
  for (const [label, target, expected] of [["at optimum", scaled, "SATISFIABLE"], ["optimum + 1", scaled + 1, "UNSATISFIABLE"]]) {
    await rec.run({
      analysis: "modularity-decision", variant: `threshold ${label}`, params: `${params}scaled>=${target}`, timeoutMs, modelLimit: 1,
      program: `${bundle.facts}\n${mf.facts}\n${buildExperimentalModularityThresholdProgram(target)}\n`,
      check: (run) => ({ asp: run.status, method: "proven optimum of the #maximize encoding", reference: expected, agree: run.status === "TIMEOUT" ? "n/a" : run.status === expected })
    });
  }
}

/** Pair co-membership probes (together / separate) vs the optimal partition. */
export async function communityPairChecks(rec, bundle, mf, optimum, pairs, { params = "", timeoutMs = 600_000 } = {}) {
  for (const [a, b] of pairs) {
    const ia = bundle.indexByNodeId.get(a), ib = bundle.indexByNodeId.get(b);
    const programs = buildCommunityPairMembershipPrograms({}, [ia, ib]);
    const values = {};
    for (const side of ["together", "separate"]) {
      const { run } = await rec.run({
        analysis: "community-pair-probe", variant: side, params: `${params}${a}~${b}`, timeoutMs, options: ["--opt-mode=opt"],
        program: `${bundle.facts}\n${mf.facts}\n${programs[side]}\n`
      });
      values[side] = run.optimumProven ? -run.costs[0] : null;
    }
    if (values.together === null || values.separate === null) continue;
    const together = optimum.partition.get(a) === optimum.partition.get(b);
    const best = Math.max(values.together, values.separate);
    const scaledOpt = Math.round(optimum.q * 4 * mf.totalWeight * mf.totalWeight);
    const classification = values.together > values.separate ? "together in every optimum" : values.together < values.separate ? "separate in every optimum" : "optima disagree";
    rec.add({
      analysis: "community-pair-probe", variant: "classification", params: `${params}${a}~${b}`, asp_status: "PROVEN",
      asp_result: `${classification} (together ${values.together}, separate ${values.separate})`, reference_method: "proven optimum partition",
      reference_result: `optimum scaled ${scaledOpt}; pair ${together ? "together" : "separate"} in reported optimum`,
      agreement: best === scaledOpt && (classification === "optima disagree" || (classification.startsWith("together") === together)) ? "yes" : "NO"
    });
  }
}
