/**
 * RQ5 — scaling on native clingo (outside the browser).
 *
 * Usage (from the repository root):
 *   node --experimental-strip-types --import ./evaluator_rq5/lib/register.mjs \
 *        evaluator_rq5/run-rq5.mjs [--sizes=4,8,16] [--threads=1] [--only=all|hard] [--timeout=120] [--out=native-t1]
 *
 * The task sequence, generator seeds and per-task budget replicate
 * evaluation/scaling/run-scaling.mjs call for call, so every row can be paired
 * with its clingo-WASM counterpart (same analysis, variant and params; see
 * compare.mjs). Programs are produced by the system's own builders, checked by
 * the same independent references, and solved by native clingo 5.8.0.
 * `--only=hard` restricts the run to the tasks that hit a combinatorial frontier
 * in the WASM run (k-plex #maximize, dominating set), e.g. for a multi-threaded pass.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeGraphData } from "../src/lib/kliqueasp/graph/graphModel.ts";
import { buildGraphIntegrityProgram, parseIntegrityViolations } from "../src/lib/kliqueasp/graph/integrityTask.ts";
import { buildTypedMotifCountProgram } from "../src/lib/kliqueasp/graph/motifTask.ts";
import { prepareSignedTriads, buildSignedTriadProgram, parseSignedTriadResults, summarizeSignedTriads } from "../src/lib/kliqueasp/graph/signedTriadTask.ts";
import { buildContextualCliqueProgram } from "../src/lib/kliqueasp/graph/contextualCliqueTask.ts";
import { countMotifMatches, signedTriads, maximumCliques, mulberry32, setKey, undirectedAdjacency, coreNumbers } from "../evaluation/lib/references.mjs";
import { atoms, configureNativeSolver, nativeSolverSettings } from "../evaluation/lib/solver.mjs";
import { ROOT, Recorder, facts, project } from "../evaluation/lib/common.mjs";
import { writeCsv, ensureDir } from "../evaluation/lib/csv.mjs";
import { cliqueChecks, kcoreChecks, kplexChecks, componentChecks, pathChecks, separatorChecks, dominatingChecks } from "../evaluation/lib/battery.mjs";
import { generateSyntheticKg } from "../evaluation/scaling/generator.mjs";

if (typeof configureNativeSolver !== "function") {
  console.error("run with --import ./evaluator_rq5/lib/register.mjs (native backend not loaded)");
  process.exit(2);
}
const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? fallback;
const SIZES = arg("sizes", "4,8,16,32,64,128,256").split(",").map(Number).filter(Boolean);
const THREADS = Number(arg("threads", "1"));
const ONLY = arg("only", "all");
const TIMEOUT = Number(arg("timeout", "120")) * 1000;
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, "results", arg("out", `native-t${THREADS}${ONLY === "hard" ? "-hard" : ""}`));
ensureDir(OUT);
configureNativeSolver({ threads: THREADS });
console.log(`native clingo, threads=${nativeSolverSettings().threads}, sizes=${SIZES.join(",")}, only=${ONLY}, timeout=${TIMEOUT / 1000}s -> ${OUT}`);

const config = JSON.parse(readFileSync(path.join(ROOT, "src/lib/kliqueasp/data/examples/synthetic-graph.config.json"), "utf8"));
const rec = new Recorder("scaling-native");
const graphStats = [];
const hard = ONLY === "hard";

for (const cohorts of SIZES) {
  const data = generateSyntheticKg({ cohorts, seed: 1000 + cohorts });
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
  // same RNG stream as run-scaling.mjs: the random queries (paths, separators, faults) are identical
  const rng = mulberry32(cohorts);

  if (!hard) {
    await componentChecks(rec, personLayer, pb, { params: tag });
    await cliqueChecks(rec, personLayer, pb, { params: tag, allLimit: 5000, timeoutMs: TIMEOUT });
    await kcoreChecks(rec, personLayer, pb, { params: tag, ks: [kmax - 1, kmax, kmax + 1], timeoutMs: TIMEOUT });
  }
  await kplexChecks(rec, personLayer, pb, { params: tag, ss: [2], timeoutMs: TIMEOUT, refTimeMs: 60_000 });
  if (!hard) {
    await pathChecks(rec, personLayer, pb, rng, { params: tag, count: 3, bound: 8, timeoutMs: TIMEOUT });
    await separatorChecks(rec, personLayer, pb, rng, { params: tag, count: 2, timeoutMs: TIMEOUT });
  }
  await dominatingChecks(rec, personLayer, pb, { params: tag, timeoutMs: TIMEOUT, refBudget: 2e6 });

  if (!hard) {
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
  }
  for (const row of rec.rows.slice(before)) { row.cohorts = cohorts; row.persons = P; row.within_wasm_limit = Number(row.program_bytes) <= 1_000_000 ? "yes" : "no"; }
  rec.save(OUT); // checkpoint after every size
  writeCsv(path.join(OUT, "graph_sizes.csv"), graphStats);
}
writeFileSync(path.join(OUT, "DONE"), new Date().toISOString());
