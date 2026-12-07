/**
 * End-to-end use cases (journal paper, Section "Use cases").
 * Three analyst workflows, each a chain of tasks in which the answer to one step
 * motivates the next. Every step is solved with the system's builders on
 * clingo-WASM and checked against an independent reference, as in the case studies.
 *
 *   A. Psychology KG: which groups of scholars form the cohesive core of the
 *      Psychology area, and why is its best-connected founder outside them?
 *   B. SocioPatterns InVS: could participant 15 have passed an infection to
 *      participant 80 within the window, and which unrecorded contact would explain it?
 *   C. Synthetic showcase: validate and repair the data, then split a cohort into
 *      teams with domain constraints, and diagnose constraints that cannot all hold.
 *
 * Usage (from the repository root):
 *   node --experimental-strip-types evaluation/use-cases/run-use-cases.mjs
 * Output: evaluation/results/use-cases/{summary.csv, steps.csv}
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { normalizeGraphData, normalizeGraphId, buildCliqueProgram, getCliqueModeOptions } from "../../src/lib/kliqueasp/graph/graphModel.ts";
import {
  buildMaximumKPlexProgram, buildTypedPathProgram, buildTypedPathTemporalNoRouteProgram, buildPathEdgeFacts,
  buildTypedPathCompletionCounterfactualProgram, buildModularityFacts, buildMaximumModularityProgram,
  buildCommunityPairMembershipPrograms, buildMinimumHopPathProgram, buildMinimumNodeSeparatorProgram, buildKCoreProgram
} from "../../src/lib/kliqueasp/graph/structuralTasks.ts";
import { buildCommunityConstraintRelaxationProgram } from "../../src/lib/kliqueasp/graph/communityConstraintDiagnosis.ts";
import { buildContextualCliqueProgram } from "../../src/lib/kliqueasp/graph/contextualCliqueTask.ts";
import { buildCliqueRequiredNodeConstraint } from "../../src/lib/kliqueasp/graph/cliqueMembershipDiagnosis.ts";
import { buildGraphIntegrityProgram, parseIntegrityViolations, buildMinimumIntegrityRepairProgram, parseIntegrityRepairProposal } from "../../src/lib/kliqueasp/graph/integrityTask.ts";
import { searchMaximumSPlexByBranchAndBound } from "../../tests/helpers/splexReference.mjs";
import { undirectedAdjacency, maximumCliques, maximalCliques, modularity, setKey, shortestPathCount, coreNumbers, kCore } from "../lib/references.mjs";
import { minimumCostNodeSeparatorByDinic } from "../../scripts/lib/weighted-node-separator-reference.mjs";
import { atoms, solve, shutdownSolver } from "../lib/solver.mjs";
import { ROOT, RESULTS, Recorder, project, facts } from "../lib/common.mjs";

const OUT = path.join(RESULTS, "use-cases");
const rec = new Recorder("use-cases");
const step = (scenario, n, question, answer) => {
  rec.detail("steps", { scenario, step: n, question, answer });
  console.log(`  [${scenario}${n}] ${question}\n        -> ${answer}`);
};
const json = (p) => JSON.parse(readFileSync(path.join(ROOT, p), "utf8"));

// =====================================================================================
// A. Psychology KG
// =====================================================================================
{
  const raw = json("src/lib/kliqueasp/data/my-dataset.json");
  const config = json("src/lib/kliqueasp/config/graph.config.json");
  const legacy = normalizeGraphData(raw);
  const v2 = normalizeGraphData(raw, config);
  const rawById = new Map(raw.nodes.map((n) => [normalizeGraphId(n.id ?? n.label), n]));
  const typeOf = (id) => rawById.get(id)?.type;
  const label = (id) => rawById.get(id)?.label ?? id;
  const groupsOf = (node) => {
    const n = rawById.get(node.id ?? node);
    return [...new Set(n.type === "person" ? (n.data?.roles ?? []).map((r) => r.macro_area).filter(Boolean) : [n.data?.macro_area].filter(Boolean))];
  };
  const GROUP = "Psicologia";
  const graph = project(legacy, (n) => typeOf(n.id) === "person");
  const bundle = facts(graph, groupsOf);
  const domain = graph.nodes.filter((n) => groupsOf(n).includes(GROUP)).map((n) => n.id);
  const sub = project(graph, (n) => domain.includes(n.id));
  const adj = undirectedAdjacency(domain, sub.links);
  const names = (ids) => ids.map(label).join(", ");
  const decode = (w, pred = "in") => atoms(w, pred).map(([i]) => bundle.reverseIndex[Number(i)]);
  step("A", 0, `Context: person projection, macro-area ${GROUP}`, `${domain.length} persons, ${sub.links.length} records`);

  // A1 maximum cliques, all optima; brave/cautious membership
  const refMax = maximumCliques(adj, domain);
  let optima = [];
  await rec.run({
    analysis: "A1 maximum clique (optN)", params: `group=${GROUP}`, options: getCliqueModeOptions("maximum"),
    program: `${bundle.facts}\n${buildCliqueProgram("maximum", GROUP)}\n`,
    check: (run) => {
      optima = [...new Map(run.optimalWitnesses.map((w) => decode(w)).map((s) => [setKey(s), s])).values()];
      return { asp: `omega=${optima[0]?.length}, ${optima.length} optima`, method: "Bron–Kerbosch", reference: `omega=${refMax.size}, ${refMax.cliques.length} optima`, agree: run.optimumProven && run.complete && optima.length === refMax.cliques.length && optima[0]?.length === refMax.size };
    }
  });
  const brave = new Set(optima.flat());
  const cautious = optima.reduce((acc, s) => acc.filter((x) => s.includes(x)), optima[0] ?? []);
  step("A", 1, "Which groups are maximally cohesive (maximum cliques)?", optima.map((s) => `{${names(s)}}`).join(" and ") + `; brave ${brave.size} persons, cautious ${cautious.length}`);

  // A2 why-not: the best-connected person of the area
  const hub = domain.slice().sort((a, b) => adj.get(b).size - adj.get(a).size || a.localeCompare(b))[0];
  const refBest = Math.max(1, ...maximalCliques(adj, domain).filter((c) => c.includes(hub)).map((c) => c.length));
  let best = [];
  await rec.run({
    analysis: "A2 clique membership why-not", params: hub, options: ["--opt-mode=opt"],
    program: `${bundle.facts}\n${buildCliqueProgram("maximum", GROUP)}\n${buildCliqueRequiredNodeConstraint(bundle.indexByNodeId.get(hub))}\n`,
    check: (run) => { best = decode(run.optimalWitnesses.at(-1)); return { asp: `best clique containing target: ${best.length}`, method: "max over maximal cliques containing the target", reference: `${refBest}`, agree: run.optimumProven && best.length === refBest }; }
  });
  const nb = [...adj.get(hub)];
  const tiesAmongNeighbours = nb.flatMap((u, i) => nb.slice(i + 1).filter((v) => adj.get(u).has(v))).length;
  step("A", 2, `Why is ${label(hub)} (degree ${nb.length}, the highest in the area) in no maximum clique?`, `the largest clique containing them has ${best.length} members {${names(best)}}, gap ${refMax.size - best.length}; only ${tiesAmongNeighbours} of the ${nb.length * (nb.length - 1) / 2} pairs of their neighbours are tied`);

  // A3 relax to s-plexes
  for (const s of [2, 3]) {
    const ref = searchMaximumSPlexByBranchAndBound(domain, sub.links, s, { timeLimitMs: 60_000 });
    let sets = [], missing = [];
    await rec.run({
      analysis: `A3 maximum ${s}-plex (optN)`, params: `group=${GROUP}`, options: ["--opt-mode=optN"], timeoutMs: 180_000,
      program: `${bundle.facts}\n${buildMaximumKPlexProgram(s, GROUP)}\n`,
      check: (run) => {
        const distinct = new Map(run.optimalWitnesses.map((w) => [setKey(decode(w)), w]));
        sets = [...distinct.values()].map((x) => decode(x));
        const w = [...distinct.values()].find((x) => decode(x).includes(hub)) ?? [...distinct.values()][0];
        sets = sets.sort((a, b) => Number(b.includes(hub)) - Number(a.includes(hub)));
        missing = atoms(w, "missing_tie").map(([u, v]) => `${label(bundle.reverseIndex[Number(u)])}–${label(bundle.reverseIndex[Number(v)])}`);
        return { asp: `size ${sets[0]?.length}, ${sets.length} optima`, method: "branch and bound", reference: `size ${ref.size}`, agree: run.optimumProven && run.complete && sets[0]?.length === ref.size };
      }
    });
    const withHub = sets.filter((x) => x.includes(hub)).length;
    step("A", 2 + s - 1, `Relaxing to ${s}-plexes (each member may miss ${s - 1} tie${s > 2 ? "s" : ""}): which groups appear?`, `maximum size ${sets[0]?.length}, ${sets.length} optimal set(s), ${withHub} containing ${label(hub)}; e.g. {${names(sets[0] ?? [])}} with missing ties ${missing.join(", ") || "none"}`);
  }

  // A5 indirect cohesion: persons pairwise sharing a place
  const b2 = facts(v2, groupsOf);
  let ctx = [], places = new Map();
  await rec.run({
    analysis: "A5 contextual clique (optN)", params: `group=${GROUP}`, options: ["--opt-mode=optN"], timeoutMs: 120_000,
    program: `${b2.facts}\n${buildContextualCliqueProgram(config.graphAnalysis.contextualClique, "undirected", { selectedGroup: GROUP })}\n`,
    check: (run) => {
      const w = run.optimalWitnesses.at(-1);
      ctx = atoms(w, "in").map(([i]) => b2.reverseIndex[Number(i)]);
      for (const [, , p] of atoms(w, "contextual_pair_context")) { const id = b2.reverseIndex[Number(p)]; places.set(id, (places.get(id) ?? 0) + 1); }
      const pairs = new Set(atoms(w, "contextual_pair_context").map(([a, b]) => `${a},${b}`)).size;
      return { asp: `size ${ctx.length}, ${run.optimalWitnesses.length} optima; witnessed pairs ${pairs}`, method: "every pair checked to share a place", reference: `${ctx.length * (ctx.length - 1) / 2} pairs`, agree: run.optimumProven && pairs === ctx.length * (ctx.length - 1) / 2 };
    }
  });
  const topPlaces = [...places].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([p, c]) => `${label(p)} (${c} pairs)`);
  step("A", 5, "Are there larger groups tied indirectly, through shared institutions?", `a unique maximum contextual clique of ${ctx.length} persons${ctx.includes(hub) ? `, including ${label(hub)}` : ""}; most frequent supporting places: ${topPlaces.join("; ")}`);
  // A6-A8: the whole person projection (all macro-areas)
  {
    const pIds = graph.nodes.map((n) => n.id);
    const pAdj = undirectedAdjacency(pIds, graph.links);
    const pathFacts = buildPathEdgeFacts(graph.links, bundle.indexByNodeId);
    const lines = [];
    for (const [s, t] of [["max_wertheimer", "gaetano_kanizsa"], ["wolfgang_k_hler", "fabio_metelli"], ["carl_stumpf", "paolo_bozzi"]]) {
      const ref = shortestPathCount(pAdj, s, t);
      await rec.run({
        analysis: "A6 all shortest paths", params: `${s}->${t}`, timeoutMs: 120_000,
        program: `${bundle.facts}
${pathFacts.facts}
${buildMinimumHopPathProgram(bundle.indexByNodeId.get(s), bundle.indexByNodeId.get(t), 6, "", "undirected", true)}
`,
        check: (run) => {
          const paths = run.witnesses.map((w) => atoms(w, "at").sort((a, b) => a[0] - b[0]).map(([, v]) => label(bundle.reverseIndex[Number(v)])).join(" – "));
          lines.push(`${label(s)} to ${label(t)}: ${paths.join(" | ")}`);
          return { asp: `${paths.length} shortest paths of length ${Number(atoms(run.witnesses[0], "path_length")[0]?.[0])}`, method: "BFS path counting", reference: `${ref.paths} paths of length ${ref.distance}`, agree: run.complete && BigInt(paths.length) === ref.paths };
        }
      });
    }
    step("A", 6, "In the whole person projection, who connects the Berlin and the Trieste–Padua schools?", lines.join("; "));
    const [s, t] = ["max_wertheimer", "gaetano_kanizsa"];
    const refN = minimumCostNodeSeparatorByDinic(pIds.map((id) => ({ id })), graph.links.map((l, i) => ({ id: `e${i}`, source: l.source, target: l.target })), new Map(pIds.map((id) => [id, 1])), s, t);
    let sep = [];
    await rec.run({
      analysis: "A7 minimum node separator", params: `${s}|${t}`, options: ["--opt-mode=optN"], timeoutMs: 120_000,
      program: `${bundle.facts}
${buildMinimumNodeSeparatorProgram(bundle.indexByNodeId.get(s), bundle.indexByNodeId.get(t))}
`,
      check: (run) => {
        sep = [...new Map(run.optimalWitnesses.map((w) => { const x = decode(w, "removed").map(label).sort(); return [x.join(","), x]; })).values()];
        return { asp: `size ${sep[0]?.length}, ${sep.length} optimal separators`, method: "vertex splitting + Dinic max-flow", reference: `${refN}`, agree: run.optimumProven && run.complete && sep[0]?.length === refN };
      }
    });
    step("A", 7, `Which persons must be removed to disconnect ${label(s)} from ${label(t)}?`, `${sep[0]?.length} persons, ${sep.length} optimal separator(s): ${sep.slice(0, 4).map((x) => `{${x.join(", ")}}`).join(" ")}${sep.length > 4 ? " ..." : ""}`);
    const cores = coreNumbers(pAdj);
    const kmax = Math.max(...cores.values());
    const refCore = kCore(pAdj, kmax);
    let core = [];
    await rec.run({
      analysis: "A8 maximum k-core", params: `k=${kmax}`, options: ["--opt-mode=opt"], timeoutMs: 120_000,
      program: `${bundle.facts}
${buildKCoreProgram(kmax)}
`,
      check: (run) => { core = decode(run.optimalWitnesses.at(-1)); return { asp: `|core|=${core.length}`, method: "peeling", reference: `|core|=${refCore.length}`, agree: run.optimumProven && setKey(core) === setKey(refCore) }; }
    });
    const inPsy = core.filter((v) => domain.includes(v));
    step("A", 8, "How deep is De Sanctis' position in the whole network (k-core)?", `the innermost core is the ${kmax}-core, ${core.length} of ${pIds.length} persons; it contains ${core.includes("sante_de_sanctis") ? "De Sanctis" : "not De Sanctis"}, both Gestalt schools (${["carl_stumpf","kurt_koffka","wolfgang_k_hler","max_wertheimer","gaetano_kanizsa","fabio_metelli","paolo_bozzi","alberto_argenton"].filter((v) => core.includes(v)).length} of 8 members) and ${inPsy.length} of the ${domain.length} persons of the Psychology area`);
  }
}

// =====================================================================================
// B. SocioPatterns InVS
// =====================================================================================
{
  const base = "src/lib/kliqueasp/data/examples/";
  const raw = json(base + "sociopatterns-invs-100-minute.json");
  const config = json(base + "sociopatterns-invs-100-minute.config.json");
  const graph = normalizeGraphData(raw, config);
  const bundle = facts(graph, undefined, { compact: true });
  const pathFacts = buildPathEdgeFacts(graph.links, bundle.indexByNodeId);
  const records = graph.links.map((l) => ({ id: l.sourceId, source: l.source, target: l.target, from: l.analysis?.validity?.from, to: l.analysis?.validity?.to }));
  const TYPE = "face-to-face-contact";
  const [S, T] = ["15", "80"];
  const clock = (sec) => `${String(Math.floor(sec / 3600)).padStart(2, "0")}:${String(Math.floor(sec / 60) % 60).padStart(2, "0")}`;
  const temporalPaths = (recs, s, t, len) => {
    const by = new Map();
    for (const r of recs) for (const [u, v] of [[r.source, r.target], [r.target, r.source]]) { if (!by.has(u)) by.set(u, []); by.get(u).push({ v, r }); }
    let count = 0;
    const go = (u, d, prev, seen) => {
      if (d === len) { if (u === t) count += 1; return; }
      for (const { v, r } of by.get(u) ?? []) {
        if (seen.has(v) || (d < len - 1 && v === t) || (prev !== null && r.from <= prev)) continue;
        seen.add(v); go(v, d + 1, r.from, seen); seen.delete(v);
      }
    };
    go(s, 0, null, new Set([s]));
    return count;
  };
  const opts = (len, temporal) => ({ startNode: bundle.indexByNodeId.get(S), goalNode: bundle.indexByNodeId.get(T), edgeTypeSequence: Array(len).fill(TYPE), direction: "undirected", ...(temporal ? { temporalSemantics: "orderedByStart", strictTemporalOrder: true } : {}) });
  step("B", 0, "Context: 100-minute window, 45 participants, contact records with 20-second resolution", `${records.length} records, ${records.filter((r) => [r.source, r.target].includes(S)).length} involving ${S}`);

  // B1 static
  let staticPath = [];
  await rec.run({
    analysis: "B1 static typed path", params: `${S}->${T}; length 2`, modelLimit: 1,
    program: `${bundle.facts}\n${pathFacts.facts}\n${buildTypedPathProgram(opts(2, false))}\n`,
    check: (run) => { staticPath = atoms(run.witnesses[0], "typed_path_node").sort((a, b) => a[0] - b[0]).map(([, v]) => bundle.reverseIndex[Number(v)]); return { asp: run.status, method: "simple-path DFS ignoring time", reference: "exists", agree: run.status === "SATISFIABLE" }; }
  });
  step("B", 1, `Ignoring time, are ${S} and ${T} connected?`, `yes, by the path ${staticPath.join("–")}`);

  // B2 time-respecting paths of every length
  const verdicts = [];
  for (const len of [2, 3, 4, 5]) {
    const ref = temporalPaths(records, S, T, len);
    await rec.run({
      analysis: "B2 time-respecting typed path", params: `${S}->${T}; length ${len}; orderedByStart strict`, modelLimit: 1,
      program: `${bundle.facts}\n${pathFacts.facts}\n${buildTypedPathProgram(opts(len, true))}\n`,
      check: (run) => { verdicts.push(`${len}:${run.status === "SATISFIABLE" ? "yes" : "no"}`); return { asp: run.status, method: "DFS with increasing start times", reference: ref ? "exists" : "none", agree: (run.status === "SATISFIABLE") === ref > 0 }; }
    });
  }
  let walk = [];
  await rec.run({
    analysis: "B2 temporal no-route certificate", params: `${S}->${T}; up to length 5`, options: ["--opt-mode=opt"],
    program: `${bundle.facts}\n${pathFacts.facts}\n${buildTypedPathTemporalNoRouteProgram(opts(5, true))}\n`,
    check: (run) => {
      const w = run.optimalWitnesses.at(-1);
      walk = atoms(w, "temporal_typed_path_ordered_start").sort((a, b) => a[0] - b[0]).map(([, , t]) => clock(Number(bundle.temporalEncoding.decode ? bundle.temporalEncoding.decode(Number(t)) : t)));
      const nodes = atoms(w, "temporal_typed_path_node").sort((a, b) => a[0] - b[0]).map(([, v]) => bundle.reverseIndex[Number(v)]);
      walk = nodes.map((n, i) => (i ? `${n} (${walk[i - 1]})` : n));
      const reached = atoms(w, "temporal_typed_path_goal_reachable").length > 0;
      return { asp: `longest time-respecting walk from ${S}: ${nodes.join("-")}; goal reached ${reached}`, method: "B2 queries", reference: "no route", agree: !reached };
    }
  });
  const lastOfT = Math.max(...records.filter((r) => [r.source, r.target].includes(T)).map((r) => r.from));
  const firstOfS = Math.min(...records.filter((r) => [r.source, r.target].includes(S)).map((r) => r.from));
  step("B", 2, "Respecting the order of contacts, could anything pass from 15 to 80?", `no time-respecting path of length 2–5 (${verdicts.join(", ")}); the longest time-respecting walk from ${S} is ${walk.join(" → ")}: ${S}'s first contact starts at ${clock(firstOfS)}, after ${T}'s last contact (${clock(lastOfT)})`);

  // B3 counterfactual over declared hypotheses of unrecorded contacts
  let nextRecord = Math.max(...Object.keys(bundle.reverseEdgeIndex ?? {}).map(Number), graph.links.length) + 1000;
  const hyp = (id, u, v, from, cost) => ({ id, sourceNodeId: u, targetNodeId: v, sourceNode: bundle.indexByNodeId.get(u), targetNode: bundle.indexByNodeId.get(v), edgeType: TYPE, cost, recordIndex: nextRecord++, validity: { from, to: from + 20 } });
  const cands = [
    hyp("h1: 95-80 after 09:19", "95", "80", 33600, 2),
    hyp("h2: 15-118 after 09:19", "15", "118", 33560, 1),
    hyp("h3: 118-80 at 09:21", "118", "80", 33700, 2),
    hyp("h4: 15-80 at 09:30", "15", "80", 34200, 4)
  ];
  const ref = (() => {
    let best = null;
    for (let mask = 0; mask < 1 << cands.length; mask += 1) {
      const chosen = cands.filter((_, i) => mask & (1 << i));
      const recs = [...records, ...chosen.map((c) => ({ source: c.sourceNodeId, target: c.targetNodeId, from: c.validity.from, to: c.validity.to }))];
      const cost = chosen.reduce((a, c) => a + c.cost, 0);
      if (temporalPaths(recs, S, T, 2) > 0 && (!best || cost < best.cost)) best = { cost, ids: chosen.map((c) => c.id) };
    }
    return best;
  })();
  let chosen = [];
  await rec.run({
    analysis: "B3 counterfactual contact (min cost)", params: `${S}->${T}; length 2; ${cands.length} hypotheses`, options: ["--opt-mode=optN", "--project"],
    program: `${bundle.facts}\n${pathFacts.facts}\n${buildTypedPathCompletionCounterfactualProgram(opts(2, true), cands, bundle.temporalEncoding).program}\n`,
    check: (run) => {
      const sets = new Set(run.optimalWitnesses.map((w) => atoms(w, "cf_typed_path_add_edge").map(([e]) => cands.find((c) => c.recordIndex === Number(e))?.id).sort().join(" + ")));
      chosen = [...sets];
      return { asp: `cost ${run.costs?.[0]}; ${chosen.join(" | ")}`, method: "exhaustive subsets + temporal DFS", reference: ref ? `cost ${ref.cost}; ${ref.ids.join(" + ")}` : "infeasible", agree: run.optimumProven && run.costs?.[0] === ref?.cost };
    }
  });
  step("B", 3, "Which unrecorded contact, among four declared hypotheses with plausibility costs, would most cheaply explain a transmission 15 → 80 in two steps?", `${chosen.join(" | ")} (cost ${ref?.cost}); the cheapest hypothesis alone (h2, cost 1) does not suffice, and h2 + h3 costs 3`);
}

// =====================================================================================
// C. Synthetic showcase
// =====================================================================================
{
  const base = "src/lib/kliqueasp/data/examples/";
  const data = json(base + "synthetic-graph.json");
  const config = json(base + "synthetic-graph.config.json");
  const graph = normalizeGraphData(data, config);
  const b = facts(graph, undefined, { includeRawTemporalValues: true });
  step("C", 0, "Context: synthetic research network", `${graph.nodes.length} nodes, ${graph.links.length} records`);

  // C1 diagnosis
  let found = [];
  await rec.run({
    analysis: "C1 integrity diagnosis", params: "full graph", timeoutMs: 300_000,
    program: `${b.facts}\n${buildGraphIntegrityProgram(config.graphIntegrity, graph.direction)}\n`,
    check: (run) => { found = parseIntegrityViolations(run.raw.Call?.[0]?.Witnesses, b.reverseSourceIndex, b.reverseEdgeIndex, b.temporalEncoding.decode); const subj = found.map((v) => v.subjectId).sort(); return { asp: `${found.length} violations: ${found.map((v) => `${v.kind}@${v.subjectId}`).join(", ")}`, method: "documented anomalies", reference: "person-001, synthetic-membership-mismatch", agree: subj.join() === "person-001,synthetic-membership-mismatch" }; }
  });
  step("C", 1, "Do the data satisfy the declared constraints?", found.map((v) => `${v.kind} on ${v.subjectId}${v.attribute ? ` (${v.attribute})` : ""}`).join("; "));

  // C2 repair
  const repair = buildMinimumIntegrityRepairProgram(config.graphIntegrity, graph.direction, b.reverseEdgeIndex, b.indexByNodeId, b.reverseSourceIndex,
    new Set(Object.keys(config.graphMapping.node.attributes)), new Set(Object.keys(config.graphMapping.edge.attributes)), b.temporalEncoding);
  let proposal = null;
  await rec.run({
    analysis: "C2 minimum-cost repair", params: "full graph; declared actions", options: ["--opt-mode=opt"], timeoutMs: 300_000,
    program: `${b.facts}
${repair.program}
`,
    check: async (run) => {
      proposal = parseIntegrityRepairProposal(run.raw.Call?.[0]?.Witnesses, b.reverseEdgeIndex, repair.costByEdgeId, repair.attributeCandidateById, repair.edgeAttributeCandidateById,
        repair.nodeAttributeReplacementById, repair.edgeAttributeReplacementById, repair.nodeTypeReplacementById, repair.edgeTypeReplacementById, repair.edgeIntervalReplacementById);
      // reference: apply the proposal to the raw data and re-diagnose; every violated subject needs at least one action of cost >= 1
      const fixed = JSON.parse(JSON.stringify(data));
      for (const id of proposal?.edgeIds ?? []) fixed.edges = fixed.edges.filter((e) => e.id !== id);
      for (const r of proposal?.nodeAttributeReplacements ?? []) { const n = fixed.nodes.find((x) => x.id === (r.nodeId ?? r.node)); if (n) n[r.attribute] = r.value ?? r.newValue; }
      for (const r of proposal?.edgeTypeReplacements ?? []) { const e = fixed.edges.find((x) => x.id === (r.edgeId ?? r.edge)); if (e) e.type = r.newType ?? r.type; }
      const gg = normalizeGraphData(fixed, config);
      const bb = facts(gg, undefined, { includeRawTemporalValues: true });
      const again = await solve(`${bb.facts}
${buildGraphIntegrityProgram(config.graphIntegrity, gg.direction)}
`, []);
      const left = parseIntegrityViolations(again.raw.Call?.[0]?.Witnesses, bb.reverseSourceIndex, bb.reverseEdgeIndex, bb.temporalEncoding.decode);
      const lower = new Set(found.map((v) => v.subjectId)).size;
      return { asp: `cost ${proposal?.cost}; ${JSON.stringify(proposal)}`.slice(0, 400), method: "re-diagnosis of the repaired data + lower bound (one action per violated subject)", reference: `${left.length} violations after repair; lower bound ${lower}`, agree: run.optimumProven && left.length === 0 && proposal?.cost === lower };
    }
  });
  const acts = [
    ...(proposal?.edgeIds ?? []).map((id) => `remove record ${id}`),
    ...(proposal?.nodeAttributeReplacements ?? []).map((r) => `set ${r.nodeId}.${r.attribute} to "${r.value}"`),
    ...(proposal?.edgeTypeReplacements ?? []).map((r) => `retype ${r.edgeId} to ${r.newType}`)
  ];
  step("C", 2, "What is the cheapest repair within the declared actions?", `cost ${proposal?.cost}: ${acts.join("; ")}`);

  // C3 teams: exact modularity on cohort-01 persons
  const persons = graph.nodes.filter((n) => n.analysis?.type === "person");
  const cohortIds = persons.filter((n) => n.analysis.groups?.includes("cohort-01")).map((n) => n.id).slice(0, 10);
  const g = project(graph, (n) => cohortIds.includes(n.id));
  const edges = [...new Map(g.links.map((l) => [[l.source, l.target].sort().join("|"), { source: l.source, target: l.target }])).values()];
  const g1 = { ...g, links: g.links.filter((l, i, arr) => arr.findIndex((x) => [x.source, x.target].sort().join("|") === [l.source, l.target].sort().join("|")) === i) };
  const bc = facts(g1);
  const active = cohortIds.filter((id) => edges.some((e) => e.source === id || e.target === id));
  const idx = (id) => bc.indexByNodeId.get(id);
  const mf = buildModularityFacts(active.map(idx), edges.map((e) => ({ source: idx(e.source), target: idx(e.target) })));
  const partitions = (() => {
    const out = [];
    const labels = new Array(active.length).fill(0);
    const go = (i, max) => {
      if (i === active.length) { out.push(new Map(active.map((id, j) => [id, labels[j]]))); return; }
      for (let l = 0; l <= max + 1; l += 1) { labels[i] = l; go(i + 1, Math.max(max, l)); }
    };
    go(1, 0);
    return out;
  })();
  const bestUnder = (ok) => partitions.filter(ok).reduce((m, c) => Math.max(m, modularity(active, edges, c)), -Infinity);
  const q0 = bestUnder(() => true);
  const optimalRef = partitions.filter((c) => Math.abs(modularity(active, edges, c) - q0) < 1e-12);
  let teams = [];
  await rec.run({
    analysis: "C3 exact modularity (optN)", params: `cohort-01; n=${active.length}; m=${edges.length}`, options: ["--opt-mode=optN"], timeoutMs: 300_000,
    program: `${bc.facts}\n${mf.facts}\n${buildMaximumModularityProgram({})}\n`,
    check: (run) => {
      const parts = new Map(run.optimalWitnesses.map((w) => { const c = new Map(atoms(w, "community").map(([v, k]) => [bc.reverseIndex[Number(v)], k])); return [JSON.stringify([...c].sort()), c]; }));
      teams = [...parts.values()];
      const q = modularity(active, edges, teams[0]);
      return { asp: `Q=${q.toFixed(4)}, ${teams.length} optimal partition(s)`, method: "enumeration of all set partitions", reference: `Q=${q0.toFixed(4)}, ${optimalRef.length} optimal partition(s)`, agree: run.optimumProven && run.complete && Math.abs(q - q0) < 1e-9 && teams.length === optimalRef.length };
    }
  });
  const show = (c) => [...new Set(c.values())].map((k) => `{${[...c].filter(([, x]) => x === k).map(([id]) => id.replace("person-", "")).join(",")}}`).join(" ");
  step("C", 3, `How should the ${active.length} active persons of cohort-01 be split into teams (maximum modularity)?`, `${teams.length} optimal partition(s), Q=${q0.toFixed(4)}: ${show(teams[0])}`);

  // C4 pair probes: is a pair always / sometimes / never together?
  const [p, q] = [active[0], active[active.length - 1]];
  const pair = [idx(p), idx(q)].sort((x, y) => x - y);
  // a second pair whose co-membership differs between the optimal partitions, if any
  const unstable = (() => { for (const u of active) for (const v of active) if (u < v && new Set(optimalRef.map((c) => c.get(u) === c.get(v))).size === 2) return [u, v]; return null; })();
  const probeStatus = async (u, v) => {
    const pr = buildCommunityPairMembershipPrograms({}, [idx(u), idx(v)].sort((x, y) => x - y));
    const val = {};
    for (const kind of ["together", "separate"]) {
      const ref = bestUnder((c) => (kind === "together") === (c.get(u) === c.get(v)));
      await rec.run({
        analysis: `C4 pair probe (${kind})`, params: `${u}~${v}`, options: ["--opt-mode=opt"], timeoutMs: 300_000,
        program: `${bc.facts}
${mf.facts}
${pr[kind]}
`,
        check: (run) => { const w = run.optimalWitnesses.at(-1); const c = new Map(atoms(w, "community").map(([x, k]) => [bc.reverseIndex[Number(x)], k])); val[kind] = modularity(active, edges, c); return { asp: `Q=${val[kind].toFixed(4)}`, method: "partition enumeration", reference: `Q=${ref.toFixed(4)}`, agree: run.optimumProven && Math.abs(val[kind] - ref) < 1e-9 }; }
      });
    }
    const st = Math.abs(val.together - q0) > 1e-9 ? "never together" : Math.abs(val.separate - q0) > 1e-9 ? "always together" : "together in some optima only";
    return `${u}~${v}: ${st} (best Q together ${val.together.toFixed(4)}, separate ${val.separate.toFixed(4)})`;
  };
  const probeLines = [await probeStatus(p, q)];
  if (unstable) probeLines.push(await probeStatus(...unstable));
  step("C", 4, "Which pairs share a team in all, some or none of the optimal partitions (three optimization calls per pair)?", probeLines.join("; ") + `; the two optima: ${teams.map(show).join(" | ")}`);

  // C5 the price of a constraint
  const ml = { mustLinkPairs: [pair] };
  const qml = bestUnder((c) => c.get(p) === c.get(q));
  let qmlAsp = null;
  await rec.run({
    analysis: "C5 must-link constraint", params: `${p}~${q}`, options: ["--opt-mode=opt"], timeoutMs: 300_000,
    program: `${bc.facts}\n${mf.facts}\n${buildMaximumModularityProgram(ml)}\n`,
    check: (run) => { const w = run.optimalWitnesses.at(-1); const c = new Map(atoms(w, "community").map(([v, k]) => [bc.reverseIndex[Number(v)], k])); qmlAsp = modularity(active, edges, c); return { asp: `Q=${qmlAsp.toFixed(4)}; ${show(c)}`, method: "partition enumeration", reference: `Q=${qml.toFixed(4)}`, agree: run.optimumProven && Math.abs(qmlAsp - qml) < 1e-9 }; }
  });
  step("C", 5, `Policy: ${p} and ${q} must work together. What does it cost?`, `Q drops from ${q0.toFixed(4)} to ${qmlAsp?.toFixed(4)}`);

  // C6 infeasible constraints: diagnosis by cheapest relaxation
  const [a1, a2] = [active[1], active[2]];
  const cs = {
    mustLinkPairs: [pair, [idx(q), idx(a1)].sort((x, y) => x - y)],
    cannotLinkPairs: [[idx(p), idx(a1)].sort((x, y) => x - y)],
    minCount: 3, maxCount: 3,
    diagnosisCosts: { mustLink: 2, cannotLink: 1, minimumCommunityCount: 3, maximumCommunityCount: 3 }
  };
  const relax = buildCommunityConstraintRelaxationProgram(cs);
  const described = relax.constraints.map((c) => ({ id: c.id, kind: c.kind, cost: c.relaxationCost }));
  // reference: cheapest subset of constraints to drop so that a partition satisfies the rest
  const sat = (c, dropped) => described.every((d) => {
    if (dropped.has(d.id)) return true;
    const con = relax.constraints.find((x) => x.id === d.id);
    const k = new Set(c.values()).size;
    const nodeOf = (i) => bc.reverseIndex[i];
    if (d.kind === "mustLink") return c.get(nodeOf(con.pair[0])) === c.get(nodeOf(con.pair[1]));
    if (d.kind === "cannotLink") return c.get(nodeOf(con.pair[0])) !== c.get(nodeOf(con.pair[1]));
    if (d.kind === "minimumCommunityCount") return k >= con.count;
    if (d.kind === "maximumCommunityCount") return k <= con.count;
    return true;
  });
  let refCost = Infinity;
  for (let mask = 0; mask < 1 << described.length; mask += 1) {
    const dropped = new Set(described.filter((_, i) => mask & (1 << i)).map((d) => d.id));
    const cost = described.filter((d) => dropped.has(d.id)).reduce((s, d) => s + d.cost, 0);
    if (cost < refCost && partitions.some((c) => sat(c, dropped))) refCost = cost;
  }
  const qIn = bestUnder((c) => sat(c, new Set()));
  let relaxed = [];
  await rec.run({
    analysis: "C6 constraint relaxation diagnosis", params: `${described.length} constraints`, options: ["--opt-mode=optN"], timeoutMs: 300_000,
    program: `${bc.facts}\n${mf.facts}\n${relax.program}\n`,
    check: (run) => {
      const sets = new Set(run.optimalWitnesses.map((w) => atoms(w, "relax_constraint").map(([id]) => { const d = described.find((x) => String(x.id) === String(id)); return `${d.kind}#${d.id}`; }).sort().join(" + ")));
      relaxed = [...sets];
      return { asp: `cost ${run.costs?.[0]}; ${relaxed.join(" | ")}`, method: "exhaustive constraint subsets + partition enumeration", reference: `cost ${refCost}; jointly feasible: ${qIn > -Infinity}`, agree: run.optimumProven && run.costs?.[0] === refCost && qIn === -Infinity };
    }
  });
  step("C", 6, `Constraints: ${p}~${q} and ${q}~${a1} must link, ${p}~${a1} cannot link, exactly 3 teams. Why is there no partition?`, `the must-links force ${p} and ${a1} together, against the cannot-link; cheapest relaxation (cost ${refCost}): ${relaxed.join(" or ")}`);
}

rec.save(OUT);
await shutdownSolver();
