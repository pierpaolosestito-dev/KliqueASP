/**
 * Case study 1 — Psychology History Graph (the CILC'26 baseline).
 * 335 nodes (person/place), 989 undirected adjacencies, groups = macro areas.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { normalizeGraphData, normalizeGraphId, buildCliqueProgram, getCliqueModeOptions } from "../../src/lib/kliqueasp/graph/graphModel.ts";
import {
  buildMaximumKPlexProgram, buildKPlexAtLeastProgram, buildKCoreProgram, buildConnectedComponentsProgram,
  buildMinimumHopPathProgram, buildBoundedPathNoRouteProgram, buildPathEdgeFacts, buildMinimumNodeSeparatorProgram,
  buildMinimumEdgeSeparatorProgram, buildMinimumEdgeSeparatorFacts, buildMinimumDominatingSetProgram,
  buildModularityFacts, buildMaximumModularityProgram, getMaximumKPlexCardinalityUpperBound, buildMaximalKPlexProgram
} from "../../src/lib/kliqueasp/graph/structuralTasks.ts";
import { buildContextualCliqueProgram } from "../../src/lib/kliqueasp/graph/contextualCliqueTask.ts";
import { buildTypedMotifProgram, buildTypedMotifCountProgram } from "../../src/lib/kliqueasp/graph/motifTask.ts";
import { buildCliqueRequiredNodeConstraint } from "../../src/lib/kliqueasp/graph/cliqueMembershipDiagnosis.ts";
import { searchMaximumSPlexByBranchAndBound } from "../../tests/helpers/splexReference.mjs";
import { minimumCostNodeSeparatorByDinic } from "../../scripts/lib/weighted-node-separator-reference.mjs";
import { minimumCostEdgeSeparatorByDinic } from "../../scripts/lib/weighted-edge-separator-reference.mjs";
import { findLouvainModularityBaseline } from "../../scripts/modularityLouvainBaseline.mjs";
import {
  undirectedAdjacency, maximalCliques, countAllCliques, maximumCliques, isClique, isSPlex, coreNumbers, kCore,
  kCorePeelingRounds, connectedComponents, partitionKey, shortestPathCount, minimumDominatingSet, modularity,
  countMotifMatches, setKey, mulberry32
} from "../lib/references.mjs";
import { atoms } from "../lib/solver.mjs";
import { ROOT, RESULTS, Recorder, project, facts, sample } from "../lib/common.mjs";

const OUT = path.join(RESULTS, "case-studies/psychology");
const rec = new Recorder("psychology");
const raw = JSON.parse(readFileSync(path.join(ROOT, "src/lib/kliqueasp/data/my-dataset.json"), "utf8"));
const config = JSON.parse(readFileSync(path.join(ROOT, "src/lib/kliqueasp/config/graph.config.json"), "utf8"));
const legacy = normalizeGraphData(raw);
const v2 = normalizeGraphData(raw, config);
const rawById = new Map(raw.nodes.map((n) => [normalizeGraphId(n.id ?? n.label), n]));
const typeOf = (id) => rawById.get(id)?.type;
const groupsOf = (node) => {
  const n = rawById.get(node.id ?? node);
  return [...new Set(n.type === "person" ? (n.data?.roles ?? []).map((r) => r.macro_area).filter(Boolean) : [n.data?.macro_area].filter(Boolean))];
};
const rng = mulberry32(20261207);

// -------------------------------------------------------------- 1. CILC reproduction
const historical = {
  "": "", Medicina: "medicina", Psicologia: "psicologia", Accademia: "accademia",
  Filosofia: "filosofia", "Scienze Sociali": "scienzesociali", "Arti & Cultura": "articultura"
};
for (const proj of ["person", "personplace"]) {
  const graph = proj === "person" ? project(legacy, (n) => typeOf(n.id) === "person") : legacy;
  const bundle = facts(graph, groupsOf);
  const adj = undirectedAdjacency(graph.nodes.map((n) => n.id), graph.links);
  for (const [group, suffix] of Object.entries(historical)) {
    const domain = graph.nodes.filter((n) => !group || groupsOf(n).includes(group)).map((n) => n.id);
    const file = path.join(ROOT, `static/assets/PsychologyHistoryGraph/results/cliques_export_${proj}${suffix ? `_${suffix}` : ""}.csv`);
    const histRows = readFileSync(file, "utf8").trim().split(/\r?\n/).slice(1).map((line) => line.split('"')[1].split(" | ").map((m) => normalizeGraphId(m)));
    const histSet = new Set(histRows.map(setKey));
    const params = `projection=${proj}; group=${group || "ALL"}; |domain|=${domain.length}`;
    const refMaximal = maximalCliques(adj, domain).filter((c) => c.length >= 3);
    const refAll = countAllCliques(adj, domain, 3);
    const refMax = maximumCliques(adj, domain);
    const detail = { projection: proj, group: group || "ALL", domain_nodes: domain.length, historical_rows: histRows.length };
    for (const mode of ["all", "maximal", "maximum"]) {
      const { run } = await rec.run({
        analysis: "clique", variant: mode, params,
        program: `${bundle.facts}\n${buildCliqueProgram(mode, group)}\n`,
        options: getCliqueModeOptions(mode),
        check: (run) => {
          const sets = (mode === "maximum" ? run.optimalWitnesses : run.witnesses)
            .map((w) => atoms(w, "in").map(([i]) => bundle.reverseIndex[Number(i)]));
          const valid = sets.every((s) => isClique(adj, s));
          const big = [...new Map(sets.filter((s) => s.length >= 3).map((s) => [setKey(s), s])).values()];
          if (mode === "all") {
            const equalHistorical = big.length === histSet.size && big.every((s) => histSet.has(setKey(s)));
            detail.asp_all_cliques_ge3 = big.length;
            detail.ref_all_cliques_ge3 = refAll;
            detail.all_equals_historical_set = equalHistorical;
            return { asp: `${big.length} cliques >=3 (answer sets ${sets.length})`, method: "recursive clique enumeration + historical CSV set", reference: `${refAll}; historical ${histRows.length}`, agree: valid && big.length === refAll && equalHistorical, note: `historical set equality=${equalHistorical}` };
          }
          if (mode === "maximal") {
            const refKeys = new Set(refMaximal.map(setKey));
            const ok = valid && big.length === refKeys.size && big.every((s) => refKeys.has(setKey(s)));
            detail.asp_maximal_cliques_ge3 = big.length;
            detail.ref_maximal_cliques_ge3 = refMaximal.length;
            detail.maximal_equals_historical_set = big.length === histSet.size && big.every((s) => histSet.has(setKey(s)));
            return { asp: `${big.length} maximal cliques >=3`, method: "Bron–Kerbosch (Tomita pivot)", reference: `${refMaximal.length}`, agree: ok };
          }
          const size = Math.max(0, ...sets.map((s) => s.length));
          const distinct = new Set(sets.map(setKey)).size;
          detail.maximum_clique_size = size;
          detail.maximum_clique_count = distinct;
          return { asp: `size ${size}, ${distinct} optima`, method: "Bron–Kerbosch maximum", reference: `size ${refMax.size}, ${refMax.cliques.length} optima`, agree: valid && run.optimumProven && size === refMax.size && distinct === refMax.cliques.length };
        }
      });
      detail[`${mode}_ground_atoms`] = run.groundAtoms;
      detail[`${mode}_answer_sets`] = run.models;
    }
    rec.detail("cilc_reproduction", detail);
  }
}

// -------------------------------------------------------------- 2. k-plex (full graph)
{
  const graph = legacy;
  const bundle = facts(graph, groupsOf);
  const ids = graph.nodes.map((n) => n.id);
  const adj = undirectedAdjacency(ids, graph.links);
  for (const s of [1, 2, 3, 4]) {
    const reference = searchMaximumSPlexByBranchAndBound(ids, graph.links, s, { timeLimitMs: 120_000 });
    const { run } = await rec.run({
      analysis: "kplex-maximum", variant: "#maximize (opt)", params: `s=${s}`, timeoutMs: 180_000,
      program: `${bundle.facts}\n${buildMaximumKPlexProgram(s)}\n`, options: ["--opt-mode=opt"],
      check: (run) => {
        const best = run.optimalWitnesses.at(-1) ?? run.witnesses.at(-1);
        const set = best ? atoms(best, "in").map(([i]) => bundle.reverseIndex[Number(i)]) : [];
        const missing = best ? atoms(best, "missing_tie").length : null;
        return { asp: `size ${set.length} (missing ties ${missing})`, method: "branch-and-bound s-plex (tests/helpers)", reference: reference.complete ? `size ${reference.size}` : `incomplete (>= ${reference.size})`, agree: run.optimumProven && reference.complete ? isSPlex(adj, set, s) && set.length === reference.size : "n/a" };
      }
    });
    // binary search over decision encodings with degeneracy bound
    const upper = getMaximumKPlexCardinalityUpperBound(s, ids, graph.links);
    let lo = 0, hi = upper + 1, queries = 0, atomsTotal = 0, complete = true;
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      const { run: r } = await rec.run({ analysis: "kplex-decision", variant: "at-least", params: `s=${s}; m=${mid}`, program: `${bundle.facts}\n${buildKPlexAtLeastProgram(s, mid)}\n`, modelLimit: 1, timeoutMs: 120_000 });
      queries += 1; atomsTotal += r.groundAtoms ?? 0;
      if (r.status === "SATISFIABLE") lo = mid; else if (r.status === "UNSATISFIABLE") hi = mid; else { complete = false; break; }
    }
    rec.add({ analysis: "kplex-maximum", variant: "binary search on decision queries", params: `s=${s}; degeneracy upper bound=${upper}`, asp_status: complete ? "PROVEN" : "INCOMPLETE", asp_result: `size ${lo} after ${queries} decision queries (sum ground atoms ${atomsTotal})`, reference_method: "opt encoding + branch-and-bound", reference_result: reference.complete ? `size ${reference.size}` : "", agreement: complete && reference.complete ? (lo === reference.size ? "yes" : "NO") : "n/a" });
  }
  // maximal s-plexes on a macro-area projection (enumeration + maximality certificate)
  for (const [group, s] of [["Filosofia", 2], ["Accademia", 2]]) {
    const domain = ids.filter((id) => groupsOf(id).includes(group));
    await rec.run({
      analysis: "kplex-maximal-enumeration", variant: "certificate encoding", params: `s=${s}; group=${group}; |domain|=${domain.length}`, timeoutMs: 120_000,
      program: `${bundle.facts}\n${buildMaximalKPlexProgram(s, group)}\n`,
      check: (run) => {
        const sets = run.witnesses.map((w) => atoms(w, "in").map(([i]) => bundle.reverseIndex[Number(i)]));
        const domSet = new Set(domain);
        const valid = sets.every((set) => isSPlex(adj, set, s));
        const maximal = sets.every((set) => domain.filter((x) => !set.includes(x)).every((x) => !isSPlex(adj, [...set, x], s)));
        const blockers = run.witnesses.every((w) => {
          const inSet = new Set(atoms(w, "in").map(([i]) => i));
          const blocked = new Set([...atoms(w, "maximal_blocked_by_degree"), ...atoms(w, "maximal_blocked_by_member")].map(([x]) => x));
          return [...domSet].every((id) => inSet.has(String(bundle.indexByNodeId.get(id))) || blocked.has(String(bundle.indexByNodeId.get(id))));
        });
        return { asp: `${sets.length} maximal ${s}-plexes; every outsider has a blocker atom: ${blockers}`, method: "per-witness s-plex + maximality recheck", reference: `valid=${valid}; maximal=${maximal}`, agree: run.status === "TIMEOUT" ? "n/a" : run.complete && valid && maximal && blockers, note: run.status === "TIMEOUT" ? "enumeration not exhausted within budget" : "" };
      }
    });
  }
}

// -------------------------------------------------------------- 3. k-core decomposition
{
  const graph = legacy;
  const bundle = facts(graph, groupsOf);
  const ids = graph.nodes.map((n) => n.id);
  const adj = undirectedAdjacency(ids, graph.links);
  const cores = coreNumbers(adj);
  const kmax = Math.max(...cores.values());
  for (let k = 1; k <= kmax + 1; k += 1) {
    const ref = kCore(adj, k);
    await rec.run({
      analysis: "kcore", variant: "#maximize encoding", params: `k=${k}`,
      program: `${bundle.facts}\n${buildKCoreProgram(k)}\n`, options: ["--opt-mode=opt"],
      check: (run) => {
        const w = run.optimalWitnesses.at(-1);
        const core = w ? atoms(w, "in").map(([i]) => bundle.reverseIndex[Number(i)]).sort() : [];
        return { asp: `|core|=${core.length}`, method: "iterative peeling", reference: `|core|=${ref.length}`, agree: run.optimumProven && setKey(core) === setKey(ref) };
      }
    });
    const rounds = kCorePeelingRounds(adj, k);
    await rec.run({
      analysis: "kcore", variant: "peeling-certificate encoding", params: `k=${k}`, timeoutMs: 120_000,
      program: `${bundle.facts}\n${buildKCoreProgram(k, "", true)}\n`, options: ["--opt-mode=opt"],
      check: (run) => {
        const w = run.optimalWitnesses.at(-1);
        if (!w) return { asp: "no witness", agree: false };
        const peeled = new Map(atoms(w, "peeled_at").map(([v, t]) => [bundle.reverseIndex[Number(v)], Number(t)]));
        const same = peeled.size === rounds.size && [...rounds].every(([v, r]) => peeled.get(v) === r);
        return { asp: `${peeled.size} peeled nodes in ${Math.max(0, ...peeled.values())} rounds`, method: "synchronous peeling rounds", reference: `${rounds.size} peeled in ${Math.max(0, ...rounds.values())} rounds`, agree: same, note: "round of every eliminated node compared" };
      }
    });
  }
  rec.detail("kcore_profile", { k_max: kmax, nodes: ids.length, ...Object.fromEntries([...Array(kmax).keys()].map((i) => [`core_${i + 1}_size`, kCore(adj, i + 1).length])) });
}

// -------------------------------------------------------------- 4. contextual clique + motifs (schema v2)
{
  const bundle = facts(v2, groupsOf);
  const task = config.graphAnalysis.contextualClique;
  const persons = v2.nodes.filter((n) => n.analysis?.type === "person").map((n) => n.id);
  const placesOf = new Map(persons.map((p) => [p, new Set()]));
  for (const l of v2.links) {
    if (l.analysis?.type !== "person-place") continue;
    if (placesOf.has(l.source) && v2.nodes.find((n) => n.id === l.target)?.analysis?.type === "place") placesOf.get(l.source).add(l.target);
    if (placesOf.has(l.target) && v2.nodes.find((n) => n.id === l.source)?.analysis?.type === "place") placesOf.get(l.target).add(l.source);
  }
  const coAdj = new Map(persons.map((p) => [p, new Set()]));
  for (const a of persons) for (const b of persons) if (a < b && [...placesOf.get(a)].some((x) => placesOf.get(b).has(x))) { coAdj.get(a).add(b); coAdj.get(b).add(a); }
  for (const group of ["", "Psicologia", "Medicina", "Accademia"]) {
    const domain = persons.filter((p) => !group || groupsOf(p).includes(group));
    const ref = maximumCliques(coAdj, domain);
    await rec.run({
      analysis: "contextual-clique", variant: "pairwise shared place (optN)", params: `group=${group || "ALL"}; min=3`, timeoutMs: 120_000,
      program: `${bundle.facts}\n${buildContextualCliqueProgram(task, "undirected", { selectedGroup: group || undefined })}\n`, options: ["--opt-mode=optN"],
      check: (run) => {
        const sets = run.optimalWitnesses.map((w) => atoms(w, "in").map(([i]) => bundle.reverseIndex[Number(i)]));
        const distinct = new Set(sets.map(setKey)).size;
        const size = Math.max(0, ...sets.map((s) => s.length));
        const evidence = run.optimalWitnesses.every((w) => {
          const n = atoms(w, "in").length;
          const pairs = new Set(atoms(w, "contextual_pair_context").map(([a, b]) => `${a},${b}`));
          return pairs.size === (n * (n - 1)) / 2;
        });
        return { asp: `size ${size}, ${distinct} optima; every pair has a context witness: ${evidence}`, method: "one-mode projection + Bron–Kerbosch", reference: ref.size >= 3 ? `size ${ref.size}, ${ref.cliques.length} optima` : "no group >= 3", agree: ref.size >= 3 ? run.optimumProven && run.complete && size === ref.size && distinct === ref.cliques.length && evidence : run.status === "UNSATISFIABLE" };
      }
    });
  }
  // structural vs contextual comparison on the same people
  const personProjection = project(legacy, (n) => typeOf(n.id) === "person");
  const directMax = maximumCliques(undirectedAdjacency(personProjection.nodes.map((n) => n.id), personProjection.links), persons);
  rec.detail("contextual_vs_structural", { semantics: "direct person-person clique", maximum_size: directMax.size, optima: directMax.cliques.length });
  rec.detail("contextual_vs_structural", { semantics: "persons pairwise sharing a place", maximum_size: maximumCliques(coAdj, persons).size, optima: maximumCliques(coAdj, persons).cliques.length });

  const template = config.graphAnalysis.motifs[0];
  const nodesRef = v2.nodes.map((n) => ({ id: n.id, type: n.analysis?.type }));
  const recordsRef = v2.links.map((l) => ({ source: l.source, target: l.target, type: l.analysis?.type }));
  const ref = countMotifMatches(template, nodesRef, recordsRef, "undirected");
  const compiled = buildTypedMotifProgram(template, "undirected", "", false, false, bundle.temporalEncoding);
  await rec.run({
    analysis: "typed-motif", variant: "enumeration (one answer set per match)", params: template.id, timeoutMs: 120_000,
    program: `${bundle.facts}\n${compiled.program}\n`,
    check: (run) => ({ asp: `${run.witnesses.length} matches`, method: "backtracking typed matcher", reference: `${ref}`, agree: run.complete && run.witnesses.length === ref })
  });
  const counted = buildTypedMotifCountProgram(template, "undirected", "", { temporalEncoding: bundle.temporalEncoding });
  await rec.run({
    analysis: "typed-motif", variant: "#count aggregate (grounding-time)", params: template.id,
    program: `${bundle.facts}\n${counted.program}\n`,
    check: (run) => { const c = Number(atoms(run.witnesses[0], "motif_count")[0]?.[0]); return { asp: `${c}`, method: "backtracking typed matcher", reference: `${ref}`, agree: c === ref, note: `search choices=${run.choices}` }; }
  });
}

// -------------------------------------------------------------- 5. components
for (const proj of ["person", "personplace"]) {
  const graph = proj === "person" ? project(legacy, (n) => typeOf(n.id) === "person") : legacy;
  const bundle = facts(graph, groupsOf);
  const ref = connectedComponents(undirectedAdjacency(graph.nodes.map((n) => n.id), graph.links));
  await rec.run({
    analysis: "components", variant: "reach closure + #min root", params: `projection=${proj}`,
    program: `${bundle.facts}\n${buildConnectedComponentsProgram()}\n`,
    check: (run) => {
      const groups = new Map();
      for (const [v, r] of atoms(run.witnesses[0], "component")) {
        if (!groups.has(r)) groups.set(r, []);
        groups.get(r).push(bundle.reverseIndex[Number(v)]);
      }
      return { asp: `${groups.size} components, largest ${Math.max(...[...groups.values()].map((g) => g.length))}`, method: "DFS", reference: `${ref.length} components, largest ${Math.max(...ref.map((c) => c.length))}`, agree: partitionKey([...groups.values()]) === partitionKey(ref) };
    }
  });
}

// -------------------------------------------------------------- 6. shortest paths, no-route certificates, separators, membership
{
  const graph = legacy;
  const bundle = facts(graph, groupsOf);
  const ids = graph.nodes.map((n) => n.id);
  const adj = undirectedAdjacency(ids, graph.links);
  const pathFacts = buildPathEdgeFacts(graph.links, bundle.indexByNodeId);
  const bound = 6;
  for (let i = 0; i < 25; i += 1) {
    const [s, t] = sample(ids, 2, rng);
    const ref = shortestPathCount(adj, s, t);
    const program = `${bundle.facts}\n${pathFacts.facts}\n${buildMinimumHopPathProgram(bundle.indexByNodeId.get(s), bundle.indexByNodeId.get(t), bound, "", "undirected", true)}\n`;
    const { run } = await rec.run({
      analysis: "shortest-path", variant: "all shortest paths + minimality certificate", params: `${s} -> ${t}; bound=${bound}`, timeoutMs: 120_000, program,
      check: (run) => {
        if (ref.distance === null || ref.distance > bound) return { asp: run.status, method: "BFS", reference: ref.distance === null ? "unreachable" : `distance ${ref.distance} > bound`, agree: run.status === "UNSATISFIABLE" };
        const len = Number(atoms(run.witnesses[0], "path_length")[0]?.[0]);
        const cert = run.witnesses.every((w) => atoms(w, "path_minimality_certificate").length === 1);
        return { asp: `length ${len}, ${run.witnesses.length} shortest paths, certificate ${cert}`, method: "BFS path counting", reference: `length ${ref.distance}, ${ref.paths} paths`, agree: run.complete && len === ref.distance && BigInt(run.witnesses.length) === ref.paths && cert };
      }
    });
    if (run.status === "UNSATISFIABLE" && ref.distance !== null) {
      await rec.run({
        analysis: "bounded-no-route", variant: "layered reachability certificate", params: `${s} -> ${t}; bound=${bound}`,
        program: `${bundle.facts}\n${pathFacts.facts}\n${buildBoundedPathNoRouteProgram(bundle.indexByNodeId.get(s), bundle.indexByNodeId.get(t), bound)}\n`,
        check: (r) => ({ asp: `${r.status}; layers=${atoms(r.witnesses[0], "path_no_route_reachable").length} atoms`, method: "BFS", reference: `distance ${ref.distance}`, agree: r.status === "SATISFIABLE" && ref.distance > bound })
      });
    }
  }
  // separators (unit costs) on the person projection
  const persons = project(legacy, (n) => typeOf(n.id) === "person");
  const pb = facts(persons, groupsOf);
  const pIds = persons.nodes.map((n) => n.id);
  const pAdj = undirectedAdjacency(pIds, persons.links);
  const largest = connectedComponents(pAdj).sort((a, b) => b.length - a.length)[0];
  const cutFacts = buildMinimumEdgeSeparatorFacts(persons.links, pb.indexByNodeId);
  const refNodes = pIds.map((id) => ({ id }));
  const refEdges = persons.links.map((l, i) => ({ id: `e${i}`, source: l.source, target: l.target }));
  let done = 0;
  while (done < 15) {
    const [s, t] = sample(largest, 2, rng);
    if (pAdj.get(s).has(t)) continue;
    done += 1;
    const refN = minimumCostNodeSeparatorByDinic(refNodes, refEdges, new Map(pIds.map((id) => [id, 1])), s, t);
    await rec.run({
      analysis: "node-separator", variant: "minimum cardinality", params: `${s} | ${t}`, options: ["--opt-mode=opt"], timeoutMs: 120_000,
      program: `${pb.facts}\n${buildMinimumNodeSeparatorProgram(pb.indexByNodeId.get(s), pb.indexByNodeId.get(t))}\n`,
      check: (run) => { const k = atoms(run.optimalWitnesses.at(-1), "removed").length; return { asp: `${k} nodes`, method: "vertex splitting + Dinic max-flow", reference: `${refN}`, agree: run.optimumProven && k === refN }; }
    });
    const refE = minimumCostEdgeSeparatorByDinic(refNodes, refEdges, new Map(refEdges.map((e) => [e.id, 1])), s, t);
    await rec.run({
      analysis: "edge-separator", variant: "minimum cardinality", params: `${s} | ${t}`, options: ["--opt-mode=opt"], timeoutMs: 120_000,
      program: `${pb.facts}\n${cutFacts.facts}\n${buildMinimumEdgeSeparatorProgram(pb.indexByNodeId.get(s), pb.indexByNodeId.get(t))}\n`,
      check: (run) => { const k = atoms(run.optimalWitnesses.at(-1), "removed_edge").length; return { asp: `${k} edges`, method: "Dinic max-flow (Menger)", reference: `${refE}`, agree: run.optimumProven && k === refE }; }
    });
  }
  // maximum-clique membership why-not
  const maximal = maximalCliques(adj);
  const globalMax = Math.max(...maximal.map((c) => c.length));
  for (const t of sample(ids, 20, rng)) {
    const refBest = Math.max(1, ...maximal.filter((c) => c.includes(t)).map((c) => c.length));
    await rec.run({
      analysis: "clique-membership-why-not", variant: ":- not in(t) + #maximize", params: t, options: ["--opt-mode=opt"],
      program: `${bundle.facts}\n${buildCliqueProgram("maximum", "")}\n${buildCliqueRequiredNodeConstraint(bundle.indexByNodeId.get(t))}\n`,
      check: (run) => { const k = atoms(run.optimalWitnesses.at(-1), "in").length; return { asp: `best containing t = ${k}; gap to global ${globalMax - k}`, method: "max over maximal cliques containing t", reference: `${refBest}`, agree: run.optimumProven && k === refBest }; }
    });
  }
}

// -------------------------------------------------------------- 7. dominating sets and exact modularity on macro-area person projections
for (const group of ["Filosofia", "Accademia", "Psicologia"]) {
  const graph = project(legacy, (n) => typeOf(n.id) === "person" && groupsOf(n).includes(group));
  const bundle = facts(graph, groupsOf);
  const ids = graph.nodes.map((n) => n.id);
  const adj = undirectedAdjacency(ids, graph.links);
  const ref = minimumDominatingSet(adj);
  await rec.run({
    analysis: "dominating-set", variant: "#minimize (usc)", params: `group=${group}; n=${ids.length}; m=${graph.links.length}`, options: ["--opt-mode=opt", "--opt-strategy=usc"], timeoutMs: 120_000,
    program: `${bundle.facts}\n${buildMinimumDominatingSetProgram()}\n`,
    check: (run) => {
      const set = atoms(run.optimalWitnesses.at(-1), "in").map(([i]) => bundle.reverseIndex[Number(i)]);
      const dominated = ids.every((v) => set.includes(v) || [...adj.get(v)].some((u) => set.includes(u)));
      return { asp: `size ${set.length}; valid ${dominated}`, method: "exact branching on undominated vertex", reference: ref.complete ? `size ${ref.size}` : "incomplete", agree: ref.complete ? run.optimumProven && dominated && set.length === ref.size : "n/a" };
    }
  });
  const nonIsolated = ids.filter((id) => adj.get(id).size > 0);
  if (nonIsolated.length === 0 || nonIsolated.length > 45) continue;
  const sub = project(graph, (n) => nonIsolated.includes(n.id));
  const sb = facts(sub, groupsOf);
  const edges = sub.links.map((l) => ({ source: sb.indexByNodeId.get(l.source), target: sb.indexByNodeId.get(l.target) }));
  const mf = buildModularityFacts(nonIsolated.map((id) => sb.indexByNodeId.get(id)), edges);
  const louvain = findLouvainModularityBaseline(nonIsolated, sub.links.map((l) => ({ source: l.source, target: l.target })));
  await rec.run({
    analysis: "modularity", variant: "exact (canonical partitions, integer objective)", params: `group=${group}; n=${nonIsolated.length}; m=${sub.links.length}`, options: ["--opt-mode=opt"], timeoutMs: 300_000,
    program: `${sb.facts}\n${mf.facts}\n${mf.connectedComponentFacts}\n${buildMaximumModularityProgram({ separateDisconnectedComponents: true })}\n`,
    check: (run) => {
      const w = run.optimalWitnesses.at(-1) ?? run.witnesses.at(-1);
      if (!w) return { asp: run.status, agree: "n/a" };
      const communityOf = new Map(atoms(w, "community").map(([v, c]) => [sb.reverseIndex[Number(v)], c]));
      const q = modularity(nonIsolated, sub.links.map((l) => ({ source: l.source, target: l.target })), communityOf);
      const qAsp = -run.costs[0] / (4 * mf.totalWeight * mf.totalWeight);
      return { asp: `Q=${q.toFixed(6)}, ${new Set(communityOf.values()).size} communities`, method: "Louvain (heuristic lower bound) + independent Q recomputation", reference: `Louvain Q=${louvain.modularity?.toFixed?.(6)}`, agree: run.optimumProven ? q >= (louvain.modularity ?? -1) - 1e-9 : "n/a", note: `${run.optimumProven ? "optimum proven" : "best found within budget"}; objective-derived Q=${qAsp.toFixed(6)}` };
    }
  });
}

rec.save(OUT);
const { shutdownSolver } = await import("../lib/solver.mjs");
await shutdownSolver();
