/**
 * Scaling evaluation on generated synthetic KGs of growing size.
 * Usage: node --experimental-strip-types evaluation/scaling/run-scaling.mjs [cohorts...]
 * Every task is solved with the system's encoding and checked against an
 * independent reference; ASP metrics (ground size, choices, conflicts, proof
 * status) are recorded per size. Runs that exceed the per-task budget are kept
 * as TIMEOUT rows (best incumbent when available) – they are results, not errors.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { normalizeGraphData } from "../../src/lib/kliqueasp/graph/graphModel.ts";
import { buildGraphIntegrityProgram, parseIntegrityViolations } from "../../src/lib/kliqueasp/graph/integrityTask.ts";
import { buildTypedMotifCountProgram } from "../../src/lib/kliqueasp/graph/motifTask.ts";
import { prepareSignedTriads, buildSignedTriadProgram, parseSignedTriadResults, summarizeSignedTriads } from "../../src/lib/kliqueasp/graph/signedTriadTask.ts";
import { buildContextualCliqueProgram } from "../../src/lib/kliqueasp/graph/contextualCliqueTask.ts";
import { countMotifMatches, signedTriads, maximumCliques, mulberry32, setKey, undirectedAdjacency, coreNumbers } from "../lib/references.mjs";
import { atoms, shutdownSolver, MAX_PROGRAM_BYTES } from "../lib/solver.mjs";
import { ROOT, RESULTS, Recorder, facts, project } from "../lib/common.mjs";
import { writeCsv, ensureDir } from "../lib/csv.mjs";
import { cliqueChecks, kcoreChecks, kplexChecks, componentChecks, pathChecks, separatorChecks, dominatingChecks, modularityChecks } from "../lib/battery.mjs";
import { generateSyntheticKg } from "./generator.mjs";

const OUT = path.join(RESULTS, "scaling");
ensureDir(OUT);
const config = JSON.parse(readFileSync(path.join(ROOT, "src/lib/kliqueasp/data/examples/synthetic-graph.config.json"), "utf8"));
const SIZES = process.argv.slice(2).map(Number).filter(Boolean);
const cohortsList = SIZES.length ? SIZES : [4, 8, 16, 32, 64, 128];
const TIMEOUT = 120_000;
const rec = new Recorder("scaling");
const graphStats = [];

for (const cohorts of cohortsList) {
  const data = generateSyntheticKg({ cohorts, seed: 1000 + cohorts });
  writeFileSync(path.join(OUT, `synthetic-kg-${cohorts}-cohorts.json`), JSON.stringify(data));
  const graph = normalizeGraphData(data, config);
  const persons = graph.nodes.filter((n) => n.analysis?.type === "person").map((n) => n.id);
  const P = persons.length;
  const tag = `persons=${P}; `;
  const before = rec.rows.length;
  const bundle = facts(graph, undefined, { compact: true });
  const personLayer = project(graph, (n) => n.analysis?.type === "person");
  const pb = facts(personLayer, undefined, { compact: true });
  const adj = undirectedAdjacency(persons, personLayer.links);
  const kmax = Math.max(...coreNumbers(adj).values());
  graphStats.push({ cohorts, persons: P, nodes: graph.nodes.length, records: graph.links.length, person_layer_records: personLayer.links.length, person_pairs: [...adj.values()].reduce((a, s) => a + s.size, 0) / 2, degeneracy: kmax, full_fact_bytes: bundle.facts.length, person_fact_bytes: pb.facts.length });
  console.log(`\n=== cohorts=${cohorts} persons=${P} records=${graph.links.length} factBytes=${bundle.facts.length}`);
  const rng = mulberry32(cohorts);

  // structural battery on the person layer (multigraph of social/mentoring/collaboration records)
  await componentChecks(rec, personLayer, pb, { params: tag });
  await cliqueChecks(rec, personLayer, pb, { params: tag, allLimit: 5000, timeoutMs: TIMEOUT });
  await kcoreChecks(rec, personLayer, pb, { params: tag, ks: [kmax - 1, kmax, kmax + 1], timeoutMs: TIMEOUT });
  await kplexChecks(rec, personLayer, pb, { params: tag, ss: [2], timeoutMs: TIMEOUT, refTimeMs: 60_000 });
  await pathChecks(rec, personLayer, pb, rng, { params: tag, count: 3, bound: 8, timeoutMs: TIMEOUT });
  await separatorChecks(rec, personLayer, pb, rng, { params: tag, count: 2, timeoutMs: TIMEOUT });
  await dominatingChecks(rec, personLayer, pb, { params: tag, timeoutMs: TIMEOUT, refBudget: 2e6 });
  if (cohorts === cohortsList[0]) {
    // exact-modularity frontier: growing slices of whole cohorts (separate output)
    const modRec = new Recorder("scaling-modularity");
    for (const k of [1, 2, 3, 4].filter((x) => x <= cohorts)) {
      const keep = new Set(persons.slice(0, 12 * k));
      const slice = project(personLayer, (n) => keep.has(n.id));
      await modularityChecks(modRec, slice, facts(slice, undefined, { compact: true }), { params: `slice persons=${keep.size}; `, encodings: ["community", "connected"], timeoutMs: 300_000 });
    }
    modRec.save(path.join(OUT, "modularity-frontier"));
  }

  // KG-specific tasks on the full typed graph
  const nodesRef = graph.nodes.map((n) => ({ id: n.id, type: n.analysis?.type, attributes: n.analysis?.attributes ?? {} }));
  const records = graph.links.map((l) => ({ source: l.source, target: l.target, type: l.analysis?.type, attributes: l.analysis?.attributes ?? {}, from: l.analysis?.validity?.from ?? null, to: l.analysis?.validity?.to ?? null }));
  for (const template of config.graphAnalysis.motifs) {
    const ref = countMotifMatches(template, nodesRef, records, "undirected");
    await rec.run({
      analysis: "typed-motif", variant: `#count (${template.temporal?.semantics ?? "static"})`, params: `${tag}${template.id}`, timeoutMs: TIMEOUT,
      program: `${bundle.facts}\n${buildTypedMotifCountProgram(template, "undirected", "", { temporalEncoding: bundle.temporalEncoding }).program}\n`,
      check: (run) => { const c = Number(atoms(run.witnesses[0], "motif_count")[0]?.[0]); return { asp: `${c}`, method: "backtracking matcher", reference: `${ref}`, agree: run.status === "TIMEOUT" ? "n/a" : c === ref }; }
    });
  }
  {
    const prep = prepareSignedTriads(config.graphAnalysis.signedTriads, graph.schemaVersion, graph.direction, graph.nodes, graph.links, new Set(Object.keys(config.graphMapping.edge.attributes)), undefined, "", true);
    const signs = new Map();
    for (const r of records) {
      if (!config.graphAnalysis.signedTriads.edgeTypes.includes(r.type) || r.source === r.target) continue;
      const p = r.attributes.polarity === 1 ? "positive" : r.attributes.polarity === -1 ? "negative" : null;
      if (!p) continue;
      const key = [r.source, r.target].sort().join("\u0000");
      if (!signs.has(key)) signs.set(key, new Set());
      signs.get(key).add(p);
    }
    const ref = signedTriads([...signs].filter(([, s]) => s.size === 1).map(([k, s]) => { const [u, v] = k.split("\u0000"); return { u, v, polarity: [...s][0] }; }));
    await rec.run({
      analysis: "signed-triads", variant: "stable dyads", params: tag, timeoutMs: TIMEOUT,
      program: `${bundle.facts}\n${buildSignedTriadProgram(prep)}\n`,
      check: (run) => { const s = summarizeSignedTriads(parseSignedTriadResults(run.raw.Call?.[0]?.Witnesses, bundle.reverseIndex, prep.dyads)); return { asp: `${s.balancedTriadCount}/${s.unbalancedTriadCount}`, method: "triangle listing", reference: `${ref.balanced}/${ref.unbalanced}`, agree: run.status === "TIMEOUT" ? "n/a" : s.balancedTriadCount === ref.balanced && s.unbalancedTriadCount === ref.unbalanced }; }
    });
  }
  {
    const task = config.graphAnalysis.contextualClique;
    const ctx = new Map(persons.map((p) => [p, new Set()]));
    for (const r of records) if (r.type === "member-of") ctx.get(r.source)?.add(r.target);
    const co = new Map(persons.map((p) => [p, new Set()]));
    const byUnit = new Map();
    for (const [p, us] of ctx) for (const u of us) { if (!byUnit.has(u)) byUnit.set(u, []); byUnit.get(u).push(p); }
    for (const members of byUnit.values()) for (const a of members) for (const b of members) if (a !== b) co.get(a).add(b);
    const ref = maximumCliques(co, persons);
    await rec.run({
      analysis: "contextual-clique", variant: "optN", params: tag, options: ["--opt-mode=optN"], timeoutMs: TIMEOUT,
      program: `${bundle.facts}\n${buildContextualCliqueProgram(task, "undirected")}\n`,
      check: (run) => {
        const sets = run.optimalWitnesses.map((w) => atoms(w, "in").map(([i]) => bundle.reverseIndex[Number(i)]));
        const size = Math.max(0, ...sets.map((s) => s.length));
        const distinct = new Set(sets.map(setKey)).size;
        return { asp: `size ${size}, ${distinct} optima`, method: "projection + Bron–Kerbosch", reference: `size ${ref.size}, ${ref.cliques.length} optima`, agree: run.optimumProven && run.complete ? size === ref.size && distinct === ref.cliques.length : "n/a" };
      }
    });
  }
  {
    // integrity under fault injection: one fault of each family at random positions
    const dirty = JSON.parse(JSON.stringify(data));
    const pick = (arr) => arr[Math.floor(rng() * arr.length)];
    const ppl = dirty.nodes.filter((n) => n.type === "person");
    const expected = [];
    const a = pick(ppl); a.careerStage = "postdoc"; expected.push(a.id);
    const b = pick(ppl.filter((n) => n !== a)); delete b.registryCode; expected.push(b.id);
    const [c, d] = ppl.filter((n) => n !== a && n !== b).slice(0, 2); d.registryCode = c.registryCode; expected.push([c.id, d.id]);
    const ties = dirty.edges.filter((e) => e.type === "social-tie");
    const e1 = pick(ties); delete e1.channel; expected.push(e1.id);
    const e2 = pick(ties.filter((e) => e !== e1)); e2.polarity = 0; expected.push(e2.id);
    const e3 = pick(dirty.edges.filter((e) => e.type === "mentoring")); delete e3.validTo; expected.push(e3.id);
    const e4 = pick(dirty.edges.filter((e) => e.type === "collaboration")); e4.type = "friendship"; expected.push(e4.id);
    const e5 = pick(dirty.edges.filter((e) => e.type === "participates-in")); e5.target = pick(dirty.nodes.filter((n) => n.type === "unit")).id; e5.type = "participates-in"; expected.push(e5.id);
    const g2 = normalizeGraphData(dirty, config);
    const b2 = facts(g2, undefined, { compact: true, includeRawTemporalValues: true });
    await rec.run({
      analysis: "integrity", variant: "diagnosis, 8 injected faults", params: tag, timeoutMs: TIMEOUT,
      program: `${b2.facts}\n${buildGraphIntegrityProgram(config.graphIntegrity, g2.direction)}\n`,
      check: (run) => {
        const v = parseIntegrityViolations(run.raw.Call?.[0]?.Witnesses, b2.reverseSourceIndex, b2.reverseEdgeIndex, b2.temporalEncoding.decode);
        const subjects = new Set(v.map((x) => x.subjectId));
        const alts = expected.map((e) => [].concat(e));
        const recall = alts.filter((al) => al.some((s) => subjects.has(s))).length;
        const precision = [...subjects].filter((s) => alts.some((al) => al.includes(s))).length;
        return { asp: `${v.length} violations on ${subjects.size} subjects`, method: "fault injection ground truth", reference: `recall ${recall}/${alts.length}; precision ${precision}/${subjects.size}`, agree: run.status === "TIMEOUT" ? "n/a" : recall === alts.length && precision === subjects.size };
      }
    });
  }
  for (const row of rec.rows.slice(before)) { row.cohorts = cohorts; row.persons = P; row.within_app_limit = row.program_bytes === undefined || row.program_bytes === "" ? "" : Number(row.program_bytes) <= MAX_PROGRAM_BYTES ? "yes" : "no"; }
  rec.save(OUT); // checkpoint after every size
  writeCsv(path.join(OUT, "graph_sizes.csv"), graphStats);
}

// pivot: one row per (analysis, variant), one column block per size
const keyOf = (r) => `${r.analysis} | ${r.variant}`;
const groups = new Map();
for (const r of rec.rows) {
  if (!groups.has(keyOf(r))) groups.set(keyOf(r), new Map());
  const bySize = groups.get(keyOf(r));
  if (!bySize.has(r.persons)) bySize.set(r.persons, []);
  bySize.get(r.persons).push(r);
}
const matrix = [];
for (const [key, bySize] of groups) {
  for (const [persons, rows] of bySize) {
    const num = (f) => rows.map((r) => Number(r[f])).filter(Number.isFinite);
    const avg = (f) => { const v = num(f); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : ""; };
    matrix.push({
      task: key, persons, runs: rows.length,
      agree: rows.filter((r) => r.agreement === "yes").length, disagree: rows.filter((r) => r.agreement === "NO").length,
      undecided: rows.filter((r) => r.agreement === "n/a").length,
      timeouts: rows.filter((r) => r.asp_status === "TIMEOUT").length,
      avg_ground_atoms: avg("ground_atoms"), avg_ground_rules: avg("ground_rules"), avg_choices: avg("choices"), avg_conflicts: avg("conflicts"),
      avg_program_bytes: avg("program_bytes"), avg_wall_ms: avg("wall_ms"), within_app_limit: rows.every((r) => r.within_app_limit !== "no") ? "yes" : "no"
    });
  }
}
writeCsv(path.join(OUT, "scaling_matrix.csv"), matrix);
await shutdownSolver();
