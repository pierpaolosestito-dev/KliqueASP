/**
 * RQ5 — WASM counterpart of run-frontier.mjs for the encodings that the
 * evaluation/ battery did not run on clingo-WASM (incremental, equivalence).
 * Run WITHOUT the native register hook:
 *   node --experimental-strip-types evaluator_rq5/run-frontier-wasm.mjs  *        --instances=slices,filosofia --slices=1,2 --encodings=incremental,equivalence
 *
 * Original notes of the native runner follow.
 *
 * Usage (from the repository root):
 *   node --experimental-strip-types --import ./evaluator_rq5/lib/register.mjs \
 *        evaluator_rq5/run-frontier.mjs [--threads=1] [--timeout=300] [--instances=slices,karate,filosofia] [--encodings=community,connected] [--out=...]
 *
 * Same instances and encodings that did not close on clingo-WASM (synthetic
 * slices of 12–48 persons, Zachary Karate Club, the Filosofia projection of the
 * psychology KG). Unlike the WASM build, native clingo honours --time-limit,
 * so every interrupted run still reports its incumbent partition: its Q is
 * recomputed independently and compared with Louvain and, for Karate, with the
 * literature optimum, giving the optimality gap at the frontier.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeGraphData, normalizeGraphId } from "../src/lib/kliqueasp/graph/graphModel.ts";
import { ROOT, Recorder, facts, project } from "../evaluation/lib/common.mjs";
import { ensureDir } from "../evaluation/lib/csv.mjs";
import { shutdownSolver } from "../evaluation/lib/solver.mjs";
import { modularityChecks } from "../evaluation/lib/battery.mjs";
import { undirectedAdjacency } from "../evaluation/lib/references.mjs";
import { generateSyntheticKg } from "../evaluation/scaling/generator.mjs";

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? fallback;
const THREADS = 1;
const SLICES = arg("slices", "1,2,3,4").split(",").map(Number);
const TIMEOUT = Number(arg("timeout", "300")) * 1000;
const INSTANCES = new Set(arg("instances", "slices,karate,filosofia").split(","));
const ENCODINGS = arg("encodings", "community,connected").split(",");
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, "results", arg("out", `modularity-frontier-wasm-${TIMEOUT / 1000}s`));
ensureDir(OUT);
const rec = new Recorder("modularity-frontier-wasm");
console.log(`clingo-WASM, slices=${SLICES}, timeout=${TIMEOUT / 1000}s, encodings=${ENCODINGS}, instances=${[...INSTANCES]} -> ${OUT}`);

if (INSTANCES.has("slices")) {
  // the slices of the WASM frontier: first 12k persons of the 4-cohort synthetic KG
  const config = JSON.parse(readFileSync(path.join(ROOT, "src/lib/kliqueasp/data/examples/synthetic-graph.config.json"), "utf8"));
  const graph = normalizeGraphData(generateSyntheticKg({ cohorts: 4, seed: 1004 }), config);
  const persons = graph.nodes.filter((n) => n.analysis?.type === "person").map((n) => n.id);
  const personLayer = project(graph, (n) => n.analysis?.type === "person");
  for (const k of SLICES) {
    const keep = new Set(persons.slice(0, 12 * k));
    const slice = project(personLayer, (n) => keep.has(n.id));
    await modularityChecks(rec, slice, facts(slice, undefined, { compact: true }), { params: `synthetic slice persons=${keep.size}; `, encodings: ENCODINGS, timeoutMs: TIMEOUT });
  }
}

if (INSTANCES.has("karate")) {
  const base = path.join(ROOT, "src/lib/kliqueasp/data/examples");
  const graph = normalizeGraphData(JSON.parse(readFileSync(path.join(base, "karate-club.json"), "utf8")), JSON.parse(readFileSync(path.join(base, "karate-club.config.json"), "utf8")));
  await modularityChecks(rec, graph, facts(graph), { params: "karate; ", encodings: ENCODINGS, timeoutMs: TIMEOUT, knownOptimum: 0.4197896120973044 });
}

if (INSTANCES.has("filosofia")) {
  const raw = JSON.parse(readFileSync(path.join(ROOT, "src/lib/kliqueasp/data/my-dataset.json"), "utf8"));
  const legacy = normalizeGraphData(raw);
  const rawById = new Map(raw.nodes.map((n) => [normalizeGraphId(n.id ?? n.label), n]));
  const groupsOf = (node) => {
    const n = rawById.get(node.id ?? node);
    return [...new Set(n.type === "person" ? (n.data?.roles ?? []).map((r) => r.macro_area).filter(Boolean) : [n.data?.macro_area].filter(Boolean))];
  };
  const graph = project(legacy, (n) => rawById.get(n.id)?.type === "person" && groupsOf(n).includes("Filosofia"));
  const adj = undirectedAdjacency(graph.nodes.map((n) => n.id), graph.links);
  const sub = project(graph, (n) => adj.get(n.id).size > 0);
  await modularityChecks(rec, sub, facts(sub, groupsOf), { params: "psychology group=Filosofia; ", encodings: ENCODINGS, timeoutMs: TIMEOUT });
}

rec.save(OUT);
await shutdownSolver();
writeFileSync(path.join(OUT, "DONE"), new Date().toISOString());
