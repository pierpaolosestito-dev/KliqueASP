/**
 * Case study 6 — the synthetic showcase KG shipped with the system
 * (162 nodes: persons/units/projects; 745 typed, timed, signed, weighted,
 * provenance-annotated records). It exercises the analyses that real datasets
 * cannot: integrity + repair, counterfactuals, provenance scenarios, constrained
 * communities, weighted separators.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { normalizeGraphData, buildCliqueProgram } from "../../src/lib/kliqueasp/graph/graphModel.ts";
import { buildGraphIntegrityProgram, parseIntegrityViolations, buildMinimumIntegrityRepairProgram, parseIntegrityRepairProposal } from "../../src/lib/kliqueasp/graph/integrityTask.ts";
import { buildTypedMotifCountProgram, buildTypedMotifCompletionCounterfactualProgram } from "../../src/lib/kliqueasp/graph/motifTask.ts";
import { prepareSignedTriads, buildSignedTriadProgram, parseSignedTriadResults, summarizeSignedTriads } from "../../src/lib/kliqueasp/graph/signedTriadTask.ts";
import { buildContextualCliqueProgram } from "../../src/lib/kliqueasp/graph/contextualCliqueTask.ts";
import {
  buildKPlexCompletionCounterfactualProgram, buildKCoreCompletionCounterfactualProgram, buildTypedPathCompletionCounterfactualProgram,
  buildPathEdgeFacts, buildMinimumCostNodeSeparatorProgram, buildMinimumCostEdgeSeparatorProgram, buildMinimumEdgeSeparatorFacts,
  buildModularityFacts, buildMaximumModularityProgram
} from "../../src/lib/kliqueasp/graph/structuralTasks.ts";
import { minimumCostNodeSeparatorByDinic } from "../../scripts/lib/weighted-node-separator-reference.mjs";
import { minimumCostEdgeSeparatorByDinic } from "../../scripts/lib/weighted-edge-separator-reference.mjs";
import {
  undirectedAdjacency, countMotifMatches, signedTriads, maximumCliques, isSPlex, typedSimplePathCount, minimumCostSubset,
  modularity, connectedComponents, setKey, mulberry32
} from "../lib/references.mjs";
import { atoms, shutdownSolver } from "../lib/solver.mjs";
import { ROOT, RESULTS, Recorder, facts, project, sample } from "../lib/common.mjs";
import { cliqueChecks, kcoreChecks, kplexChecks, componentChecks, dominatingChecks } from "../lib/battery.mjs";

const base = path.join(ROOT, "src/lib/kliqueasp/data/examples");
const data = JSON.parse(readFileSync(path.join(base, "synthetic-graph.json"), "utf8"));
const config = JSON.parse(readFileSync(path.join(base, "synthetic-graph.config.json"), "utf8"));
const graph = normalizeGraphData(data, config);
const bundle = facts(graph);
const rec = new Recorder("synthetic-showcase");
const rng = mulberry32(162);
const typeOf = new Map(graph.nodes.map((n) => [n.id, n.analysis?.type]));
const persons = graph.nodes.filter((n) => typeOf.get(n.id) === "person").map((n) => n.id);
const records = graph.links.map((l) => ({ id: l.sourceId, source: l.source, target: l.target, type: l.analysis?.type, from: l.analysis?.validity?.from ?? null, to: l.analysis?.validity?.to ?? null, attributes: l.analysis?.attributes ?? {}, provenance: l.analysis?.provenance ?? [] }));
const nodesRef = graph.nodes.map((n) => ({ id: n.id, type: typeOf.get(n.id), attributes: n.analysis?.attributes ?? {} }));
const normalize = (raw) => normalizeGraphData(raw, config);

// ------------------------------------------------------------------ 1. integrity
async function diagnose(raw, label, expectedSubjects, baseline = new Set()) {
  const g = normalize(raw);
  const b = facts(g, undefined, { includeRawTemporalValues: true });
  let found = [];
  await rec.run({
    analysis: "integrity", variant: "diagnosis (all violations, one answer set)", params: label, timeoutMs: 300_000,
    program: `${b.facts}\n${buildGraphIntegrityProgram(config.graphIntegrity, g.direction)}\n`,
    check: (run) => {
      found = parseIntegrityViolations(run.raw.Call?.[0]?.Witnesses, b.reverseSourceIndex, b.reverseEdgeIndex, b.temporalEncoding.decode);
      const subjects = new Set(found.map((v) => v.subjectId));
      const fresh = [...subjects].filter((s) => !baseline.has(s));
      // an expected fault is a subject id or a list of alternatives (e.g. either node of a duplicated key)
      const alternatives = expectedSubjects.map((e) => [].concat(e));
      const recall = alternatives.filter((alts) => alts.some((s) => subjects.has(s))).length;
      const precision = fresh.filter((s) => alternatives.some((alts) => alts.includes(s))).length;
      for (const v of found) rec.detail("integrity_violations", { scenario: label, kind: v.kind, subject: v.subjectId, attribute: v.attribute ?? "" });
      return { asp: `${found.length} violations on ${subjects.size} subjects; kinds {${[...new Set(found.map((v) => v.kind))].join(",")}}`, method: "fault injection ground truth", reference: `${expectedSubjects.length} injected subjects; recall ${recall}/${expectedSubjects.length}; precision ${precision}/${fresh.length}`, agree: run.complete && recall === expectedSubjects.length && precision === fresh.length };
    }
  });
  return { g, b, found };
}
const subsetIds = new Set([...Array.from({ length: 12 }, (_, i) => `person-${String(i + 1).padStart(3, "0")}`), "unit-01", "project-01"]);
const subset = { nodes: data.nodes.filter((n) => subsetIds.has(n.id)), edges: data.edges.filter((e) => subsetIds.has(e.source) && subsetIds.has(e.target)) };
const documented = ["synthetic-membership-mismatch", "person-001"];
const sub = await diagnose(subset, "documented 14-node slice", documented);
const full = await diagnose(data, "full graph (baseline)", documented);
const baseline = new Set(full.found.map((v) => v.subjectId));
// inject one fault of every constraint family on the full graph
const clone = JSON.parse(JSON.stringify(data));
const P = (i) => clone.nodes.find((n) => n.id === `person-${String(i).padStart(3, "0")}`);
const injected = [];
P(20).careerStage = "postdoc"; injected.push("person-020");                    // node attribute domain
delete P(21).registryCode; injected.push("person-021");                        // required node attribute
P(22).registryCode = P(23).registryCode; injected.push(["person-022", "person-023"]); // uniqueness
const e1 = clone.edges.find((e) => e.type === "collaboration" && !documented.includes(e.id));
e1.type = "friendship"; injected.push(e1.id);                                  // allowed edge type
const e2 = clone.edges.find((e) => e.type === "mentoring" && e.id !== e1.id);
delete e2.validTo; injected.push(e2.id);                                        // required interval
const e3 = clone.edges.find((e) => e.type === "social-tie" && e.id !== e1.id && e.id !== e2.id);
delete e3.channel; injected.push(e3.id);                                       // required edge attribute
const e4 = clone.edges.find((e) => e.type === "social-tie" && ![e1.id, e2.id, e3.id].includes(e.id));
e4.polarity = 0; injected.push(e4.id);                                         // edge attribute domain
const memberOf = clone.edges.filter((e) => e.type === "member-of" && e.source === "person-030");
const units = clone.nodes.filter((n) => n.type === "unit").map((n) => n.id).filter((u) => !memberOf.some((e) => e.target === u));
for (let i = memberOf.length; i < 3; i += 1) clone.edges.push({ ...memberOf[0], id: `injected-member-of-${i}`, target: units[i] });
injected.push("person-030");                                                   // cardinality max 2
const injectedAll = [...documented, ...injected];
await diagnose(clone, "full graph + 8 injected faults", injectedAll.filter((s) => Array.isArray(s) || !baseline.has(s)), baseline);

// minimum-cost repair on the documented slice vs exhaustive subset search over the suggestions
{
  const g = sub.g, b = sub.b;
  const repair = buildMinimumIntegrityRepairProgram(config.graphIntegrity, g.direction, b.reverseEdgeIndex, b.indexByNodeId, b.reverseSourceIndex,
    new Set(Object.keys(config.graphMapping.node.attributes)), new Set(Object.keys(config.graphMapping.edge.attributes)), b.temporalEncoding);
  const sugg = config.graphIntegrity.repairSuggestions;
  const options = [
    ...(sugg.nodeAttributeReplacements ?? []).map((r) => ({ cost: r.cost, apply: (raw) => { const n = raw.nodes.find((x) => x.id === r.nodeId); if (n && n[r.attribute] === r.expectedValue) n[r.attribute] = r.value; } })),
    ...(sugg.edgeTypeReplacements ?? []).map((r) => ({ cost: r.cost, apply: (raw) => { const e = raw.edges.find((x) => x.id === r.edgeId); if (e && e.type === r.expectedType) e.type = r.newType; } }))
  ];
  // exhaustive: each subset is applied and re-diagnosed with the ASP checker
  let bestCost = Infinity;
  for (let mask = 0; mask < 1 << options.length; mask += 1) {
    const raw = JSON.parse(JSON.stringify(subset));
    let cost = 0;
    options.forEach((o, i) => { if (mask & (1 << i)) { o.apply(raw); cost += o.cost; } });
    const gg = normalize(raw);
    const bb = facts(gg, undefined, { includeRawTemporalValues: true });
    const { solve } = await import("../lib/solver.mjs");
    const r = await solve(`${bb.facts}\n${buildGraphIntegrityProgram(config.graphIntegrity, gg.direction)}\n`, []);
    const v = parseIntegrityViolations(r.raw.Call?.[0]?.Witnesses, bb.reverseSourceIndex, bb.reverseEdgeIndex, bb.temporalEncoding.decode);
    if (v.length === 0) bestCost = Math.min(bestCost, cost);
  }
  await rec.run({
    analysis: "integrity-repair", variant: "minimum-cost repair (#minimize)", params: "documented slice", options: ["--opt-mode=opt"], timeoutMs: 300_000,
    program: `${b.facts}\n${repair.program}\n`,
    check: (run) => {
      const proposal = parseIntegrityRepairProposal(run.raw.Call?.[0]?.Witnesses, b.reverseEdgeIndex, repair.costByEdgeId, repair.attributeCandidateById, repair.edgeAttributeCandidateById,
        repair.nodeAttributeReplacementById, repair.edgeAttributeReplacementById, repair.nodeTypeReplacementById, repair.edgeTypeReplacementById, repair.edgeIntervalReplacementById);
      const cost = proposal?.totalCost ?? run.costs?.[0];
      return { asp: `cost ${cost}; ${JSON.stringify(proposal ? Object.fromEntries(Object.entries(proposal).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length])) : {})}`, method: "2^k suggestion subsets, each re-diagnosed", reference: `cost ${bestCost}`, agree: run.optimumProven && cost === bestCost };
    }
  });
}

// ------------------------------------------------------------------ 2. typed / temporal motifs
for (const template of config.graphAnalysis.motifs) {
  const ref = countMotifMatches(template, nodesRef, records, "undirected");
  await rec.run({
    analysis: "typed-motif", variant: `#count (${template.temporal?.semantics ?? "static"})`, params: template.id, timeoutMs: 300_000,
    program: `${bundle.facts}\n${buildTypedMotifCountProgram(template, "undirected", "", { temporalEncoding: bundle.temporalEncoding }).program}\n`,
    check: (run) => { const c = Number(atoms(run.witnesses[0], "motif_count")[0]?.[0]); return { asp: `${c}`, method: "backtracking matcher (attributes, intervals)", reference: `${ref}`, agree: c === ref }; }
  });
}

// ------------------------------------------------------------------ 3. signed triads per cohort
const groupsOf = (n) => n.analysis?.groups ?? [];
for (const cohort of ["cohort-01", "cohort-02", ""]) {
  const prep = prepareSignedTriads(config.graphAnalysis.signedTriads, graph.schemaVersion, graph.direction, graph.nodes, graph.links,
    new Set(Object.keys(config.graphMapping.edge.attributes)), undefined, cohort, true);
  const inCohort = new Set(graph.nodes.filter((n) => !cohort || groupsOf(n).includes(cohort)).map((n) => n.id));
  const signs = new Map();
  for (const r of records) {
    if (!config.graphAnalysis.signedTriads.edgeTypes.includes(r.type) || !inCohort.has(r.source) || !inCohort.has(r.target) || r.source === r.target) continue;
    const p = r.attributes.polarity === 1 ? "positive" : r.attributes.polarity === -1 ? "negative" : null;
    if (!p) continue;
    const key = [r.source, r.target].sort().join("\u0000");
    if (!signs.has(key)) signs.set(key, new Set());
    signs.get(key).add(p);
  }
  const dyads = [...signs].filter(([, s]) => s.size === 1).map(([k, s]) => { const [u, v] = k.split("\u0000"); return { u, v, polarity: [...s][0] }; });
  const ref = signedTriads(dyads);
  await rec.run({
    analysis: "signed-triads", variant: "stable dyad polarity", params: `group=${cohort || "ALL"}; ambiguous dyads=${[...signs.values()].filter((s) => s.size > 1).length}`,
    program: `${bundle.facts}\n${buildSignedTriadProgram(prep)}\n`,
    check: (run) => {
      const s = summarizeSignedTriads(parseSignedTriadResults(run.raw.Call?.[0]?.Witnesses, bundle.reverseIndex, prep.dyads));
      return { asp: `${s.balancedTriadCount} balanced / ${s.unbalancedTriadCount} unbalanced`, method: "triangle listing, mixed-sign dyads excluded", reference: `${ref.balanced} / ${ref.unbalanced}`, agree: s.balancedTriadCount === ref.balanced && s.unbalancedTriadCount === ref.unbalanced };
    }
  });
}

// ------------------------------------------------------------------ 4. contextual clique (persons sharing a unit)
{
  const task = config.graphAnalysis.contextualClique;
  const ctx = new Map(persons.map((p) => [p, new Set()]));
  for (const r of records) {
    if (!task.edgeTypes.includes(r.type)) continue;
    for (const [a, b] of [[r.source, r.target], [r.target, r.source]]) if (ctx.has(a) && task.contextNodeTypes.includes(typeOf.get(b))) ctx.get(a).add(b);
  }
  const co = new Map(persons.map((p) => [p, new Set()]));
  for (const a of persons) for (const b of persons) if (a !== b && [...ctx.get(a)].some((u) => ctx.get(b).has(u))) co.get(a).add(b);
  const ref = maximumCliques(co, persons);
  await rec.run({
    analysis: "contextual-clique", variant: "optN", params: "person/unit/member-of", options: ["--opt-mode=optN"], timeoutMs: 300_000,
    program: `${bundle.facts}\n${buildContextualCliqueProgram(task, "undirected")}\n`,
    check: (run) => {
      const sets = run.optimalWitnesses.map((w) => atoms(w, "in").map(([i]) => bundle.reverseIndex[Number(i)]));
      const size = Math.max(0, ...sets.map((s) => s.length));
      const distinct = new Set(sets.map(setKey)).size;
      return { asp: `size ${size}, ${distinct} optima`, method: "one-mode projection + Bron–Kerbosch", reference: `size ${ref.size}, ${ref.cliques.length} optima`, agree: run.optimumProven && run.complete && size === ref.size && distinct === ref.cliques.length };
    }
  });
}

// ------------------------------------------------------------------ 5. counterfactual edge additions (min cost) vs exhaustive search
const personGraph = project(graph, (n) => typeOf.get(n.id) === "person");
const pAdj = undirectedAdjacency(persons, personGraph.links);
// candidate ids become edge_record/1 ids in the completion encodings: they must not collide with real records
let recordIndex = 100_001;
const makeCandidates = (pairs) => pairs.map(([u, v]) => ({ id: `cand-${recordIndex}`, sourceNodeId: u, targetNodeId: v, sourceNode: bundle.indexByNodeId.get(u), targetNode: bundle.indexByNodeId.get(v), edgeType: "social-tie", cost: 1 + Math.floor(rng() * 5), recordIndex: recordIndex++ }));
for (let trial = 0; trial < 6; trial += 1) {
  // cohort around a seed person: seed + some neighbours + some 2-hop persons
  const seed = sample(persons, 1, rng)[0];
  const near = [...pAdj.get(seed)].slice(0, 4);
  const far = sample(persons.filter((p) => p !== seed && !near.includes(p)), 2, rng);
  const cohort = [seed, ...near, ...far];
  const missing = [];
  for (let i = 0; i < cohort.length; i += 1) for (let j = i + 1; j < cohort.length; j += 1) if (!pAdj.get(cohort[i]).has(cohort[j])) missing.push([cohort[i], cohort[j]]);
  const cands = makeCandidates(missing.slice(0, 18));
  const idx = cohort.map((c) => bundle.indexByNodeId.get(c));
  const withAdded = (chosen) => { const a = new Map(cohort.map((c) => [c, new Set([...pAdj.get(c)].filter((x) => cohort.includes(x)))])); for (const c of chosen) { a.get(c.sourceNodeId).add(c.targetNodeId); a.get(c.targetNodeId).add(c.sourceNodeId); } return a; };
  for (const s of [2, 3]) {
    const ref = minimumCostSubset(cands, (chosen) => isSPlex(withAdded(chosen), cohort, s));
    await rec.run({
      analysis: "counterfactual-kplex", variant: "min-cost edge additions", params: `cohort=${cohort.length}; s=${s}; candidates=${cands.length}`, options: ["--opt-mode=opt"], timeoutMs: 120_000,
      program: `${bundle.facts}\n${buildKPlexCompletionCounterfactualProgram(s, idx, cands).program}\n`,
      check: (run) => ({ asp: run.status === "UNSATISFIABLE" ? "infeasible" : `cost ${run.costs?.[0] ?? 0}`, method: "exhaustive 2^n subsets", reference: ref ? `cost ${ref.cost}` : "infeasible", agree: ref ? run.optimumProven && (run.costs?.[0] ?? 0) === ref.cost : run.status === "UNSATISFIABLE" })
    });
  }
  for (const k of [2, 3]) {
    const ref = minimumCostSubset(cands, (chosen) => { const a = withAdded(chosen); return cohort.every((c) => a.get(c).size >= k); });
    await rec.run({
      analysis: "counterfactual-kcore", variant: "min-cost edge additions", params: `cohort=${cohort.length}; k=${k}; candidates=${cands.length}`, options: ["--opt-mode=opt"], timeoutMs: 120_000,
      program: `${bundle.facts}\n${buildKCoreCompletionCounterfactualProgram(k, idx, cands).program}\n`,
      check: (run) => ({ asp: run.status === "UNSATISFIABLE" ? "infeasible" : `cost ${run.costs?.[0] ?? 0}`, method: "exhaustive 2^n subsets", reference: ref ? `cost ${ref.cost}` : "infeasible", agree: ref ? run.optimumProven && (run.costs?.[0] ?? 0) === ref.cost : run.status === "UNSATISFIABLE" })
    });
  }
}
// typed-path completion: social-tie, mentoring, social-tie between far persons
{
  const pathFacts = buildPathEdgeFacts(graph.links, bundle.indexByNodeId);
  const seq = ["social-tie", "mentoring", "social-tie"];
  for (let trial = 0; trial < 6; trial += 1) {
    const [s, t] = sample(persons, 2, rng);
    const pool = sample(persons.filter((p) => p !== s && p !== t), 5, rng);
    const pairs = [[s, pool[0]], [pool[0], pool[1]], [pool[1], t], [s, pool[2]], [pool[2], pool[3]], [pool[3], t], [pool[4], t], [s, pool[4]]];
    const cands = pairs.map(([u, v], i) => ({ ...makeCandidates([[u, v]])[0], edgeType: seq[i % 3] }));
    const ref = minimumCostSubset(cands, (chosen) => typedSimplePathCount([...records, ...chosen.map((c) => ({ source: c.sourceNodeId, target: c.targetNodeId, type: c.edgeType }))], s, t, seq, "undirected", 1) > 0);
    await rec.run({
      analysis: "counterfactual-typed-path", variant: "min-cost edge additions", params: `${s}->${t}; ${seq.join(">")}; candidates=${cands.length}`, options: ["--opt-mode=opt"], timeoutMs: 120_000,
      program: `${bundle.facts}\n${pathFacts.facts}\n${buildTypedPathCompletionCounterfactualProgram({ startNode: bundle.indexByNodeId.get(s), goalNode: bundle.indexByNodeId.get(t), edgeTypeSequence: seq, direction: "undirected" }, cands).program}\n`,
      check: (run) => ({ asp: run.status === "UNSATISFIABLE" ? "infeasible" : `cost ${run.costs?.[0] ?? 0}`, method: "exhaustive subsets + typed DFS", reference: ref ? `cost ${ref.cost}` : "infeasible", agree: ref ? run.optimumProven && (run.costs?.[0] ?? 0) === ref.cost : run.status === "UNSATISFIABLE" })
    });
  }
}
// motif completion: mentoring pair senior -> early for a specific pair of roles
{
  const template = config.graphAnalysis.motifs[0];
  const senior = graph.nodes.filter((n) => n.analysis?.attributes?.careerStage === "senior").map((n) => n.id);
  const early = graph.nodes.filter((n) => n.analysis?.attributes?.careerStage === "early").map((n) => n.id);
  const code = (id) => graph.nodes.find((n) => n.id === id).analysis.attributes.registryCode;
  // pin BOTH roles to a (mentor, mentee) pair with no mentoring record between them, so completion is required
  const restrictTo = (m, e) => ({ ...template, id: `mentoring-${m}-${e}`, roles: {
    mentor: { ...template.roles.mentor, attributes: { ...template.roles.mentor.attributes, registryCode: code(m) } },
    mentee: { ...template.roles.mentee, attributes: { ...template.roles.mentee.attributes, registryCode: code(e) } } } });
  const pairs = [];
  for (const m of senior) for (const e of early) if (countMotifMatches(restrictTo(m, e), nodesRef, records, "undirected") === 0) pairs.push([m, e]);
  rec.detail("motif_completion_setup", { seniors: senior.length, earlies: early.length, unmatched_pairs: pairs.length });
  for (const [m, e] of sample(pairs, 6, rng)) {
    const restricted = restrictTo(m, e);
    const others = sample(early.filter((x) => x !== e), 2, rng);
    const cands = [
      { ...makeCandidates([[m, e]])[0], edgeType: "mentoring", attributes: { polarity: 1 } },            // the real completion
      { ...makeCandidates([[m, e]])[0], edgeType: "mentoring", attributes: { polarity: -1 }, cost: 1 },  // cheap decoy: wrong polarity
      { ...makeCandidates([[m, e]])[0], edgeType: "social-tie", attributes: { polarity: 1 }, cost: 1 },  // cheap decoy: wrong type
      ...others.map((o) => ({ ...makeCandidates([[m, o]])[0], edgeType: "mentoring", attributes: { polarity: 1 }, cost: 1 })) // irrelevant mentee
    ];
    const ref = minimumCostSubset(cands, (chosen) => countMotifMatches(restricted, nodesRef, [...records, ...chosen.map((c) => ({ source: c.sourceNodeId, target: c.targetNodeId, type: c.edgeType, attributes: c.attributes }))], "undirected") > 0);
    await rec.run({
      analysis: "counterfactual-motif", variant: "min-cost motif completion", params: `${m} -> ${e}; candidates=${cands.length} (3 decoys)`, options: ["--opt-mode=opt"], timeoutMs: 120_000,
      program: `${bundle.facts}
${buildTypedMotifCompletionCounterfactualProgram(restricted, "undirected", "", cands, bundle.temporalEncoding).program}
`,
      check: (run) => {
        const added = atoms(run.optimalWitnesses.at(-1), "cf_add_edge").map(([i]) => Number(i));
        const chosen = cands.filter((c) => added.includes(c.recordIndex)).map((c) => `${c.edgeType}/${c.attributes.polarity}`);
        return { asp: run.status === "UNSATISFIABLE" ? "infeasible" : `cost ${run.costs?.[0] ?? 0}; added [${chosen.join(", ")}]`, method: "exhaustive subsets + matcher", reference: ref ? `cost ${ref.cost}` : "infeasible", agree: ref ? run.optimumProven && (run.costs?.[0] ?? 0) === ref.cost : run.status === "UNSATISFIABLE" };
      }
    });
  }
}

// ------------------------------------------------------------------ 6. provenance scenarios: brave / cautious maximum-clique membership
for (const scenario of config.graphAnalysis.provenanceScenarios.scenarios) {
  const keep = new Set(scenario.sources);
  const g = { ...personGraph, links: personGraph.links.filter((l) => [].concat(l.analysis?.provenance ?? []).some((p) => keep.has(p))) };
  const b = facts(g);
  const adj = undirectedAdjacency(persons, g.links);
  const ref = maximumCliques(adj, persons);
  const brave = new Set(ref.cliques.flat()), cautious = new Set(ref.cliques[0].filter((v) => ref.cliques.every((c) => c.includes(v))));
  const sizeCut = `:- #count { V : in(V) } != ${ref.size}.`;
  for (const [mode, expected] of [["brave", brave], ["cautious", cautious]]) {
    await rec.run({
      analysis: "provenance-scenario", variant: `${mode} consequences of maximum cliques`, params: `${scenario.id}; records=${g.links.length}`, options: [`--enum-mode=${mode}`, "--opt-mode=ignore"], timeoutMs: 120_000,
      program: `${b.facts}\n${buildCliqueProgram("maximum", "")}\n${sizeCut}\n`,
      check: (run) => {
        const got = new Set(atoms(run.witnesses.at(-1), "in").map(([i]) => b.reverseIndex[Number(i)]));
        return { asp: `${got.size} nodes`, method: `${mode === "brave" ? "union" : "intersection"} of all Bron–Kerbosch maximum cliques (omega=${ref.size}, ${ref.cliques.length} optima)`, reference: `${expected.size} nodes`, agree: setKey([...got]) === setKey([...expected]) };
      }
    });
  }
  rec.detail("provenance_scenarios", { scenario: scenario.id, records: g.links.length, omega: ref.size, maximum_cliques: ref.cliques.length, brave_nodes: brave.size, cautious_nodes: cautious.size });
}

// ------------------------------------------------------------------ 7. constrained communities on a small cohort vs brute force
{
  const cohortIds = persons.filter((p) => graph.nodes.find((n) => n.id === p).analysis.groups?.includes("cohort-01")).slice(0, 10);
  const g = project(graph, (n) => cohortIds.includes(n.id));
  const simpleEdges = [...new Map(g.links.map((l) => [[l.source, l.target].sort().join("|"), { source: l.source, target: l.target }])).values()];
  const g1 = { ...g, links: g.links.filter((l, i, arr) => arr.findIndex((x) => [x.source, x.target].sort().join("|") === [l.source, l.target].sort().join("|")) === i) };
  const b = facts(g1);
  const active = cohortIds.filter((id) => simpleEdges.some((e) => e.source === id || e.target === id));
  const mf = buildModularityFacts(active.map((id) => b.indexByNodeId.get(id)), simpleEdges.map((e) => ({ source: b.indexByNodeId.get(e.source), target: b.indexByNodeId.get(e.target) })));
  const constraintSets = [
    { label: "unconstrained", opts: {}, ok: () => true },
    { label: `must-link ${active[0]}~${active[active.length - 1]}`, opts: { mustLinkPairs: [[b.indexByNodeId.get(active[0]), b.indexByNodeId.get(active[active.length - 1])].sort((x, y) => x - y)] }, ok: (c) => c.get(active[0]) === c.get(active[active.length - 1]) },
    { label: `cannot-link ${active[0]}~${active[1]}`, opts: { cannotLinkPairs: [[b.indexByNodeId.get(active[0]), b.indexByNodeId.get(active[1])].sort((x, y) => x - y)] }, ok: (c) => c.get(active[0]) !== c.get(active[1]) },
    { label: "exactly 2 communities", opts: { minCount: 2, maxCount: 2 }, ok: (c) => new Set(c.values()).size === 2 },
    { label: "at least 4 communities", opts: { minCount: 4 }, ok: (c) => new Set(c.values()).size >= 4 }
  ];
  // brute force over restricted growth strings
  const bestUnder = (ok) => {
    let best = -Infinity;
    const labels = new Array(active.length).fill(0);
    const go = (i, max) => {
      if (i === active.length) {
        const c = new Map(active.map((id, j) => [id, labels[j]]));
        if (!ok(c)) return;
        best = Math.max(best, modularity(active, simpleEdges, c));
        return;
      }
      for (let l = 0; l <= max + 1; l += 1) { labels[i] = l; go(i + 1, Math.max(max, l)); }
    };
    labels[0] = 0; go(1, 0);
    return best;
  };
  for (const cs of constraintSets) {
    const ref = bestUnder(cs.ok);
    await rec.run({
      analysis: "constrained-communities", variant: cs.label, params: `cohort-01 slice n=${active.length}, m=${simpleEdges.length}`, options: ["--opt-mode=opt"], timeoutMs: 300_000,
      program: `${b.facts}\n${mf.facts}\n${buildMaximumModularityProgram(cs.opts)}\n`,
      check: (run) => {
        const w = run.optimalWitnesses.at(-1);
        if (!w) return { asp: run.status, method: "Bell-number brute force", reference: ref === -Infinity ? "infeasible" : `Q=${ref.toFixed(6)}`, agree: ref === -Infinity && run.status === "UNSATISFIABLE" };
        const c = new Map(atoms(w, "community").map(([v, k]) => [b.reverseIndex[Number(v)], k]));
        const q = modularity(active, simpleEdges, c);
        return { asp: `Q=${q.toFixed(6)}, ${new Set(c.values()).size} communities, constraints hold ${cs.ok(c)}`, method: "Bell-number brute force", reference: `Q=${ref.toFixed(6)}`, agree: run.optimumProven && cs.ok(c) && Math.abs(q - ref) < 1e-9 };
      }
    });
  }
}

// ------------------------------------------------------------------ 8. weighted separators (node removalCost, edge cutCost)
{
  const g = personGraph;
  const b = facts(g);
  const cut = buildMinimumEdgeSeparatorFacts(g.links, b.indexByNodeId);
  const refNodes = persons.map((id) => ({ id }));
  const refEdges = g.links.map((l, i) => ({ id: `r${i}`, source: l.source, target: l.target }));
  const nodeCost = new Map(g.nodes.map((n) => [n.id, n.analysis?.removalCost ?? 1]));
  const edgeCost = new Map(g.links.map((l, i) => [`r${i}`, l.analysis?.removalCost ?? 1]));
  const adj = undirectedAdjacency(persons, g.links);
  const comp = connectedComponents(adj).sort((x, y) => y.length - x.length)[0];
  let done = 0;
  while (done < 10) {
    const [s, t] = sample(comp, 2, rng);
    if (adj.get(s).has(t)) continue;
    done += 1;
    const refN = minimumCostNodeSeparatorByDinic(refNodes, refEdges, nodeCost, s, t);
    await rec.run({
      analysis: "weighted-node-separator", variant: "min removalCost", params: `${s}|${t}`, options: ["--opt-mode=opt"], timeoutMs: 120_000,
      program: `${b.facts}\n${buildMinimumCostNodeSeparatorProgram(b.indexByNodeId.get(s), b.indexByNodeId.get(t))}\n`,
      check: (run) => ({ asp: `cost ${run.costs?.[0]}`, method: "vertex splitting + Dinic", reference: `cost ${refN}`, agree: run.optimumProven && run.costs?.[0] === refN })
    });
    const refE = minimumCostEdgeSeparatorByDinic(refNodes, refEdges, edgeCost, s, t);
    await rec.run({
      analysis: "weighted-edge-separator", variant: "min cutCost over records", params: `${s}|${t}`, options: ["--opt-mode=opt"], timeoutMs: 120_000,
      program: `${b.facts}\n${cut.facts}\n${buildMinimumCostEdgeSeparatorProgram(b.indexByNodeId.get(s), b.indexByNodeId.get(t))}\n`,
      check: (run) => ({ asp: `cost ${run.costs?.[0]}`, method: "Dinic on parallel records", reference: `cost ${refE}`, agree: run.optimumProven && run.costs?.[0] === refE })
    });
  }
}

// ------------------------------------------------------------------ 9. structural battery on the person layer
const pb = facts(personGraph);
await componentChecks(rec, personGraph, pb, { params: "person layer" });
await cliqueChecks(rec, personGraph, pb, { params: "person layer; " });
await kcoreChecks(rec, personGraph, pb, { params: "person layer; " });
await kplexChecks(rec, personGraph, pb, { params: "person layer; ", ss: [1, 2, 3] });
await dominatingChecks(rec, personGraph, pb, { params: "person layer", refBudget: 3e7 });

rec.save(path.join(RESULTS, "case-studies/synthetic-showcase"));
await shutdownSolver();
