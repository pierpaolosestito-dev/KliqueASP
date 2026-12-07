import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildAspFactsFromGraph } from "../../src/lib/kliqueasp/graph/graphModel.ts";
import { solve, aspColumns, MAX_PROGRAM_BYTES } from "./solver.mjs";
import { writeCsv } from "./csv.mjs";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const RESULTS = path.join(ROOT, "evaluation/results");

/** Restricts a normalized graph to the nodes accepted by `keep` (and the links between them). */
export function project(graph, keep) {
  const nodes = graph.nodes.filter(keep);
  const ids = new Set(nodes.map((n) => n.id));
  return { ...graph, nodes, links: graph.links.filter((l) => ids.has(l.source) && ids.has(l.target)) };
}

export function facts(graph, groupExtractor, options = {}) {
  return groupExtractor ? buildAspFactsFromGraph(graph, groupExtractor, options) : buildAspFactsFromGraph(graph, undefined, options);
}

/** Collects summary rows for one case study and writes them at the end. */
export class Recorder {
  constructor(caseStudy) {
    this.caseStudy = caseStudy;
    this.rows = [];
    this.details = new Map();
  }

  /** Runs a program and records a uniform row. `check(run)` returns {asp, reference, method, agree, note}. */
  async run({ analysis, variant = "", params = "", program, options = [], timeoutMs = 60_000, modelLimit = 0, check }) {
    const run = await solve(program, options, { timeoutMs, modelLimit });
    let verdict = {};
    try {
      verdict = check ? await check(run) : {};
    } catch (error) {
      verdict = { note: `check error: ${error?.message ?? error}`, agree: "error" };
    }
    // a run that did not finish cannot disagree; an over-sized program hits the clingo-WASM input limit
    if (run.status === "TIMEOUT") verdict.agree = "n/a";
    if (run.status === "ERROR") {
      verdict.agree = "n/a";
      if (run.programBytes > MAX_PROGRAM_BYTES) { run.status = "INPUT_LIMIT"; verdict.note = [verdict.note, `program ${run.programBytes} bytes exceeds the clingo-WASM input limit`].filter(Boolean).join("; "); }
    }
    const row = {
      case_study: this.caseStudy,
      analysis,
      variant,
      params,
      ...aspColumns(run),
      asp_result: verdict.asp ?? "",
      reference_method: verdict.method ?? "",
      reference_result: verdict.reference ?? "",
      agreement: verdict.agree === undefined ? "" : verdict.agree === true ? "yes" : verdict.agree === false ? "NO" : verdict.agree,
      note: [verdict.note, run.error ? `solver: ${String(run.error).slice(0, 160)}` : ""].filter(Boolean).join("; ")
    };
    this.rows.push(row);
    const tag = row.agreement === "NO" ? "  <-- DISAGREEMENT" : "";
    console.log(`[${this.caseStudy}] ${analysis} ${variant} ${params} :: ${run.status} ${row.asp_result} | ref ${row.reference_result} | agree ${row.agreement}${tag}`);
    return { run, row };
  }

  /** Adds a row without a solver call (e.g. a derived cross-check). */
  add(row) {
    this.rows.push({ case_study: this.caseStudy, ...row });
    console.log(`[${this.caseStudy}] ${row.analysis} ${row.variant ?? ""} :: ${row.asp_result ?? ""} | agree ${row.agreement ?? ""}`);
  }

  detail(name, row) {
    if (!this.details.has(name)) this.details.set(name, []);
    this.details.get(name).push(row);
  }

  save(dir) {
    writeCsv(path.join(dir, "summary.csv"), this.rows);
    for (const [name, rows] of this.details) writeCsv(path.join(dir, `${name}.csv`), rows);
    const total = this.rows.filter((r) => r.agreement === "yes" || r.agreement === "NO").length;
    const bad = this.rows.filter((r) => r.agreement === "NO").length;
    console.log(`[${this.caseStudy}] saved ${this.rows.length} rows; checked ${total}, disagreements ${bad}`);
  }
}

export const yes = (b) => (b ? true : false);
export const sortedKey = (ids) => [...ids].sort().join(",");

/** Picks `count` distinct deterministic pseudo-random items. */
export function sample(items, count, rng) {
  const pool = [...items];
  const out = [];
  while (out.length < count && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}
